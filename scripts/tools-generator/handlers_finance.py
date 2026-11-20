# Finance Suite Handlers (27 tools)

def get_finance_handlers():
    return r"""
      // --- FINANCE & WEALTH CALCULATORS ---
      } else if (slug === 'no-spend-challenge-tracker') {
        const days = parseFloat(text) || 21;
        const targetDays = 30;
        const avgDailySave = 35;
        const saved = days * avgDailySave;
        setResult(`=== 30-Day No-Spend Challenge Tracker ===\nDays Succeeded: ${days} / ${targetDays} days (${((days/targetDays)*100).toFixed(0)}%)\nEstimated Money Saved: $${saved.toLocaleString()}\nStreak Status: 🔥 ${days >= 7 ? 'Awesome Momentum!' : 'Building the Habit!'}\n💡 Tip: Pack lunch and brew coffee at home to maintain your streak.`);

      } else if (slug === 'fundraising-thermometer') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const current = parts[0] || 17500;
        const goal = parts[1] || 25000;
        const pct = Math.min(100, ((current / goal) * 100)).toFixed(1);
        const barLen = 20;
        const filled = Math.round((pct / 100) * barLen);
        const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
        setResult(`=== Fundraising Campaign Progress ===\n[${bar}] ${pct}%\nRaised: $${current.toLocaleString()} / Goal: $${goal.toLocaleString()}\nRemaining to Goal: $${Math.max(0, goal - current).toLocaleString()}`);

      } else if (slug === 'selling-price-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 45;
        const marginPct = (parts[1] || 40) / 100;
        const sellingPrice = (cost / (1 - marginPct)).toFixed(2);
        const profit = (parseFloat(sellingPrice) - cost).toFixed(2);
        setResult(`=== Selling Price & Margin Calculation ===\nCost of Goods Sold (COGS): $${cost.toFixed(2)}\nTarget Gross Margin: ${(marginPct * 100).toFixed(0)}%\n----------------------------------------\n🏷️ Recommended Selling Price: $${sellingPrice}\n💵 Gross Profit per Unit: $${profit}`);

      } else if (slug === '100-envelope-challenge') {
        const count = parseFloat(text) || 45;
        let total = 0;
        for (let i = 1; i <= Math.min(100, count); i++) total += i;
        const fullGoal = 5050;
        setResult(`=== 100 Envelope Savings Challenge ===\nEnvelopes Filled: ${count} / 100\nTotal Cash Accumulated: $${total.toLocaleString()}\nFull Challenge Target: $${fullGoal.toLocaleString()}\nRemaining: $${(fullGoal - total).toLocaleString()}`);

      } else if (slug === 'islamic-mortgage-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const price = parts[0] || 400000;
        const down = parts[1] || 80000;
        const years = parts[2] || 25;
        const profitRate = (parts[3] || 5.5) / 100;
        const financing = price - down;
        const totalProfit = financing * profitRate * years;
        const totalPayable = financing + totalProfit;
        const monthly = (totalPayable / (years * 12)).toFixed(2);
        setResult(`=== Sharia-Compliant Mortgage (Murabaha) ===\nProperty Value: $${price.toLocaleString()}\nDown Payment: $${down.toLocaleString()}\nFinanced Portion: $${financing.toLocaleString()}\n----------------------------------------\nFixed Bank Profit: $${totalProfit.toLocaleString()}\nTotal Repayment: $${totalPayable.toLocaleString()}\nMonthly Installment: $${monthly} / month\nStructure: Asset purchase & fixed resale (No compound interest/riba).`);

      } else if (slug === 'margin-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const revenue = parts[0] || 150000;
        const cogs = parts[1] || 85000;
        const profit = revenue - cogs;
        const grossMargin = ((profit / revenue) * 100).toFixed(2);
        const markup = ((profit / cogs) * 100).toFixed(2);
        setResult(`=== Profit Margin & Markup Analysis ===\nRevenue: $${revenue.toLocaleString()}\nCost: $${cogs.toLocaleString()}\nGross Profit: $${profit.toLocaleString()}\n----------------------------------------\n📊 Gross Profit Margin: ${grossMargin}%\n📈 Markup on Cost: ${markup}%`);

      } else if (slug === 'bill-payment-tracker') {
        const lines = text ? text.split('\n').filter(Boolean) : [];
        let items = [];
        let total = 0;
        if (lines.length > 0) {
          for (const line of lines) {
            const match = line.match(/^([^$0-9]+)?[\$]?\s*([0-9]+(?:\.[0-9]+)?)(.*)$/);
            if (match) {
              const name = (match[1] || 'Bill').trim();
              const amt = parseFloat(match[2]) || 0;
              const note = (match[3] || '').trim();
              total += amt;
              items.push(`• ${name}: $${amt.toFixed(2)} ${note ? `[${note}]` : ''}`);
            }
          }
        }
        if (items.length === 0) {
          items = [
            '• Rent / Mortgage: $1,850.00 [Auto-Pay]',
            '• Internet Fiber: $75.00 [Pending]',
            '• Electric & Utilities: $140.00 [Pending]',
            '• Auto Loan: $345.00 [Auto-Pay]',
            '• Streaming & Cloud: $55.00 [Pending]'
          ];
          total = 2465;
        }
        setResult(`=== Monthly Recurring Bills Schedule ===\n${items.join('\n')}\n----------------------------------------\nTotal Monthly Burn: $${total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} / month`);

      } else if (slug === 'iban-generator') {
        const clean = text.trim();
        const countryMatch = clean.match(/^[A-Za-z]{2}/);
        const country = countryMatch ? countryMatch[0].toUpperCase() : 'DE';
        const rawDigits = clean.replace(/[^0-9]/g, '');
        const bban = (rawDigits.length >= 10 ? rawDigits.slice(0, 18) : '370400440532013000').padEnd(18, '0');
        // ISO 7064 MOD 97-10 checksum
        const rearranged = bban + country.split('').map(c => c.charCodeAt(0) - 55).join('') + '00';
        let remainder = 0;
        for (let i = 0; i < rearranged.length; i++) {
          remainder = (remainder * 10 + parseInt(rearranged[i], 10)) % 97;
        }
        const checkDigits = String(98 - remainder).padStart(2, '0');
        const fullIban = country + checkDigits + bban;
        const formatted = fullIban.match(/.{1,4}/g).join(' ');
        setResult(`=== International Bank Account Number (IBAN) ===\nCountry: ${country}\nBBAN / Account: ${bban}\nCheck Digits (Mod 97-10): ${checkDigits}\n----------------------------------------\nValid Formatted IBAN:\n${formatted}\nStatus: Verified ISO 13616 / ISO 7064 Mod 97 Compliant`);

      } else if (slug === 'debt-snowball-avalanche-calculator' || slug === 'debt-snowball-tracker') {
        const lines = text ? text.split('\n').filter(Boolean) : [];
        let debts = [];
        for (const line of lines) {
          const parts = line.split(/[,\s]+/).filter(Boolean);
          if (parts.length >= 2) {
            const name = isNaN(parts[0]) ? parts[0] : `Debt ${debts.length + 1}`;
            const num1 = parseFloat(parts[1]) || 0;
            const num2 = parseFloat(parts[2]) || 0;
            const bal = isNaN(parts[0]) ? num1 : parseFloat(parts[0]);
            const apr = isNaN(parts[0]) ? num2 : num1;
            if (bal > 0) debts.push({ name, bal, apr });
          }
        }
        if (debts.length === 0) {
          debts = [
            { name: 'Credit Card', bal: 4500, apr: 22 },
            { name: 'Auto Loan', bal: 12000, apr: 7 },
            { name: 'Student Loan', bal: 18000, apr: 5 }
          ];
        }
        const snowball = [...debts].sort((a, b) => a.bal - b.bal);
        const avalanche = [...debts].sort((a, b) => b.apr - a.apr);
        const totalBal = debts.reduce((sum, d) => sum + d.bal, 0);
        setResult(`=== Debt Freedom Strategy Comparison ===\nTotal Outstanding Balance: $${totalBal.toLocaleString()}\n\n1. Snowball Order (Smallest Balance First - Fast Psychological Wins):\n${snowball.map((d, i) => `  ${i+1}. ${d.name}: $${d.bal.toLocaleString()} (${d.apr}% APR)`).join('\n')}\n\n2. Avalanche Order (Highest APR First - Saves Most Interest):\n${avalanche.map((d, i) => `  ${i+1}. ${d.name}: ${d.apr}% APR ($${d.bal.toLocaleString()})`).join('\n')}`);

      } else if (slug === 'pay-raise-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const currentSalary = parts[0] || 75000;
        const raisePct = (parts[1] || 6) / 100;
        const increase = currentSalary * raisePct;
        const newSalary = currentSalary + increase;
        setResult(`=== Compensation Raise Breakdown ===\nOriginal Salary: $${currentSalary.toLocaleString()}/yr ($${(currentSalary/2080).toFixed(2)}/hr)\nRaise Percentage: ${(raisePct * 100).toFixed(1)}%\n----------------------------------------\n🎉 New Annual Salary: $${newSalary.toLocaleString()} / year\n💵 Increase: +$${increase.toLocaleString()} / year (+$${(increase/12).toFixed(2)} / month)\n⏱️ New Hourly Rate (40hr/wk): $${(newSalary / 2080).toFixed(2)} / hr`);

      } else if (slug === 'commission-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const salesVolume = parts[0] || 120000;
        const rate = (parts[1] || 8) / 100;
        const payout = salesVolume * rate;
        setResult(`=== Sales Commission Payout ===\nClosed Sales Volume: $${salesVolume.toLocaleString()}\nCommission Rate: ${(rate * 100).toFixed(1)}%\n----------------------------------------\n💰 Net Commission Earned: $${payout.toLocaleString()}`);

      } else if (slug === 'markup-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 50;
        const markup = (parts[1] || 50) / 100;
        const price = cost * (1 + markup);
        setResult(`=== Markup Calculator ===\nBase Cost: $${cost.toFixed(2)}\nMarkup: ${(markup * 100).toFixed(0)}%\nRetail Price: $${price.toFixed(2)}\nProfit: $${(price - cost).toFixed(2)}`);

      } else if (slug === 'break-even-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const fixed = parts[0] || 12000;
        const price = parts[1] || 150;
        const variable = parts[2] || 60;
        const contribution = price - variable;
        const units = Math.ceil(fixed / contribution);
        setResult(`=== Break-Even Economic Analysis ===\nFixed Overhead: $${fixed.toLocaleString()}\nUnit Sale Price: $${price.toFixed(2)}\nUnit Variable Cost: $${variable.toFixed(2)}\nUnit Contribution Margin: $${contribution.toFixed(2)}\n----------------------------------------\n🎯 Break-Even Volume: ${units.toLocaleString()} units\n💵 Break-Even Revenue: $${(units * price).toLocaleString()}`);

      } else if (slug === 'ira-calculator') {
        const years = parseFloat(text) || 30;
        const annualContribution = 7000;
        const r = 0.08;
        let futureValue = 0;
        for (let i = 0; i < years; i++) futureValue = (futureValue + annualContribution) * (1 + r);
        setResult(`=== Roth IRA Long-Term Projection ===\nAnnual Contribution: $${annualContribution.toLocaleString()} / year ($583/mo)\nTime Horizon: ${years} years @ 8% avg index return\n----------------------------------------\n📈 Projected Nest Egg: $${Math.round(futureValue).toLocaleString()}\n💰 Total Invested: $${(annualContribution * years).toLocaleString()}\n🔥 Tax-Free Compound Growth: $${Math.round(futureValue - (annualContribution * years)).toLocaleString()}`);

      } else if (slug === 'gst-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const base = parts[0] || 1000;
        const rate = (parts[1] || 18) / 100;
        const gst = base * rate;
        setResult(`=== GST (Goods & Services Tax) ===\nTaxable Base Amount: $${base.toFixed(2)}\nGST Rate: ${(rate * 100).toFixed(0)}%\n----------------------------------------\nCGST (Central): $${(gst/2).toFixed(2)}\nSGST (State): $${(gst/2).toFixed(2)}\nTotal GST Amount: $${gst.toFixed(2)}\nTotal Invoice (Tax Inclusive): $${(base + gst).toFixed(2)}`);

      } else if (slug === 'ev-charging-cost-calculator') {
        const kwh = parseFloat(text) || 75;
        const rate = 0.16; // $0.16 / kWh
        const fullCost = (kwh * rate).toFixed(2);
        const miles = kwh * 3.8;
        const costPerMile = (parseFloat(fullCost) / miles).toFixed(3);
        setResult(`=== EV Charging vs Gas Economics ===\nBattery Pack Size: ${kwh} kWh\nResidential Electric Rate: $${rate}/kWh\n----------------------------------------\n⚡ Cost for Full 0-100% Charge: $${fullCost}\n🚗 Estimated Range: ${Math.round(miles)} miles\n🔋 Cost per Mile: $${costPerMile} / mile\n💡 Gas Comparison: An equivalent 30 MPG gas car costs ~$0.11 / mile (3x more!).`);

      } else if (slug === 'cpi-inflation-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const originalAmount = parts[0] || 1000;
        const years = parts[1] || 10;
        const cpiRate = 0.032;
        const adjusted = (originalAmount * Math.pow(1 + cpiRate, years)).toFixed(2);
        setResult(`=== CPI Purchasing Power Decay ===\nOriginal Value: $${originalAmount.toLocaleString()}\nYears Elapsed: ${years} years (at 3.2% avg inflation)\n----------------------------------------\nEquivalent Value Needed Today: $${adjusted}\nPurchasing Power Loss: -${(((parseFloat(adjusted) - originalAmount) / parseFloat(adjusted)) * 100).toFixed(1)}%`);

      } else if (slug === 'subscription-cost-calculator') {
        const monthlySpend = parseFloat(text) || 85;
        const annual = monthlySpend * 12;
        const tenYear = annual * 10;
        setResult(`=== Subscription Stack Impact ===\nMonthly Outflow: $${monthlySpend.toFixed(2)} / month\nAnnual Cost: $${annual.toFixed(2)} / year\n10-Year Outflow: $${tenYear.toLocaleString()}\nOpportunity Cost (if invested at 8%): $${Math.round(monthlySpend * 12 * ((Math.pow(1.08, 10) - 1) / 0.08)).toLocaleString()}`);

      } else if (slug === 'net-worth-calculator') {
        const lines = text ? text.split('\n').filter(Boolean) : [];
        let assets = 0;
        let liabilities = 0;
        if (lines.length > 0) {
          for (const line of lines) {
            const num = parseFloat(line.replace(/[^0-9.-]/g, '')) || 0;
            if (/debt|loan|mortgage|liability|owe|card/i.test(line) || num < 0) {
              liabilities += Math.abs(num);
            } else {
              assets += Math.abs(num);
            }
          }
        }
        if (assets === 0 && liabilities === 0) {
          assets = 360000;
          liabilities = 206000;
        }
        const netWorth = assets - liabilities;
        setResult(`=== Personal Balance Sheet & Net Worth ===\nTotal Assets: $${assets.toLocaleString()}\nTotal Liabilities: $${liabilities.toLocaleString()}\n----------------------------------------\n💎 NET WORTH: $${netWorth.toLocaleString()}\nSolvency Ratio: ${(liabilities > 0 ? (assets / liabilities).toFixed(2) : 'Debt Free')}x`);

      } else if (slug === 'unit-price-calculator') {
        // e.g. "4.99 18 vs 7.49 32" or "4.99 for 18 oz, 7.49 for 32 oz"
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const p1 = nums[0] || 4.99, q1 = nums[1] || 18;
        const p2 = nums[2] || 7.49, q2 = nums[3] || 32;
        const u1 = p1 / q1;
        const u2 = p2 / q2;
        const better = u1 < u2 ? 'Option A' : 'Option B';
        const diffPct = Math.abs((u1 - u2) / Math.max(u1, u2) * 100).toFixed(1);
        setResult(`=== Unit Price Comparison ===\nOption A: $${p1.toFixed(2)} for ${q1} units = $${u1.toFixed(3)} / unit\nOption B: $${p2.toFixed(2)} for ${q2} units = $${u2.toFixed(3)} / unit\n----------------------------------------\n🏆 Winner: ${better} is ${diffPct}% cheaper per unit!`);

      } else if (slug === 'overtime-pay-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const rate = parts[0] || 25;
        const hours = parts[1] || 48;
        const regularHours = Math.min(40, hours);
        const otHours = Math.max(0, hours - 40);
        const regularPay = regularHours * rate;
        const otPay = otHours * (rate * 1.5);
        setResult(`=== Overtime Pay (Time-and-a-Half) ===\nBase Hourly Rate: $${rate.toFixed(2)}/hr\nTotal Hours Worked: ${hours} hrs\nRegular Hours (40 hrs): $${regularPay.toFixed(2)}\nOvertime Hours (${otHours} hrs @ $${(rate*1.5).toFixed(2)}/hr): $${otPay.toFixed(2)}\n----------------------------------------\n💰 Gross Total Paycheck: $${(regularPay + otPay).toFixed(2)}`);

      // Existing finance tools
      } else if (slug === 'freelance-rate-calculator') {
        const targetIncome = parseFloat(text) || 90000;
        const expenses = targetIncome * 0.20;
        const billableHours = 1000;
        const hourly = ((targetIncome + expenses) / billableHours).toFixed(2);
        setResult(`=== Freelance Hourly Rate ===\nTarget Net Income: $${targetIncome.toLocaleString()}\nAnnual Overhead/Taxes: $${expenses.toLocaleString()}\nBillable Hours/Year: ${billableHours} hrs\n----------------------------------------\nRecommended Rate: $${hourly} / hour`);

      } else if (slug === 'sinking-funds-tracker') {
        const lines = text ? text.split('\n').filter(Boolean) : [];
        let funds = [];
        let total = 0;
        for (const line of lines) {
          const m = line.match(/^([^0-9$]+)?[\$]?\s*([0-9]+(?:\.[0-9]+)?)/);
          if (m) {
            const name = (m[1] || 'Fund').trim();
            const amt = parseFloat(m[2]) || 0;
            total += amt;
            funds.push(`• ${name}: $${amt.toFixed(2)}/mo`);
          }
        }
        if (funds.length === 0) {
          funds = [
            '• Emergency Fund: $500.00/mo',
            '• Auto Maintenance: $150.00/mo',
            '• Vacation & Travel: $200.00/mo',
            '• Property Tax & Insurance: $300.00/mo'
          ];
          total = 1150;
        }
        setResult(`=== Sinking Funds Allocation ===\n${funds.join('\n')}\n----------------------------------------\nTotal Monthly Savings Target: $${total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} / mo`);

      } else if (slug === 'emergency-fund-calculator') {
        const exp = parseFloat(text) || 3500;
        setResult(`=== Emergency Fund Targets ===\nMonthly Living Expenses: $${exp.toLocaleString()}\n3 Months (Lean): $${(exp * 3).toLocaleString()}\n6 Months (Recommended): $${(exp * 6).toLocaleString()}\n12 Months (Conservative): $${(exp * 12).toLocaleString()}`);

      } else if (slug === 'rule-of-72-calculator') {
        const r = parseFloat(text) || 7;
        setResult(`=== Rule of 72 ===\nInterest Rate: ${r}%\nTime to double money: ${(72 / r).toFixed(1)} years`);

      } else if (slug === 'depreciation-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 10000;
        const salvage = parts[1] || 1000;
        const life = parts[2] || 5;
        const annualDep = ((cost - salvage) / life).toFixed(2);
        setResult(`=== Straight-Line Depreciation ===\nAsset Initial Cost: $${cost.toLocaleString()}\nSalvage Value: $${salvage.toLocaleString()}\nUseful Life: ${life} years\nAnnual Depreciation: $${annualDep} / year`);
    """
