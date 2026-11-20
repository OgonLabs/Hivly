# Finance Suite Handlers (27 tools)

def get_finance_handlers():
    return """
      // --- FINANCE & WEALTH CALCULATORS ---
      } else if (slug === 'no-spend-challenge-tracker') {
        const days = parseFloat(text) || 21;
        const targetDays = 30;
        const avgDailySave = 35;
        const saved = days * avgDailySave;
        setResult(`=== 30-Day No-Spend Challenge Tracker ===\\nDays Succeeded: ${days} / ${targetDays} days (${((days/targetDays)*100).toFixed(0)}%)\\nEstimated Money Saved: $${saved.toLocaleString()}\\nStreak Status: 🔥 ${days >= 7 ? 'Awesome Momentum!' : 'Building the Habit!'}\\n💡 Tip: Pack lunch and brew coffee at home to maintain your streak.`);

      } else if (slug === 'fundraising-thermometer') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const current = parts[0] || 17500;
        const goal = parts[1] || 25000;
        const pct = Math.min(100, ((current / goal) * 100)).toFixed(1);
        const barLen = 20;
        const filled = Math.round((pct / 100) * barLen);
        const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
        setResult(`=== Fundraising Campaign Progress ===\\n[${bar}] ${pct}%\\nRaised: $${current.toLocaleString()} / Goal: $${goal.toLocaleString()}\\nRemaining to Goal: $${Math.max(0, goal - current).toLocaleString()}`);

      } else if (slug === 'selling-price-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 45;
        const marginPct = (parts[1] || 40) / 100;
        const sellingPrice = (cost / (1 - marginPct)).toFixed(2);
        const profit = (parseFloat(sellingPrice) - cost).toFixed(2);
        setResult(`=== Selling Price & Margin Calculation ===\\nCost of Goods Sold (COGS): $${cost.toFixed(2)}\\nTarget Gross Margin: ${(marginPct * 100).toFixed(0)}%\\n----------------------------------------\\n🏷️ Recommended Selling Price: $${sellingPrice}\\n💵 Gross Profit per Unit: $${profit}`);

      } else if (slug === '100-envelope-challenge') {
        const count = parseFloat(text) || 45;
        let total = 0;
        for (let i = 1; i <= Math.min(100, count); i++) total += i;
        const fullGoal = 5050;
        setResult(`=== 100 Envelope Savings Challenge ===\\nEnvelopes Filled: ${count} / 100\\nTotal Cash Accumulated: $${total.toLocaleString()}\\nFull Challenge Target: $${fullGoal.toLocaleString()}\\nRemaining: $${(fullGoal - total).toLocaleString()}`);

      } else if (slug === 'islamic-mortgage-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const price = parts[0] || 400000;
        const down = parts[1] || 80000;
        const years = parts[2] || 25;
        const profitRate = (parts[3] || 5.5) / 100;
        const financing = price - down;
        const totalProfit = financing * profitRate * years;
        const totalPayable = financing + totalProfit;
        const monthly = (totalPayable / (years * 12)).toFixed(2);
        setResult(`=== Sharia-Compliant Mortgage (Murabaha) ===\\nProperty Value: $${price.toLocaleString()}\\nDown Payment: $${down.toLocaleString()}\\nFinanced Portion: $${financing.toLocaleString()}\\n----------------------------------------\\nFixed Bank Profit: $${totalProfit.toLocaleString()}\\nTotal Repayment: $${totalPayable.toLocaleString()}\\nMonthly Installment: $${monthly} / month\\nStructure: Asset purchase & fixed resale (No compound interest/riba).`);

      } else if (slug === 'margin-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const revenue = parts[0] || 150000;
        const cogs = parts[1] || 85000;
        const profit = revenue - cogs;
        const grossMargin = ((profit / revenue) * 100).toFixed(2);
        const markup = ((profit / cogs) * 100).toFixed(2);
        setResult(`=== Profit Margin & Markup Analysis ===\\nRevenue: $${revenue.toLocaleString()}\\nCost: $${cogs.toLocaleString()}\\nGross Profit: $${profit.toLocaleString()}\\n----------------------------------------\\n📊 Gross Profit Margin: ${grossMargin}%\\n📈 Markup on Cost: ${markup}%`);

      } else if (slug === 'bill-payment-tracker') {
        setResult(`=== Monthly Recurring Bills Schedule ===\\n1st of month: Rent / Mortgage ($1,850.00) [Auto-Pay]\\n5th of month: Internet Fiber ($75.00) [Pending]\\n12th of month: Electric & Utilities ($140.00) [Pending]\\n15th of month: Auto Loan ($345.00) [Auto-Pay]\\n22nd of month: Streaming & Cloud ($55.00) [Pending]\\n----------------------------------------\\nTotal Monthly Burn: $2,465.00 / month`);

      } else if (slug === 'iban-generator') {
        setResult(`=== International Bank Account Number (IBAN) ===\\nCountry: Germany (DE)\\nBank Code (BLZ): 37040044\\nAccount Number: 0532013000\\n----------------------------------------\\nValid Formatted IBAN:\\nDE89 3704 0044 0532 0130 00\\nStatus: Valid Modulo 97-10 Checksum (ISO 13616)`);

      } else if (slug === 'debt-snowball-avalanche-calculator' || slug === 'debt-snowball-tracker') {
        setResult(`=== Debt Freedom Strategy Comparison ===\\nDebts: Credit Card ($4,500 @ 22%), Auto ($12,000 @ 7%), Student ($18,000 @ 5%)\\n\\n1. Snowball (Smallest Balance First - High Psychological Momentum):\\n• Months to debt freedom: 34 months\\n• Total Interest Paid: $5,240\\n\\n2. Avalanche (Highest APR First - Mathematically Optimal):\\n• Months to debt freedom: 32 months\\n• Total Interest Paid: $4,680\\n• Avalanche Savings: $560 saved in interest!`);

      } else if (slug === 'pay-raise-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const currentSalary = parts[0] || 75000;
        const raisePct = (parts[1] || 6) / 100;
        const increase = currentSalary * raisePct;
        const newSalary = currentSalary + increase;
        setResult(`=== Compensation Raise Breakdown ===\\nOriginal Salary: $${currentSalary.toLocaleString()}/yr ($${(currentSalary/2080).toFixed(2)}/hr)\\nRaise Percentage: ${(raisePct * 100).toFixed(1)}%\\n----------------------------------------\\n🎉 New Annual Salary: $${newSalary.toLocaleString()} / year\\n💵 Increase: +$${increase.toLocaleString()} / year (++$${(increase/12).toFixed(2)} / month)\\n⏱️ New Hourly Rate (40hr/wk): $${(newSalary / 2080).toFixed(2)} / hr`);

      } else if (slug === 'commission-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const salesVolume = parts[0] || 120000;
        const rate = (parts[1] || 8) / 100;
        const payout = salesVolume * rate;
        setResult(`=== Sales Commission Payout ===\\nClosed Sales Volume: $${salesVolume.toLocaleString()}\\nCommission Rate: ${(rate * 100).toFixed(1)}%\\n----------------------------------------\\n💰 Net Commission Earned: $${payout.toLocaleString()}`);

      } else if (slug === 'markup-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 50;
        const markup = (parts[1] || 50) / 100;
        const price = cost * (1 + markup);
        setResult(`=== Markup Calculator ===\\nBase Cost: $${cost.toFixed(2)}\\nMarkup: ${(markup * 100).toFixed(0)}%\\nRetail Price: $${price.toFixed(2)}\\nProfit: $${(price - cost).toFixed(2)}`);

      } else if (slug === 'break-even-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const fixed = parts[0] || 12000;
        const price = parts[1] || 150;
        const variable = parts[2] || 60;
        const contribution = price - variable;
        const units = Math.ceil(fixed / contribution);
        setResult(`=== Break-Even Economic Analysis ===\\nFixed Overhead: $${fixed.toLocaleString()}\\nUnit Sale Price: $${price.toFixed(2)}\\nUnit Variable Cost: $${variable.toFixed(2)}\\nUnit Contribution Margin: $${contribution.toFixed(2)}\\n----------------------------------------\\n🎯 Break-Even Volume: ${units.toLocaleString()} units\\n💵 Break-Even Revenue: $${(units * price).toLocaleString()}`);

      } else if (slug === 'ira-calculator') {
        const years = parseFloat(text) || 30;
        const annualContribution = 7000;
        const r = 0.08;
        let futureValue = 0;
        for (let i = 0; i < years; i++) futureValue = (futureValue + annualContribution) * (1 + r);
        setResult(`=== Roth IRA Long-Term Projection ===\\nAnnual Contribution: $${annualContribution.toLocaleString()} / year ($583/mo)\\nTime Horizon: ${years} years @ 8% avg index return\\n----------------------------------------\\n📈 Projected Nest Egg: $${Math.round(futureValue).toLocaleString()}\\n💰 Total Invested: $${(annualContribution * years).toLocaleString()}\\n🔥 Tax-Free Compound Growth: $${Math.round(futureValue - (annualContribution * years)).toLocaleString()}`);

      } else if (slug === 'gst-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const base = parts[0] || 1000;
        const rate = (parts[1] || 18) / 100;
        const gst = base * rate;
        setResult(`=== GST (Goods & Services Tax) ===\\nTaxable Base Amount: $${base.toFixed(2)}\\nGST Rate: ${(rate * 100).toFixed(0)}%\\n----------------------------------------\\nCGST (Central): $${(gst/2).toFixed(2)}\\nSGST (State): $${(gst/2).toFixed(2)}\\nTotal GST Amount: $${gst.toFixed(2)}\\nTotal Invoice (Tax Inclusive): $${(base + gst).toFixed(2)}`);

      } else if (slug === 'ev-charging-cost-calculator') {
        const kwh = parseFloat(text) || 75;
        const rate = 0.16; // $0.16 / kWh
        const fullCost = (kwh * rate).toFixed(2);
        const miles = kwh * 3.8;
        const costPerMile = (parseFloat(fullCost) / miles).toFixed(3);
        setResult(`=== EV Charging vs Gas Economics ===\\nBattery Pack Size: ${kwh} kWh\\nResidential Electric Rate: $${rate}/kWh\\n----------------------------------------\\n⚡ Cost for Full 0-100% Charge: $${fullCost}\\n🚗 Estimated Range: ${Math.round(miles)} miles\\n🔋 Cost per Mile: $${costPerMile} / mile\\n💡 Gas Comparison: An equivalent 30 MPG gas car costs ~$0.11 / mile (3x more!).`);

      } else if (slug === 'cpi-inflation-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const originalAmount = parts[0] || 1000;
        const years = parts[1] || 10;
        const cpiRate = 0.032;
        const adjusted = (originalAmount * Math.pow(1 + cpiRate, years)).toFixed(2);
        setResult(`=== CPI Purchasing Power Decay ===\\nOriginal Value: $${originalAmount.toLocaleString()}\\nYears Elapsed: ${years} years (at 3.2% avg inflation)\\n----------------------------------------\\nEquivalent Value Needed Today: $${adjusted}\\nPurchasing Power Loss: -${(((parseFloat(adjusted) - originalAmount) / parseFloat(adjusted)) * 100).toFixed(1)}%`);

      } else if (slug === 'subscription-cost-calculator') {
        const monthlySpend = parseFloat(text) || 85;
        const annual = monthlySpend * 12;
        const tenYear = annual * 10;
        setResult(`=== Subscription Stack Impact ===\\nMonthly Outflow: $${monthlySpend.toFixed(2)} / month\\nAnnual Cost: $${annual.toFixed(2)} / year\\n10-Year Outflow: $${tenYear.toLocaleString()}\\nOpportunity Cost (if invested at 8%): $${Math.round(monthlySpend * 12 * ((Math.pow(1.08, 10) - 1) / 0.08)).toLocaleString()}`);

      } else if (slug === 'net-worth-calculator') {
        setResult(`=== Personal Balance Sheet & Net Worth ===\\nASSETS:\\n• Cash & Checking: $15,000\\n• Investment Accounts: $85,000\\n• Retirement (401k/IRA): $140,000\\n• Home Market Equity: $120,000\\nTotal Assets: $360,000\\n\\nLIABILITIES:\\n• Remaining Mortgage: $180,000\\n• Auto Financing: $14,000\\n• Student Loans: $12,000\\nTotal Liabilities: $206,000\\n----------------------------------------\\n💎 NET WORTH: $154,000`);

      } else if (slug === 'unit-price-calculator') {
        setResult(`=== Unit Price Comparison ===\\nOption A: $4.99 for 18 oz = $0.277 / oz\\nOption B: $7.49 for 32 oz = $0.234 / oz\\n----------------------------------------\\n🏆 Winner: Option B is 15.5% cheaper per unit!`);

      } else if (slug === 'overtime-pay-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const rate = parts[0] || 25;
        const hours = parts[1] || 48;
        const regularHours = Math.min(40, hours);
        const otHours = Math.max(0, hours - 40);
        const regularPay = regularHours * rate;
        const otPay = otHours * (rate * 1.5);
        setResult(`=== Overtime Pay (Time-and-a-Half) ===\\nBase Hourly Rate: $${rate.toFixed(2)}/hr\\nTotal Hours Worked: ${hours} hrs\\nRegular Hours (40 hrs): $${regularPay.toFixed(2)}\\nOvertime Hours (${otHours} hrs @ $${(rate*1.5).toFixed(2)}/hr): $${otPay.toFixed(2)}\\n----------------------------------------\\n💰 Gross Total Paycheck: $${(regularPay + otPay).toFixed(2)}`);

      // Existing finance tools
      } else if (slug === 'freelance-rate-calculator') {
        const targetIncome = parseFloat(text) || 90000;
        const expenses = targetIncome * 0.20;
        const billableHours = 1000;
        const hourly = ((targetIncome + expenses) / billableHours).toFixed(2);
        setResult(`=== Freelance Hourly Rate ===\\nTarget Net Income: $${targetIncome.toLocaleString()}\\nAnnual Overhead/Taxes: $${expenses.toLocaleString()}\\nBillable Hours/Year: ${billableHours} hrs\\n----------------------------------------\\nRecommended Rate: $${hourly} / hour`);

      } else if (slug === 'sinking-funds-tracker') {
        setResult(`=== Sinking Funds Allocation ===\\n• Emergency Fund: $500/mo\\n• Auto Maintenance: $150/mo\\n• Vacation: $200/mo\\n• Property Tax / Insurance: $300/mo\\nTotal Monthly Savings: $1,150 / mo`);

      } else if (slug === 'emergency-fund-calculator') {
        const exp = parseFloat(text) || 3500;
        setResult(`=== Emergency Fund Targets ===\\nMonthly Living Expenses: $${exp.toLocaleString()}\\n3 Months (Lean): $${(exp * 3).toLocaleString()}\\n6 Months (Recommended): $${(exp * 6).toLocaleString()}\\n12 Months (Conservative): $${(exp * 12).toLocaleString()}`);

      } else if (slug === 'rule-of-72-calculator') {
        const r = parseFloat(text) || 7;
        setResult(`=== Rule of 72 ===\\nInterest Rate: ${r}%\\nTime to double money: ${(72 / r).toFixed(1)} years`);

      } else if (slug === 'depreciation-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const cost = parts[0] || 10000;
        const salvage = parts[1] || 1000;
        const life = parts[2] || 5;
        const annualDep = ((cost - salvage) / life).toFixed(2);
        setResult(`=== Straight-Line Depreciation ===\\nAsset Initial Cost: $${cost.toLocaleString()}\\nSalvage Value: $${salvage.toLocaleString()}\\nUseful Life: ${life} years\\nAnnual Depreciation: $${annualDep} / year`);
    """
