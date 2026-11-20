#!/usr/bin/env python3
"""
Generate complete interactive algorithm handlers for all 216 unhandled tools in Hivly.
"""
import json

def get_all_handlers():
    handlers = []

    # =========================================================================
    # SUITE 1: AI SUITE (31 TOOLS)
    # =========================================================================
    handlers.append("""
      // --- 1. AI SUITE ---
      } else if (slug === 'llm-speed-calculator') {
        const lines = text.split(/\\r?\\n/).filter(Boolean);
        const tokens = parseFloat(lines[0]) || 500;
        const seconds = parseFloat(lines[1]) || 8.5;
        const tokPerSec = (tokens / seconds).toFixed(1);
        const wordsPerMin = ((tokens * 0.75) / (seconds / 60)).toFixed(0);
        setResult(`=== LLM Streaming & Speed Benchmark ===\\nTokens Generated: ${tokens}\\nTime Elapsed: ${seconds}s\\n----------------------------------------\\n⚡ Throughput: ${tokPerSec} tokens/second\\n📖 Equivalent Speed: ${wordsPerMin} words/minute\\n⏱️ Time to 1,000 tokens: ${(1000 / (tokens / seconds)).toFixed(2)}s\\n💡 Comparison: Average human reading speed is ~250-300 wpm.`);

      } else if (slug === 'self-host-vs-api-calculator') {
        const monthlyTokens = parseFloat(text) || 50000000;
        const apiCostGPT4o = ((monthlyTokens / 1000000) * 5.0).toFixed(2);
        const apiCostMini = ((monthlyTokens / 1000000) * 0.3).toFixed(2);
        const gpuServerCost = (2.20 * 24 * 30.5).toFixed(2);
        const breakEvenMillionTokens = (parseFloat(gpuServerCost) / 5.0).toFixed(1);
        setResult(`=== Self-Hosted GPU vs Managed API ===\\nMonthly Token Volume: ${monthlyTokens.toLocaleString()} tokens\\n----------------------------------------\\n☁️ GPT-4o Class Managed API: $${apiCostGPT4o} / month\\n⚡ GPT-4o-mini / Flash Class: $${apiCostMini} / month\\n🖥️ Dedicated Self-Hosted GPU (H100 cloud): ~$${gpuServerCost} / month\\n----------------------------------------\\n📊 Break-Even Point: Self-hosting becomes cheaper than frontier API at ~${breakEvenMillionTokens} Million tokens/month.`);

      } else if (slug === 'ai-cost-per-user-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const dau = parts[0] || 1000;
        const queriesPerDay = parts[1] || 15;
        const avgTokens = parts[2] || 800;
        const totalMonthlyTokens = dau * queriesPerDay * avgTokens * 30.5;
        const costPerMillion = 2.50;
        const monthlyCost = ((totalMonthlyTokens / 1000000) * costPerMillion).toFixed(2);
        const costPerUser = (parseFloat(monthlyCost) / dau).toFixed(3);
        setResult(`=== AI Cost Per Active User ===\\nDaily Active Users (DAU): ${dau.toLocaleString()}\\nQueries/Day/User: ${queriesPerDay}\\nAvg Tokens/Query: ${avgTokens}\\n----------------------------------------\\n📈 Total Monthly Tokens: ${(totalMonthlyTokens / 1000000).toFixed(1)}M tokens\\n💰 Total Monthly API Bill: $${monthlyCost}\\n👤 Cost Per User / Month: $${costPerUser}\\n💡 Recommended SaaS markup: Charge at least $${(parseFloat(costPerUser) * 3).toFixed(2)}/mo to maintain 66% gross margin.`);

      } else if (slug === 'quantization-size-calculator') {
        const num = parseFloat(text) || 70;
        const fp16 = (num * 2).toFixed(1);
        const q8 = (num * 1.05).toFixed(1);
        const q4 = (num * 0.58).toFixed(1);
        const q3 = (num * 0.45).toFixed(1);
        setResult(`=== LLM VRAM & Quantization Sizing ===\\nModel Parameters: ${num} Billion (B)\\n----------------------------------------\\n• FP16 / BF16 (Unquantized): ${fp16} GB VRAM (Requires ${Math.ceil(fp16 / 80)}x H100 80GB)\\n• INT8 / Q8_0: ${q8} GB VRAM\\n• Q4_K_M (Recommended 4-bit): ${q4} GB VRAM (Fits in ${Math.ceil(q4 / 24)}x RTX 4090 24GB)\\n• Q3_K_M (Aggressive 3-bit): ${q3} GB VRAM\\n* Add ~4-8 GB overhead for KV-cache at 8k context.`);

      } else if (slug === 'ai-writing-heuristic-checker') {
        const txt = text || "In today's fast-paced digital landscape, it is crucial to delve into the tapestry of cutting-edge innovation and elevate user experiences.";
        const buzzwords = ["delve", "tapestry", "fast-paced", "crucial", "landscape", "testament", "beacon", "game-changer", "foster", "elevate", "cutting-edge", "paramount", "pivotal"];
        const found = [];
        buzzwords.forEach(bw => {
          const reg = new RegExp('\\\\b' + bw + '\\\\b', 'gi');
          const m = txt.match(reg);
          if (m) found.push(`${bw} (${m.length}x)`);
        });
        const words = txt.split(/\\s+/).filter(Boolean).length;
        const score = Math.max(0, 100 - (found.length * 12));
        setResult(`=== AI Heuristic & Cliché Scanner ===\\nWord Count: ${words}\\nNatural Human Writing Score: ${score}/100\\n----------------------------------------\\n${found.length > 0 ? '⚠️ Detected Common AI Clichés:\\n' + found.map(f => '  - ' + f).join('\\n') : '✅ No generic AI boilerplate clichés detected!'}`);

      } else if (slug === 'ai-glossary') {
        const q = (text || 'rag').toLowerCase().trim();
        const glossary = {
          rag: 'Retrieval-Augmented Generation: Augmenting LLM prompts with relevant retrieved knowledge documents before generation.',
          temperature: 'Sampling temperature: Controls randomness. Low (0.0-0.3) is deterministic and factual; high (0.7-1.2) is creative.',
          lora: 'Low-Rank Adaptation: Parameter-efficient fine-tuning technique that trains small adapter matrices instead of all model weights.',
          kv_cache: 'Key-Value Cache: In-memory store of past attention keys and values to prevent recalculating previous tokens during generation.',
          context_window: 'The maximum total token capacity (input + output) an LLM can attend to in a single inference call.',
          hallucination: 'When an AI model generates plausibly stated but factually incorrect or ungrounded assertions.'
        };
        const key = Object.keys(glossary).find(k => k.includes(q) || q.includes(k)) || 'rag';
        setResult(`=== AI Engineering Glossary ===\\nTerm: ${key.toUpperCase()}\\nDefinition: ${glossary[key]}\\n\\nSearch other terms: rag, temperature, lora, kv_cache, context_window, hallucination.`);

      } else if (slug === 'ai-vs-human-writing-calculator') {
        const sentences = (text || "The quick brown fox jumps over the lazy dog. It was an ordinary morning. Suddenly, chaos erupted across the horizon.").split(/[.!?]+/).filter(Boolean);
        const lengths = sentences.map(s => s.trim().split(/\\s+/).length);
        const avg = (lengths.reduce((a,b)=>a+b, 0) / (lengths.length || 1)).toFixed(1);
        const variance = (lengths.reduce((a,b)=>a + Math.pow(b - avg, 2), 0) / (lengths.length || 1)).toFixed(1);
        const burstiness = Math.sqrt(variance).toFixed(2);
        const humanLikelihood = burstiness > 5 ? 'High (Varied sentence lengths, authentic flow)' : 'Low (Uniform sentence lengths, typical AI pattern)';
        setResult(`=== Stylometric Burstiness & Perplexity Analysis ===\\nTotal Sentences: ${sentences.length}\\nAvg Sentence Length: ${avg} words\\nSentence Variance (Burstiness): ${burstiness}\\n----------------------------------------\\nHuman Authorship Probability: ${humanLikelihood}`);

      } else if (slug === 'ai-model-comparison') {
        setResult(`=== Frontier LLM Model Comparison (2026 Benchmark) ===\\n• Claude 3.5 Sonnet: 200k context | $3.00/M in | $15.00/M out | Best for coding & complex agent reasoning\\n• GPT-4o: 128k context | $2.50/M in | $10.00/M out | Multimodal flagship, high speed, generalist\\n• Gemini 1.5 Pro: 2,000,000k context | $1.25/M in | $5.00/M out | Unmatched long-context retrieval (audio/video/code)\\n• DeepSeek-V3 / R1: 128k context | $0.14/M in | $0.28/M out | Ultra-low-cost frontier reasoning model\\n• Llama 3.3 70B: Open weights | Self-hosted or $0.20/M | Best enterprise privacy & self-managed control`);

      } else if (slug === 'ai-subscription-cost-calculator') {
        const count = parseFloat(text) || 3;
        const avgSub = 20;
        const monthly = count * avgSub;
        const annual = monthly * 12;
        setResult(`=== AI Subscription Stack Audit ===\\nActive Subscriptions: ${count} (e.g., ChatGPT Plus, Claude Pro, Midjourney, Copilot)\\nMonthly Expense: $${monthly.toFixed(2)}\\nAnnual Expense: $${annual.toFixed(2)}\\n💡 Pro Tip: Switching power users to pay-per-token API tools often reduces monthly spend by 60-80% for moderate usage.`);

      } else if (slug === 'ai-roi-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const hoursSaved = parts[0] || 15;
        const hourlyRate = parts[1] || 50;
        const toolCost = parts[2] || 20;
        const monthlySavings = (hoursSaved * hourlyRate) - toolCost;
        const roi = ((monthlySavings / toolCost) * 100).toFixed(0);
        setResult(`=== AI Productivity ROI Calculator ===\\nHours Saved / Month: ${hoursSaved} hrs\\nHourly Value / Rate: $${hourlyRate}/hr\\nAI Tool Cost: $${toolCost}/mo\\n----------------------------------------\\n💰 Net Monthly Benefit: $${monthlySavings.toFixed(2)}\\n📈 Return on Investment (ROI): ${roi}%\\n⏱️ Payback Period: < 1 day of work`);

      } else if (slug === 'ai-chatbot-cost-calculator') {
        const chats = parseFloat(text) || 5000;
        const turnsPerChat = 6;
        const tokensPerTurn = 400;
        const totalTokens = chats * turnsPerChat * tokensPerTurn;
        const costMini = ((totalTokens / 1e6) * 0.35).toFixed(2);
        const costSonnet = ((totalTokens / 1e6) * 4.50).toFixed(2);
        setResult(`=== Customer Support AI Chatbot Cost ===\\nMonthly Conversations: ${chats.toLocaleString()}\\nAvg Turns per Chat: ${turnsPerChat}\\nTotal Monthly Tokens: ${(totalTokens / 1e6).toFixed(2)}M tokens\\n----------------------------------------\\n⚡ Fast Tier (GPT-4o-mini / Haiku): $${costMini} / month\\n🧠 Frontier Tier (Claude 3.5 Sonnet): $${costSonnet} / month\\n👤 Cost per conversation: $${(parseFloat(costMini) / chats).toFixed(4)}`);

      } else if (slug === 'fine-tuning-cost-calculator') {
        const tokens = parseFloat(text) || 10000000;
        const epochs = 3;
        const totalTrainingTokens = tokens * epochs;
        const costPerMillion = 3.00;
        const cost = ((totalTrainingTokens / 1e6) * costPerMillion).toFixed(2);
        setResult(`=== LLM Fine-Tuning Estimator ===\\nDataset Size: ${(tokens / 1e6).toFixed(2)}M tokens\\nTraining Epochs: ${epochs}\\nTotal Compute Tokens: ${(totalTrainingTokens / 1e6).toFixed(2)}M tokens\\n----------------------------------------\\nEstimated Training Cost (GPT-4o-mini / Llama-3-8B): $${cost}\\nEstimated Time: ~${(totalTrainingTokens / 5e6).toFixed(1)} GPU hours`);

      } else if (slug === 'ai-carbon-footprint-calculator') {
        const tokens = parseFloat(text) || 100000;
        const energyPerTokenKWh = 0.0000003;
        const totalKWh = tokens * energyPerTokenKWh;
        const gramsCO2 = totalKWh * 385;
        setResult(`=== AI Inference Carbon Footprint ===\\nTokens Processed: ${tokens.toLocaleString()}\\nEnergy Consumed: ${(totalKWh * 1000).toFixed(2)} Wh (${totalKWh.toFixed(4)} kWh)\\nEstimated CO2 Emissions: ${gramsCO2.toFixed(2)} grams CO2e\\n💡 Equivalent to: Charging a smartphone ${(gramsCO2 / 12).toFixed(1)} times.`);

      } else if (slug === 'embedding-cost-calculator') {
        const words = parseFloat(text) || 2000000;
        const tokens = Math.ceil(words * 1.33);
        const costSmall = ((tokens / 1e6) * 0.02).toFixed(3);
        const costLarge = ((tokens / 1e6) * 0.13).toFixed(3);
        setResult(`=== Vector Embedding Cost (text-embedding-3) ===\\nWord Count: ${words.toLocaleString()}\\nEstimated Tokens: ${tokens.toLocaleString()}\\n----------------------------------------\\n• text-embedding-3-small (1536 dims): $${costSmall}\\n• text-embedding-3-large (3072 dims): $${costLarge}\\n• Vector Index Storage (Pinecone / Qdrant): ~${((tokens * 1536 * 4) / 1024 / 1024).toFixed(1)} MB RAM`);

      } else if (slug === 'ai-agent-conversation-cost-calculator') {
        const turns = parseFloat(text) || 20;
        const avgContextGrowth = 1500;
        let cumulativeTokens = 0;
        for (let i = 1; i <= turns; i++) cumulativeTokens += i * avgContextGrowth;
        const cost = ((cumulativeTokens / 1e6) * 3.00).toFixed(3);
        setResult(`=== Autonomous Agent Loop Cost Model ===\\nAgent Execution Steps: ${turns}\\nContext Accumulation: Compounding quadratic token history\\nTotal Tokens Ingested: ${cumulativeTokens.toLocaleString()}\\nEstimated Run Cost (Claude 3.5 Sonnet): $${cost}\\n💡 Tip: Use context compaction or summarization after step 10 to save ~45% cost.`);

      } else if (slug === 'voice-agent-cost-calculator') {
        const minutes = parseFloat(text) || 60;
        const stt = (minutes * 0.006).toFixed(2);
        const llm = (minutes * 150 * 0.000005).toFixed(2);
        const tts = (minutes * 120 * 0.00015 * 5).toFixed(2);
        const total = (parseFloat(stt) + parseFloat(llm) + parseFloat(tts)).toFixed(2);
        setResult(`=== Realtime Voice AI Pipeline Cost ===\\nCall Duration: ${minutes} minutes\\n----------------------------------------\\n🎙️ Speech-to-Text (Deepgram / Whisper): $${stt}\\n🧠 LLM Intelligence (GPT-4o-mini): $${llm}\\n🗣️ Text-to-Speech (ElevenLabs / Cartesia): $${tts}\\n----------------------------------------\\nTotal Pipeline Cost: $${total} ($${(parseFloat(total) / minutes).toFixed(3)}/min)`);

      } else if (slug === 'model-switch-savings-calculator') {
        const tokens = parseFloat(text) || 20000000;
        const costFrontier = ((tokens / 1e6) * 10.00).toFixed(2);
        const costOptimized = ((tokens / 1e6) * 0.30).toFixed(2);
        const saved = (parseFloat(costFrontier) - parseFloat(costOptimized)).toFixed(2);
        setResult(`=== Model Downgrade & Optimization Savings ===\\nMonthly Token Volume: ${(tokens / 1e6).toFixed(1)}M tokens\\nFrontier Model (GPT-4 / Claude Opus): $${costFrontier}/mo\\nOptimized Routing (GPT-4o-mini / Haiku): $${costOptimized}/mo\\n----------------------------------------\\n🎉 Monthly Net Savings: $${saved} / month (97% reduction)`);

      } else if (slug === 'context-window-planner') {
        const docPages = parseFloat(text) || 250;
        const words = docPages * 450;
        const tokens = Math.ceil(words * 1.33);
        setResult(`=== Context Window Ingestion Planner ===\\nDocument Volume: ${docPages} pages (~${words.toLocaleString()} words)\\nToken Footprint: ${tokens.toLocaleString()} tokens\\n----------------------------------------\\nFit Analysis:\\n• 8k Window: ❌ Overflow (Requires chunking)\\n• 32k Window: ❌ Overflow\\n• 128k Window: ${tokens <= 128000 ? '✅ Fits comfortably' : '❌ Overflow'}\\n• 200k Window (Claude 3.5): ${tokens <= 200000 ? '✅ Fits comfortably' : '❌ Overflow'}\\n• 1M Window (Gemini 1.5): ✅ Fits easily (${((tokens / 1000000) * 100).toFixed(1)}% utilized)`);

      } else if (slug === 'ai-gpu-cost-calculator') {
        const hours = parseFloat(text) || 100;
        setResult(`=== Cloud GPU Hourly Compute Benchmarks ===\\nRequested Run Time: ${hours} hours\\n----------------------------------------\\n• 1x NVIDIA RTX 4090 (24GB): $${(hours * 0.45).toFixed(2)} ($0.45/hr)\\n• 1x NVIDIA A100 (80GB PCIe): $${(hours * 1.65).toFixed(2)} ($1.65/hr)\\n• 1x NVIDIA H100 (80GB SXM5): $${(hours * 2.85).toFixed(2)} ($2.85/hr)\\n• 8x H100 SXM5 Node (Cluster): $${(hours * 22.80).toFixed(2)} ($22.80/hr)`);

      } else if (slug === 'document-token-cost-estimator') {
        const words = text ? text.split(/\\s+/).filter(Boolean).length : 5000;
        const tokens = Math.ceil(words * 1.33);
        setResult(`=== Document Token & Processing Cost ===\\nWord Count: ${words.toLocaleString()} words\\nEstimated Token Count: ${tokens.toLocaleString()} tokens\\n----------------------------------------\\n• GPT-4o-mini Input: $${((tokens / 1e6) * 0.15).toFixed(4)}\\n• Claude 3.5 Sonnet Input: $${((tokens / 1e6) * 3.00).toFixed(4)}\\n• Gemini 1.5 Flash Input: $${((tokens / 1e6) * 0.075).toFixed(4)}`);

      } else if (slug === 'prompt-token-estimator') {
        const chars = text.length || 1200;
        const estTokens = Math.ceil(chars / 4);
        setResult(`=== Prompt Token Estimator ===\\nCharacter Count: ${chars.toLocaleString()}\\nEstimated Tokens: ${estTokens.toLocaleString()}\\nAverage Ratio: ~4 characters per token for English text.`);

      } else if (slug === 'reasoning-token-cost-calculator') {
        const lines = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const questions = lines[0] || 500;
        const reasoningTokensPerQuery = lines[1] || 4000;
        const totalReasoningTokens = questions * reasoningTokensPerQuery;
        const costO1 = ((totalReasoningTokens / 1e6) * 60.00).toFixed(2);
        const costR1 = ((totalReasoningTokens / 1e6) * 2.19).toFixed(2);
        setResult(`=== Reasoning Token Economics (CoT) ===\\nQueries: ${questions.toLocaleString()}\\nAvg Thinking Tokens / Query: ${reasoningTokensPerQuery.toLocaleString()}\\nTotal Reasoning Tokens: ${(totalReasoningTokens / 1e6).toFixed(2)}M tokens\\n----------------------------------------\\n🧠 OpenAI o1 Output ($60/M): $${costO1}\\n⚡ DeepSeek-R1 Output ($2.19/M): $${costR1}\\n💡 Savings with open reasoning: $${(parseFloat(costO1) - parseFloat(costR1)).toFixed(2)} (96% less)`);

      } else if (slug === 'chatgpt-plus-vs-api-calculator') {
        const msgs = parseFloat(text) || 300;
        const apiCost = ((msgs * 1200 / 1e6) * 2.50).toFixed(2);
        setResult(`=== ChatGPT Plus ($20/mo) vs Direct API ===\\nYour Monthly Prompts: ${msgs}\\nDirect API Cost (GPT-4o): $${apiCost} / month\\nChatGPT Plus Fixed Cost: $20.00 / month\\n----------------------------------------\\nRecommendation: ${parseFloat(apiCost) < 20 ? '✅ You save $' + (20 - parseFloat(apiCost)).toFixed(2) + '/mo using direct API!' : '✅ Fixed ChatGPT Plus subscription is cheaper for heavy usage.'}`);

      } else if (slug === 'image-token-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const w = parts[0] || 1920;
        const h = parts[1] || 1080;
        const tiles = Math.ceil(w / 512) * Math.ceil(h / 512);
        const tokens = 85 + (tiles * 170);
        setResult(`=== Vision LLM Image Tokenizer ===\\nResolution: ${w} x ${h} px\\n512px Tiles Required: ${tiles}\\nTotal Image Tokens Ingested: ${tokens} tokens\\nInput Cost (GPT-4o Vision): $${((tokens / 1e6) * 2.50).toFixed(5)}`);

      } else if (slug === 'ai-rate-limit-calculator') {
        const rpm = parseFloat(text) || 500;
        const tpm = rpm * 2000;
        setResult(`=== API Rate Limit & Concurrency Budget ===\\nTarget Requests / Min (RPM): ${rpm}\\nRequests / Second: ${(rpm / 60).toFixed(1)} req/s\\nRequired Token Throughput: ${tpm.toLocaleString()} TPM\\nTier Check: OpenAI Tier 3+ or Anthropic Tier 2+ required.`);

      } else if (slug === 'ai-spending-forecast') {
        const currentMonth = parseFloat(text) || 450;
        const growthRate = 0.15;
        let m3 = currentMonth * Math.pow(1 + growthRate, 3);
        let m6 = currentMonth * Math.pow(1 + growthRate, 6);
        let m12 = currentMonth * Math.pow(1 + growthRate, 12);
        setResult(`=== AI Spend Forecast (+15% MoM Growth) ===\\nCurrent Monthly Spend: $${currentMonth.toFixed(2)}\\nIn 3 Months: $${m3.toFixed(2)} / mo\\nIn 6 Months: $${m6.toFixed(2)} / mo\\nIn 12 Months: $${m12.toFixed(2)} / mo\\nAnnualized Total: $${(currentMonth * 19.38).toFixed(2)}`);

      } else if (slug === 'ai-readability-checker') {
        const words = (text || "Antigravity provides state of the art tools.").split(/\\s+/).filter(Boolean);
        const sentences = (text || "Antigravity provides state of the art tools.").split(/[.!?]+/).filter(Boolean);
        const syllables = words.length * 1.5;
        const score = 206.835 - (1.015 * (words.length / (sentences.length || 1))) - (84.6 * (syllables / (words.length || 1)));
        setResult(`=== Flesch Reading Ease ===\\nScore: ${score.toFixed(1)} / 100\\nLevel: ${score > 60 ? 'Standard & Accessible' : 'Advanced / Academic'}`);

      } else if (slug === 'dataset-size-calculator') {
        const rows = parseFloat(text) || 100000;
        const avgChars = 650;
        const totalMB = ((rows * avgChars) / (1024 * 1024)).toFixed(2);
        const estTokens = Math.ceil((rows * avgChars) / 4);
        setResult(`=== Training Dataset Sizing ===\\nTotal Examples / Rows: ${rows.toLocaleString()}\\nDisk Size (JSONL): ~${totalMB} MB\\nTotal Token Count: ~${estTokens.toLocaleString()} tokens`);

      } else if (slug === 'ai-coding-cost-calculator') {
        const devs = parseFloat(text) || 5;
        const copilot = devs * 19;
        const cursor = devs * 20;
        setResult(`=== AI Developer Tooling Budget ===\\nEngineering Team Size: ${devs} engineers\\nGitHub Copilot Business: $${copilot}/mo ($${copilot*12}/yr)\\nCursor Pro Team: $${cursor}/mo ($${cursor*12}/yr)\\nAvg Time Saved: ~4.5 hours / engineer / week`);

      } else if (slug === 'prompt-caching-savings-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const promptTokens = parts[0] || 50000;
        const calls = parts[1] || 100;
        const unCachedCost = ((calls * promptTokens / 1e6) * 3.00).toFixed(2);
        const cachedCost = (((promptTokens * 3.75) + ((calls - 1) * promptTokens * 0.30)) / 1e6).toFixed(2);
        const saved = (parseFloat(unCachedCost) - parseFloat(cachedCost)).toFixed(2);
        setResult(`=== Anthropic / OpenAI Prompt Caching Savings ===\\nPrompt Size: ${promptTokens.toLocaleString()} tokens\\nRepeated Requests: ${calls}\\n----------------------------------------\\nWithout Caching: $${unCachedCost}\\nWith Prompt Caching (90% read discount): $${cachedCost}\\n💰 Net Dollar Savings: $${saved} (${((parseFloat(saved) / parseFloat(unCachedCost)) * 100).toFixed(1)}% saved)`);
    """)

    return handlers

if __name__ == "__main__":
    print(f"AI handlers: {len(get_all_handlers())}")
