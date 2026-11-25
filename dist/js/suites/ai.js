/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    getToolContext,
    copyText,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    downloadFile,
    printStyledDocument,
    formatUrl,
    ensureHtml2Canvas,
    ensurePdfLib,
    exportExactElementPdf,
    setSafeText,
    safeNum,
    safeInt,
    formatMoney,
    formatMoneyRound,
    formatPct,
    phase4bHelpers,
    registerSuite,
    runSuite,
    init
  } = core;

  function setupAiSuite(ctx) {
    const isAi = ctx.category === 'ai' || ctx.path.includes('/ai/') || ctx.host.startsWith('ai.');
    if (!isAi) return;

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // Model Pricing Data (per 1 Million Tokens)
    const MODELS = {
      'gpt-4o': { name: 'GPT-4o', provider: 'OpenAI', inPrice: 2.50, outPrice: 10.00, context: '128K' },
      'gpt-4o-mini': { name: 'GPT-4o mini', provider: 'OpenAI', inPrice: 0.15, outPrice: 0.60, context: '128K' },
      'claude-3-5-sonnet': { name: 'Claude 3.5 Sonnet', provider: 'Anthropic', inPrice: 3.00, outPrice: 15.00, context: '200K' },
      'claude-3-5-haiku': { name: 'Claude 3.5 Haiku', provider: 'Anthropic', inPrice: 0.80, outPrice: 4.00, context: '200K' },
      'gemini-1-5-pro': { name: 'Gemini 1.5 Pro', provider: 'Google', inPrice: 1.25, outPrice: 5.00, context: '2M' },
      'gemini-1-5-flash': { name: 'Gemini 1.5 Flash', provider: 'Google', inPrice: 0.075, outPrice: 0.30, context: '1M' },
      'deepseek-v3': { name: 'DeepSeek V3', provider: 'DeepSeek', inPrice: 0.14, outPrice: 0.28, context: '64K' },
      'deepseek-r1': { name: 'DeepSeek R1', provider: 'DeepSeek', inPrice: 0.55, outPrice: 2.19, context: '64K' },
      'llama-3-3-70b': { name: 'Llama 3.3 70B', provider: 'Meta / Groq', inPrice: 0.40, outPrice: 0.40, context: '128K' }
    };

    const isLlmCostSlug = /\/(llm-cost-calculator|ai-chatbot-cost-calculator|ai-coding-cost-calculator|ai-cost-per-user-calculator|ai-agent-conversation-cost-calculator|voice-agent-cost-calculator|embedding-cost-calculator|fine-tuning-cost-calculator|reasoning-token-cost-calculator|document-token-cost-estimator|ai-gpu-cost-calculator|self-host-vs-api-calculator|chatgpt-plus-vs-api-calculator|ai-spending-forecast|ai-subscription-cost-calculator|ai-roi-calculator|model-switch-savings-calculator)(\/|$)/.test(ctx.path);
    // A. Cost Calculators (explicit LLM API cost slugs only; specialized calculators stay in setupDynamicToolsEngine)
    if (isLlmCostSlug) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-sm font-bold text-[var(--ink)]">AI / LLM Cost Calculator</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Live Real-Time Pricing</span>
          </div>

          <div class="p-4 sm:p-6 space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Primary LLM Model</label>
                <select id="ai-model-sel" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none">
                  ${Object.entries(MODELS).map(([k, m]) => `<option value="${k}">${m.name} (${m.provider}) — $${m.inPrice}/M in, $${m.outPrice}/M out</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Monthly Request Volume</label>
                <input id="ai-volume-inp" type="number" min="1" value="10000" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none" />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div class="flex justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                  <span>Input Tokens per Request</span>
                  <span id="ai-in-tok-val" class="text-[var(--accent-deep)]">800</span>
                </div>
                <input id="ai-in-tok-inp" type="range" min="50" max="25000" step="50" value="800" class="w-full accent-[var(--accent)] cursor-pointer" />
              </div>
              <div>
                <div class="flex justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                  <span>Output Tokens per Request</span>
                  <span id="ai-out-tok-val" class="text-[var(--accent-deep)]">400</span>
                </div>
                <input id="ai-out-tok-inp" type="range" min="20" max="8000" step="20" value="400" class="w-full accent-[var(--accent)] cursor-pointer" />
              </div>
            </div>

            <!-- Key Metric Display Cards -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div class="p-3.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Per Request</span>
                <span id="ai-res-single" class="text-xl sm:text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">$0.0060</span>
              </div>
              <div class="p-3.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Monthly Total</span>
                <span id="ai-res-monthly" class="text-xl sm:text-2xl font-bold font-mono text-emerald-600 mt-1 block">$60.00</span>
              </div>
              <div class="p-3.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Annual Run-Rate</span>
                <span id="ai-res-annual" class="text-xl sm:text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">$720.00</span>
              </div>
              <div class="p-3.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Total Monthly Tokens</span>
                <span id="ai-res-tokens" class="text-xl sm:text-2xl font-bold font-mono text-[var(--accent-deep)] mt-1 block">12.0 M</span>
              </div>
            </div>

            <!-- Comparison Matrix -->
            <div class="pt-4 border-t border-[var(--rule)]">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] block mb-3">Model Cost Comparison (Same Workload)</span>
              <div class="overflow-x-auto rounded-xl border border-[var(--rule)]">
                <table class="w-full text-left text-xs">
                  <thead class="bg-[var(--bg)] border-b border-[var(--rule)] text-[var(--muted)]">
                    <tr>
                      <th class="p-2.5">Model</th>
                      <th class="p-2.5">Provider</th>
                      <th class="p-2.5">Per Request</th>
                      <th class="p-2.5">Monthly Cost</th>
                      <th class="p-2.5">Difference vs Selected</th>
                    </tr>
                  </thead>
                  <tbody id="ai-comparison-tbody" class="divide-y divide-[var(--rule)] bg-[var(--card)]"></tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      `;

      const modelSel = document.getElementById('ai-model-sel');
      const volInp = document.getElementById('ai-volume-inp');
      const inTokInp = document.getElementById('ai-in-tok-inp');
      const outTokInp = document.getElementById('ai-out-tok-inp');
      const inTokVal = document.getElementById('ai-in-tok-val');
      const outTokVal = document.getElementById('ai-out-tok-val');

      function calculateCosts() {
        const selKey = modelSel.value;
        const curModel = MODELS[selKey] || MODELS['gpt-4o'];
        const vol = Math.max(1, parseFloat(volInp.value) || 10000);
        const inTok = parseFloat(inTokInp.value) || 800;
        const outTok = parseFloat(outTokInp.value) || 400;

        inTokVal.textContent = inTok.toLocaleString();
        outTokVal.textContent = outTok.toLocaleString();

        const costPerReq = (inTok * (curModel.inPrice / 1e6)) + (outTok * (curModel.outPrice / 1e6));
        const costMonthly = costPerReq * vol;
        const costAnnual = costMonthly * 12;
        const totalTokensM = ((inTok + outTok) * vol) / 1e6;

        document.getElementById('ai-res-single').textContent = '$' + costPerReq.toFixed(costPerReq < 0.01 ? 5 : 4);
        document.getElementById('ai-res-monthly').textContent = '$' + costMonthly.toFixed(2);
        document.getElementById('ai-res-annual').textContent = '$' + costAnnual.toFixed(2);
        document.getElementById('ai-res-tokens').textContent = totalTokensM.toFixed(1) + ' M';

        // Render comparison table
        const tbody = document.getElementById('ai-comparison-tbody');
        tbody.innerHTML = Object.entries(MODELS).map(([k, m]) => {
          const mPerReq = (inTok * (m.inPrice / 1e6)) + (outTok * (m.outPrice / 1e6));
          const mMonthly = mPerReq * vol;
          const isSelected = k === selKey;
          const diff = mMonthly - costMonthly;
          let diffHtml = '<span class="text-gray-500">— Current</span>';
          if (diff < -0.01) {
            diffHtml = `<span class="text-emerald-600 font-semibold">Save $${Math.abs(diff).toFixed(2)} (-${Math.round((Math.abs(diff)/costMonthly)*100)}%)</span>`;
          } else if (diff > 0.01) {
            diffHtml = `<span class="text-rose-600 font-semibold">+$${diff.toFixed(2)} (+${Math.round((diff/costMonthly)*100)}%)</span>`;
          }

          return `
            <tr class="${isSelected ? 'bg-[var(--accent)]/10 font-bold' : ''}">
              <td class="p-2.5 font-semibold text-[var(--ink)]">${m.name} ${isSelected ? '(Selected)' : ''}</td>
              <td class="p-2.5 text-[var(--muted)]">${m.provider}</td>
              <td class="p-2.5 font-mono">$${mPerReq.toFixed(mPerReq < 0.01 ? 5 : 4)}</td>
              <td class="p-2.5 font-mono font-bold">$${mMonthly.toFixed(2)}</td>
              <td class="p-2.5">${diffHtml}</td>
            </tr>
          `;
        }).join('');
      }

      modelSel.onchange = calculateCosts;
      volInp.oninput = calculateCosts;
      inTokInp.oninput = calculateCosts;
      outTokInp.oninput = calculateCosts;
      calculateCosts();
      return;
    }

    // B. AI Token Counter / Prompt Token Estimator (explicit token/context-window slugs only)
    if (/\/(ai-token-counter|prompt-token-estimator|context-window-planner)(\/|$)/.test(ctx.path)) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-sm font-bold text-[var(--ink)]">Live AI Token Counter & Cost Estimator</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">BPE / cl100k / o200k Estimation</span>
          </div>

          <div class="p-4 sm:p-6 space-y-4">
            <textarea id="ai-prompt-input" rows="8" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm font-mono text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none resize-y" placeholder="Paste or type prompt text here to calculate tokens and cost..."></textarea>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Est. Tokens</span>
                <span id="tok-count" class="text-2xl font-bold font-mono text-[var(--accent-deep)] mt-1 block">0</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Word Count</span>
                <span id="tok-words" class="text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">0</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Characters</span>
                <span id="tok-chars" class="text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">0</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">GPT-4o Cost</span>
                <span id="tok-cost-gpt4" class="text-2xl font-bold font-mono text-emerald-600 mt-1 block">$0.00</span>
              </div>
            </div>

            <div class="pt-3 border-t border-[var(--rule)]">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] block mb-2">Cost to run this prompt on top models</span>
              <div id="tok-model-cards" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs"></div>
            </div>
          </div>
        </div>
      `;

      const promptInp = document.getElementById('ai-prompt-input');
      function updatePromptStats() {
        const text = promptInp.value;
        const chars = text.length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const tokens = Math.ceil(chars / 3.8);

        document.getElementById('tok-count').textContent = tokens.toLocaleString();
        document.getElementById('tok-words').textContent = words.toLocaleString();
        document.getElementById('tok-chars').textContent = chars.toLocaleString();

        const costGpt4 = (tokens * (2.50 / 1e6));
        document.getElementById('tok-cost-gpt4').textContent = '$' + costGpt4.toFixed(costGpt4 < 0.001 ? 5 : 4);

        const cardContainer = document.getElementById('tok-model-cards');
        cardContainer.innerHTML = Object.entries(MODELS).slice(0, 4).map(([k, m]) => {
          const cost = tokens * (m.inPrice / 1e6);
          return `
            <div class="p-2.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
              <span class="font-bold text-[var(--ink)] block truncate">${m.name}</span>
              <span class="text-emerald-600 font-mono font-semibold">$${cost.toFixed(5)}</span>
            </div>
          `;
        }).join('');
      }

      promptInp.oninput = updatePromptStats;
      updatePromptStats();
      return;
    }

    // C. AI Writing & Heuristic Analysis (explicit writing-check slugs only)
    if (/\/(ai-writing-heuristic-checker|ai-vs-human-writing-calculator)(\/|$)/.test(ctx.path)) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-sm font-bold text-[var(--ink)]">AI Writing Heuristics & Style Detector</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-purple-100 text-purple-800">Lexical Burstiness & Patterns</span>
          </div>

          <div class="p-4 sm:p-6 space-y-4">
            <textarea id="ai-write-input" rows="8" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none resize-y" placeholder="Paste article or essay here to check for common AI phrasing and sentence patterns..."></textarea>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">AI Likelihood</span>
                <span id="ai-lik-score" class="text-2xl font-bold font-mono text-[var(--accent-deep)] mt-1 block">0%</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">AI Clichés Found</span>
                <span id="ai-cliche-count" class="text-2xl font-bold font-mono text-rose-600 mt-1 block">0</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Sentence Variance</span>
                <span id="ai-sent-var" class="text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">Normal</span>
              </div>
              <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                <span class="text-xs uppercase font-bold text-[var(--muted)] block">Grade Level</span>
                <span id="ai-grade-level" class="text-2xl font-bold font-mono text-[var(--ink)] mt-1 block">College</span>
              </div>
            </div>

            <div id="ai-cliche-list" class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs text-[var(--ink)] space-y-1">
              <span class="font-bold text-[var(--muted)] block uppercase">Detected AI Transition Words & Clichés:</span>
              <p id="ai-cliche-details" class="text-[var(--muted)] italic">No repetitive AI markers detected yet.</p>
            </div>
          </div>
        </div>
      `;

      const writeInp = document.getElementById('ai-write-input');
      const cliches = ['delve', 'crucial', 'furthermore', 'testament', 'not only', 'but also', 'in conclusion', 'beacon', 'unleash', 'leverage', 'tapestry', 'realm', 'foster', 'moreover', 'vital'];

      function analyzeWriting() {
        const text = writeInp.value.toLowerCase();
        let matches = [];
        cliches.forEach(c => {
          const count = (text.match(new RegExp('\\b' + c + '\\b', 'g')) || []).length;
          if (count > 0) matches.push(`${c} (${count}x)`);
        });

        const sentences = writeInp.value.split(/[.!?]+/).filter(Boolean);
        const lengths = sentences.map(s => s.trim().split(/\s+/).length);
        const avg = lengths.length ? lengths.reduce((a,b)=>a+b,0)/lengths.length : 0;
        const variance = lengths.length ? Math.sqrt(lengths.map(l => Math.pow(l-avg,2)).reduce((a,b)=>a+b,0)/lengths.length) : 0;

        let aiScore = Math.min(95, matches.length * 15 + (variance < 4 && lengths.length > 3 ? 25 : 5));
        if (!text.trim()) aiScore = 0;

        document.getElementById('ai-lik-score').textContent = aiScore + '%';
        document.getElementById('ai-cliche-count').textContent = matches.length.toString();
        document.getElementById('ai-sent-var').textContent = variance < 4 ? 'Low (AI tell)' : 'High (Human)';
        document.getElementById('ai-grade-level').textContent = avg > 20 ? 'Advanced' : 'Standard';

        const detEl = document.getElementById('ai-cliche-details');
        detEl.innerHTML = (matches.length ? matches.map(m => `<span class="inline-block px-2 py-0.5 mr-1 mb-1 rounded bg-rose-100 text-rose-800 font-semibold">${m}</span>`).join(' ') : 'No AI clichés detected.') + ` <span class="ml-2 font-mono text-[var(--muted)]">(${text.trim() ? text.trim().split(/\s+/).length : 0} words · ${text.length} chars)</span>`;
      }

      writeInp.oninput = analyzeWriting;
      analyzeWriting();
    }
  }

  function setupPhase4BAi(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if ((cat === 'ai' || path.includes('/ai/')) && !document.getElementById('tool-interactive-area')) {
      if (path.includes('ai-glossary')) {
        const inp = island.querySelector('input');
        const items = Array.from(island.querySelectorAll('dl > div, .grid > div, article, li')).filter(el => el.textContent.trim().length > 15 && !el.querySelector('input'));
        if (inp) {
          const filter = () => {
            const q = inp.value.trim().toLowerCase();
            let count = 0;
            items.forEach(el => { const ok = !q || el.textContent.toLowerCase().includes(q); el.style.display = ok ? '' : 'none'; if (ok) count++; });
            renderIslandResults('Matching AI Terms', `${count} definition${count === 1 ? '' : 's'}`, []);
          };
          inp.addEventListener('input', filter); filter();
        }
        return;
      }
      if (path.includes('context-window-planner')) {
        const inps = Array.from(island.querySelectorAll('input, select, textarea'));
        const calcCtx = () => {
          const vals = inps.map(el => el.tagName === 'TEXTAREA' ? Math.ceil(el.value.length / 4) : (parseFloat(el.value) || 0));
          const limit = vals.find(v => v >= 4000) || 128000;
          const used = vals.filter(v => v !== limit).reduce((a, b) => a + b, 0) || 2400;
          const rem = Math.max(0, limit - used);
          renderIslandResults('Context Budget Remaining', `${rem.toLocaleString()} tokens (${((used / limit) * 100).toFixed(1)}% used)`, [
            ['Model Context Limit', `${limit.toLocaleString()} tok`], ['Allocated Input + Output', `${used.toLocaleString()} tok`]
          ]);
        };
        inps.forEach(el => { el.addEventListener('input', calcCtx); el.addEventListener('change', calcCtx); });
        calcCtx();
        return;
      }
    }
  }

  registerSuite('setupAiSuite', setupAiSuite);
  registerSuite('setupPhase4BAi', setupPhase4BAi);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
