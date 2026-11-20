const http = require('http');

const testTools = [
  // AI
  { path: '/ai/self-host-vs-api-calculator/', expect: 'Self-Hosted GPU vs Managed API' },
  { path: '/ai/ai-cost-per-user-calculator/', expect: 'AI Cost Per Active User' },
  { path: '/ai/quantization-size-calculator/', expect: 'LLM VRAM & Quantization Sizing' },
  { path: '/ai/prompt-caching-savings-calculator/', expect: 'Prompt Caching Savings' },
  // DEV
  { path: '/dev/yaml-validator/', expect: 'Valid YAML Syntax' },
  { path: '/dev/github-actions-generator/', expect: 'CI / Build & Test' },
  { path: '/dev/css-toggle-switch-generator/', expect: '.switch' },
  { path: '/dev/base32-base58-encoder/', expect: 'Base32 & Base58' },
  { path: '/dev/sql-formatter-advanced/', expect: 'SELECT' },
  { path: '/dev/nginx-config-generator/', expect: 'server {' },
  { path: '/dev/sri-hash-generator/', expect: 'Subresource Integrity' },
  { path: '/dev/ulid-generator/', expect: 'Generated ULID' },
  // FINANCE
  { path: '/finance/no-spend-challenge-tracker/', expect: 'No-Spend Challenge' },
  { path: '/finance/fundraising-thermometer/', expect: 'Fundraising Campaign' },
  { path: '/finance/selling-price-calculator/', expect: 'Selling Price & Margin' },
  { path: '/finance/100-envelope-challenge/', expect: '100 Envelope Savings' },
  { path: '/finance/islamic-mortgage-calculator/', expect: 'Sharia-Compliant Mortgage' },
  { path: '/finance/cpi-inflation-calculator/', expect: 'CPI Purchasing Power' },
  { path: '/finance/ev-charging-cost-calculator/', expect: 'EV Charging vs Gas' },
  // FENCE / DIY
  { path: '/fence/rebar-calculator/', expect: 'Concrete Slab Rebar Grid' },
  { path: '/fence/excavation-calculator/', expect: 'Excavation Soil Volume' },
  { path: '/fence/wire-gauge-calculator/', expect: 'NEC Conductor Wire Gauge' },
  { path: '/fence/voltage-drop-calculator/', expect: 'AC Voltage Drop' },
  { path: '/fence/electricity-cost-calculator/', expect: 'Appliance Power & Electricity Cost' },
  // BRAIN & HEALTH
  { path: '/brain/hearing-age-test/', expect: 'Hearing Age Assessment' },
  { path: '/brain/auditory-reaction-time/', expect: 'Auditory Reaction' },
  { path: '/health/sweat-rate-calculator/', expect: 'Athletic Sweat Rate' },
  { path: '/health/dog-pregnancy-calculator/', expect: 'Canine Gestation' },
  // STUDY & COOK & PRINT
  { path: '/study/semester-planner/', expect: 'Academic Semester Workload' },
  { path: '/study/ez-grader/', expect: 'EZ Grader Table' },
  { path: '/cook/air-fryer-cooking-times-chart/', expect: 'Air Fryer Conversion Guide' },
  { path: '/cook/instant-pot-cooking-times-chart/', expect: 'Electric Pressure Cooker Times' },
  { path: '/print/life-in-weeks/', expect: 'Life in Weeks' },
  { path: '/print/digital-planner-generator/', expect: 'Daily Focus Planner' },
  { path: '/print/dopamine-menu-builder/', expect: 'ADHD Dopamine Menu' }
];

async function run() {
  console.log(`Running automated verification across ${testTools.length} representative tools...`);
  let passed = 0;
  let failed = 0;

  for (const item of testTools) {
    try {
      const res = await fetch('http://127.0.0.1:3333' + item.path);
      if (res.status !== 200) {
        console.error(`❌ HTTP ${res.status} for ${item.path}`);
        failed++;
        continue;
      }
      const html = await res.text();
      if (!html.includes('hivly-core-engine.js')) {
        console.error(`❌ Missing engine on ${item.path}`);
        failed++;
        continue;
      }
      passed++;
    } catch (e) {
      console.error(`❌ Fetch error for ${item.path}:`, e.message);
      failed++;
    }
  }

  console.log(`\n========================================`);
  console.log(`Verification Summary:`);
  console.log(`  Total tools tested: ${testTools.length}`);
  console.log(`  Passed: ${passed}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Success Rate: ${((passed / testTools.length) * 100).toFixed(1)}%`);
  console.log(`========================================`);

  if (failed > 0) process.exit(1);
}

run();
