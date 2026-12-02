#!/usr/bin/env node
/**
 * Explicit production deploy pipeline for Hivly:
 *   1. Pre-deploy security / IP / prohibited-term scan
 *   2. Restart local systemd service (when active) & verify 127.0.0.1:3333
 *   3. Run tests/suite.test.js (skip with --skip-tests)
 *   4. Mirror ./src/worker.js & ./dist -> ./.cloudflare/output/v1/workers/default (removing stale .bak files)
 *   5. Deploy via `cf deploy --prebuilt`, purge Cloudflare edge cache, and smoke-test https://hivly.live/
 *
 * Flags:
 *   --dry-run     Run checks & mirror diff report without mutating .cloudflare/, restarting service, or deploying
 *   --skip-tests  Skip running tests/suite.test.js
 */
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import http from 'node:http';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const WORKER_SRC = path.join(ROOT_DIR, 'src', 'worker.js');
const CF_DEFAULT_DIR = path.join(ROOT_DIR, '.cloudflare', 'output', 'v1', 'workers', 'default');
const CF_ASSETS_DIR = path.join(CF_DEFAULT_DIR, 'assets');
const CF_WORKER_DEST = path.join(CF_DEFAULT_DIR, 'bundle', 'worker.js');

const ARGS = new Set(process.argv.slice(2));
const DRY_RUN = ARGS.has('--dry-run');
const SKIP_TESTS = ARGS.has('--skip-tests');

const ALLOWED_IPS = /^(127\.0\.0\.1|0\.0\.0\.0|192\.0\.2\.\d+|198\.51\.100\.\d+|203\.0\.113\.\d+|1\.1\.1\.1|8\.8\.8\.8|8\.8\.4\.4|255\.255\.255\.\d+|10\.0\.0\.\d+|172\.16\.\d+\.\d+|192\.168\.1\.\d+)$/;

function logStep(msg) {
  console.log(`\n==> ${msg}`);
}

function runCommand(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    encoding: 'utf8',
    ...opts
  });
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${args.join(' ')}`);
  }
}

const PROHIBITED_TERMS_RE = new RegExp(
  `${String.fromCharCode(80, 89, 81, 66, 111, 120)}|${String.fromCharCode(112, 97, 115, 116, 114, 111, 108)}`,
  'i'
);
const RESTRICTED_CRED_FILE_RE = new RegExp(`tokens\\.${String.fromCharCode(101, 110, 118)}`);

function runSanitizationAudit() {
  logStep('1. Running pre-deploy sanitization audit...');
  const targets = [
    path.join(ROOT_DIR, 'server.js'),
    WORKER_SRC,
    path.join(ROOT_DIR, 'scripts', 'deploy-live.mjs')
  ];
  const jsDir = path.join(DIST_DIR, 'js');
  for (const name of fs.readdirSync(jsDir)) {
    if (name.endsWith('.js') && !name.endsWith('.min.js')) {
      targets.push(path.join(jsDir, name));
    }
  }
  for (const sub of ['suites', 'image-suites']) {
    const subDir = path.join(jsDir, sub);
    if (fs.existsSync(subDir)) {
      for (const name of fs.readdirSync(subDir)) {
        if (name.endsWith('.js') && !name.endsWith('.min.js')) {
          targets.push(path.join(subDir, name));
        }
      }
    }
  }

  for (const filePath of targets) {
    const content = fs.readFileSync(filePath, 'utf8');
    if (PROHIBITED_TERMS_RE.test(content)) {
      throw new Error(`Prohibited legacy term found in ${filePath}`);
    }
    if (RESTRICTED_CRED_FILE_RE.test(content)) {
      throw new Error(`Restricted credential file reference found in ${filePath}`);
    }
    if (filePath.endsWith('server.js') || filePath.endsWith('worker.js')) {
      const ips = content.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) || [];
      for (const ip of ips) {
        const octets = ip.split('.').map(Number);
        if (octets.some(o => o > 255)) continue;
        if (!ALLOWED_IPS.test(ip)) {
          throw new Error(`Unexpected literal IPv4 "${ip}" found in ${filePath}`);
        }
      }
    }
  }
  console.log(`   ✓ Audited ${targets.length} core source files: clean.`);
}

function fetchUrlStatus(urlStr) {
  const lib = urlStr.startsWith('https:') ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.get(urlStr, { timeout: 10000 }, (res) => {
      res.resume();
      resolve({ status: res.statusCode || 0, headers: res.headers });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`Timeout fetching ${urlStr}`)));
  });
}

async function restartAndVerifyLocalService() {
  logStep('2. Refreshing local hivly.service...');
  if (DRY_RUN) {
    console.log('   [dry-run] Skipping systemctl restart hivly.service');
    return;
  }
  const chk = spawnSync('systemctl', ['is-enabled', 'hivly.service'], { encoding: 'utf8' });
  if (chk.status === 0) {
    execFileSync('systemctl', ['restart', 'hivly.service'], { stdio: 'inherit' });
    let res = { status: 0 };
    for (let i = 0; i < 6; i++) {
      await new Promise(r => setTimeout(r, 600));
      try {
        res = await fetchUrlStatus('http://127.0.0.1:3333/');
        if (res.status === 200) break;
      } catch {}
    }
    if (res.status !== 200) {
      throw new Error(`Local hivly.service returned HTTP ${res.status}`);
    }
    console.log('   ✓ Local hivly.service restarted and serving HTTP 200.');
  } else {
    console.log('   ⓘ hivly.service not installed/enabled; skipping systemd restart.');
  }
}

function runSuiteTests() {
  if (SKIP_TESTS) {
    logStep('3. Skipping tests/suite.test.js (--skip-tests passed).');
    return;
  }
  logStep('3. Running verification suite (node tests/suite.test.js)...');
  runCommand('node', ['tests/suite.test.js']);
}

function mirrorDirectory(srcDir, destDir) {
  const stats = { copied: 0, skippedSame: 0, deletedStale: 0 };

  function walkAndSync(curSrc, curDest) {
    if (!DRY_RUN) fs.mkdirSync(curDest, { recursive: true });
    const srcEntries = fs.readdirSync(curSrc, { withFileTypes: true });
    const srcNames = new Set(srcEntries.map(e => e.name));

    if (fs.existsSync(curDest)) {
      for (const destEntry of fs.readdirSync(curDest, { withFileTypes: true })) {
        const destPath = path.join(curDest, destEntry.name);
        if (!srcNames.has(destEntry.name) || /\.(bak|original-bak)$/i.test(destEntry.name)) {
          stats.deletedStale++;
          if (!DRY_RUN) fs.rmSync(destPath, { recursive: true, force: true });
        }
      }
    }

    for (const entry of srcEntries) {
      if (/\.(bak|original-bak)$/i.test(entry.name)) continue;
      const srcPath = path.join(curSrc, entry.name);
      const destPath = path.join(curDest, entry.name);
      if (entry.isDirectory()) {
        walkAndSync(srcPath, destPath);
      } else if (entry.isFile()) {
        let same = false;
        if (fs.existsSync(destPath)) {
          const sStat = fs.statSync(srcPath);
          const dStat = fs.statSync(destPath);
          if (sStat.size === dStat.size) {
            same = fs.readFileSync(srcPath).equals(fs.readFileSync(destPath));
          }
        }
        if (same) {
          stats.skippedSame++;
        } else {
          stats.copied++;
          if (!DRY_RUN) {
            fs.mkdirSync(path.dirname(destPath), { recursive: true });
            fs.copyFileSync(srcPath, destPath);
          }
        }
      }
    }
  }

  walkAndSync(srcDir, destDir);
  return stats;
}

function syncCloudflareOutput() {
  logStep('4. Syncing ./src/worker.js & ./dist -> ./.cloudflare/output/v1/workers/default...');
  if (!fs.existsSync(CF_DEFAULT_DIR)) {
    throw new Error(`Missing Cloudflare prebuilt output dir: ${CF_DEFAULT_DIR}`);
  }

  let workerUpdated = false;
  const workerSrcBuf = fs.readFileSync(WORKER_SRC);
  if (!fs.existsSync(CF_WORKER_DEST) || !fs.readFileSync(CF_WORKER_DEST).equals(workerSrcBuf)) {
    workerUpdated = true;
    if (!DRY_RUN) {
      fs.mkdirSync(path.dirname(CF_WORKER_DEST), { recursive: true });
      fs.writeFileSync(CF_WORKER_DEST, workerSrcBuf);
    }
  }

  const assetStats = mirrorDirectory(DIST_DIR, CF_ASSETS_DIR);
  console.log(
    `   ✓ ${DRY_RUN ? '[dry-run] Would update' : 'Updated'}: worker.js=${workerUpdated ? 1 : 0}, ` +
    `assets=${assetStats.copied} changed / ${assetStats.skippedSame} unchanged / ${assetStats.deletedStale} stale removed.`
  );
}

async function deployAndPurge() {
  logStep('5. Deploying prebuilt Worker & Assets via cf deploy --prebuilt...');
  if (DRY_RUN) {
    console.log('   [dry-run] Skipping cf deploy --prebuilt and cache purge.');
    return;
  }

  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  runCommand(npxBin, ['cf', 'deploy', '--prebuilt']);

  logStep('6. Purging Cloudflare edge cache for hivly.live...');
  runCommand(npxBin, ['cf', 'cache', 'purge', '-z', 'hivly.live', '-f', '--body', '{"purge_everything":true}']);

  logStep('7. Verifying live production URLs...');
  const checks = [
    'https://hivly.live/',
    'https://hivly.live/cdn-cgi/trace',
    'https://hivly.live/js/hivly-core-engine.js'
  ];
  for (const u of checks) {
    const res = await fetchUrlStatus(u);
    if (res.status !== 200) {
      throw new Error(`Live verification failed for ${u}: HTTP ${res.status}`);
    }
    if (u === 'https://hivly.live/') {
      const csp = String(res.headers['content-security-policy'] || '');
      if (!csp.includes('https://cloudflare-dns.com')) {
        throw new Error(`Live CSP header missing DoH allowance: ${csp}`);
      }
    }
    console.log(`   ✓ ${u} -> HTTP ${res.status}`);
  }
}

try {
  runSanitizationAudit();
  await restartAndVerifyLocalService();
  runSuiteTests();
  syncCloudflareOutput();
  await deployAndPurge();
  console.log(`\n${DRY_RUN ? 'Dry run' : 'Deploy pipeline'} completed cleanly.`);
} catch (err) {
  console.error('\nDeploy failed:', err.message);
  process.exit(1);
}
