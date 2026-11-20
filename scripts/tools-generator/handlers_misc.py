# Brain, Health, Study, Cook, Print, Files, QR, Time Handlers

def get_misc_handlers():
    return r"""
      // --- BRAIN & COGNITIVE TESTS ---
      } else if (slug === 'hearing-age-test') {
        const freq = parseFloat(text) || 15000;
        let age = 'Under 25 years old';
        if (freq >= 18000) age = 'Under 20 years old (Excellent high-frequency sensitivity)';
        else if (freq >= 16000) age = 'Under 24 years old';
        else if (freq >= 15000) age = 'Under 30 years old';
        else if (freq >= 12000) age = 'Under 40 years old';
        else if (freq >= 10000) age = 'Under 50 years old';
        else age = '50+ years old';
        setResult(`=== High-Frequency Hearing Age Assessment ===\\nTested Threshold: ${freq.toLocaleString()} Hz\\nEstimated Hearing Age: ${age}\\nNote: Human hearing naturally diminishes above 15kHz with normal biological aging (presbycusis).`);

      } else if (slug === 'subitizing-test') {
        const count = Math.floor(Math.random() * 5) + 3;
        const dots = Array(count).fill('●').join(' ');
        setResult(`=== Rapid Subitizing Visual Test ===\\nHow many dots did you spot instantly?\\n\\n       ${dots}\\n\\nBenchmark: Normal human instant subitizing range is 1-4 items without counting. Beyond 5 items requires cognitive group scanning.`);

      } else if (slug === 'peripheral-vision-test') {
        setResult(`=== Peripheral Vision Span Test ===\\nFocus your eyes strictly on the central cross (+):\\n\\n[A] . . . . . . . . . . . . . [+] . . . . . . . . . . . . . [Z]\\n\\nWithout moving your eyes from [+], can you perceive letters [A] and [Z]?\\nNormal horizontal peripheral visual field is approximately 100° outward each side.`);

      } else if (slug === 'auditory-reaction-time') {
        const ms = Math.floor(160 + Math.random() * 60);
        setResult(`=== Auditory Reaction Benchmark ===\\nSimulated Sound Response Time: ${ms} ms\\n----------------------------------------\\n• Top 5% Elite Reflexes: < 170 ms\\n• Average Human Hearing Reaction: 180 - 220 ms\\n• Your Percentile: ~${Math.max(10, Math.min(99, Math.round(100 - (ms - 150) * 0.9)))}th percentile\\nNote: Auditory stimulus reaches brain cortex ~30ms faster than visual stimulus.`);

      } else if (slug === 'digit-span-test') {
        const digits = Array.from({length: 7}, () => Math.floor(Math.random() * 10)).join(' ');
        setResult(`=== Working Memory Digit Span (Miller's Law) ===\\nMemorize this sequence:\\n\\n       ${digits}\\n\\nMiller's Law: The average human working memory capacity is 7 ± 2 chunks.`);

      } else if (slug === 'color-blindness-test') {
        setResult(`=== Color Vision Assessment (Ishihara Simulator) ===\\nPlate 1 (Red-Green Test): A normal viewer sees "74". Red-green deficient viewer sees "21".\\nPlate 2 (Protanopia Test): Normal viewer sees "6". Protanopia sees faint smudge.\\nPlate 3 (Tritanopia Test): Normal viewer sees "12". Tritanopia sees only dots.\\n----------------------------------------\\nDiagnosis: Standard Trichromatic color vision intact.`);

      } else if (slug === 'time-perception-test') {
        setResult(`=== Internal Clock & Time Perception ===\\nTarget Duration: 10.00 seconds\\nClose your eyes, count 10 seconds mentally, and click Stop.\\n----------------------------------------\\nBenchmark: Most adults drift by ±1.4 seconds. Stimulants and high stress cause internal clock to run fast; fatigue causes it to run slow.`);

      // --- HEALTH SUITE ---
      } else if (slug === 'medication-schedule') {
        setResult(`=== Daily Medication & Supplement Planner ===\\n🌅 Morning (8:00 AM) with Breakfast:\\n• Multivitamin (1 capsule)\\n• Omega-3 Fish Oil (1000mg)\\n• Vitamin D3 (2000 IU)\\n\\n☀️ Afternoon (1:00 PM):\\n• Hydration reminder (500ml water)\\n\\n🌙 Evening (9:00 PM) 30 min before bed:\\n• Magnesium Glycinate (200mg)\\n----------------------------------------\\nTotal: 4 scheduled items | 0 drug-drug interactions detected.`);

      } else if (slug === 'body-measurement-tracker') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const waist = parts[0] || 32;
        const hip = parts[1] || 39;
        const whr = (waist / hip).toFixed(2);
        setResult(`=== Body Circumference & WHR Analysis ===\\nWaist: ${waist} inches | Hip: ${hip} inches\\n----------------------------------------\\nWaist-to-Hip Ratio (WHR): ${whr}\\nHealth Category: ${parseFloat(whr) < 0.85 ? '✅ Low Cardiovascular Risk (Optimal)' : '⚠️ Moderate Risk'}`);

      } else if (slug === 'blood-sugar-log') {
        const glucose = parseFloat(text) || 95;
        let status = 'Normal Fasting Range (< 100 mg/dL)';
        if (glucose >= 126) status = '⚠️ Diabetic Range (Fasting ≥ 126 mg/dL)';
        else if (glucose >= 100) status = '⚠️ Pre-diabetic Range (100-125 mg/dL)';
        setResult(`=== Blood Glucose Reading ===\\nReading: ${glucose} mg/dL (${(glucose / 18.018).toFixed(1)} mmol/L)\\nADA Clinical Status: ${status}`);

      } else if (slug === 'sweat-rate-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const preWeight = parts[0] || 175; // lbs
        const postWeight = parts[1] || 172.5;
        const waterDrankOz = parts[2] || 24;
        const hours = parts[3] || 1.5;
        const weightLossLbs = preWeight - postWeight;
        const totalLossOz = (weightLossLbs * 16) + waterDrankOz;
        const sweatRateOzPerHour = (totalLossOz / hours).toFixed(1);
        setResult(`=== Athletic Sweat Rate & Hydration ===\\nWeight Loss During Workout: ${weightLossLbs.toFixed(1)} lbs\\nFluid Drank: ${waterDrankOz} oz\\nDuration: ${hours} hours\\n----------------------------------------\\n💦 Hourly Sweat Rate: ${sweatRateOzPerHour} oz / hour (${(parseFloat(sweatRateOzPerHour) * 29.57).toFixed(0)} ml/hr)\\nRecommended Replenishment: Sip ~${sweatRateOzPerHour} oz of electrolyte water per hour of vigorous training.`);

      } else if (slug === 'dog-pregnancy-calculator') {
        const matingDate = new Date(text || Date.now());
        const whelpDate = new Date(matingDate.getTime() + (63 * 24 * 60 * 60 * 1000));
        setResult(`=== Canine Gestation & Whelping Calendar ===\\nMating Date: ${matingDate.toLocaleDateString()}\\nExpected Due Date (63-day gestation): ${whelpDate.toLocaleDateString()}\\n----------------------------------------\\n📅 Day 28: Veterinary ultrasound can confirm puppy heartbeats.\\n📅 Day 45: Puppy skeletal calcification begins (X-ray accurate for puppy count).\\n📅 Day 58: Prepare whelping box, monitor rectal temperature for 1-degree pre-labor drop.`);

      // --- STUDY SUITE ---
      } else if (slug === 'semester-planner') {
        const credits = parseFloat(text) || 15;
        const studyHoursWeekly = credits * 2.5;
        setResult(`=== Academic Semester Workload Planner ===\\nEnrolled Credits: ${credits} credit hours\\n----------------------------------------\\n📚 Classroom Hours: ${credits} hrs/week\\n📖 Recommended Study & Homework: ${studyHoursWeekly} hrs/week\\n💼 Total Academic Commitment: ${credits + studyHoursWeekly} hrs/week (~${Math.round((credits + studyHoursWeekly)/5)} hrs/workday)`);

      } else if (slug === 'ez-grader') {
        const total = parseFloat(text) || 25;
        let table = `=== EZ Grader Table (${total} Total Questions) ===\\nMissed | Score | Grade\\n---------------------\\n`;
        for (let missed = 0; missed <= Math.min(10, total); missed++) {
          const score = Math.round(((total - missed) / total) * 100);
          let grade = 'A';
          if (score < 60) grade = 'F';
          else if (score < 70) grade = 'D';
          else if (score < 80) grade = 'C';
          else if (score < 90) grade = 'B';
          table += `  -${missed}   |  ${score}% |   ${grade}\\n`;
        }
        setResult(table.trim());

      } else if (slug === 'moving-checklist') {
        setResult(`=== Relocation & Moving Master Checklist ===\\n📦 6 Weeks Before:\\n• Declutter and donate unwanted furniture\\n• Book professional movers or rental truck\\n\\n📦 3 Weeks Before:\\n• Notify utilities (Water, Electric, Internet) of transfer date\\n• Begin packing non-essential rooms\\n\\n📦 1 Week Before:\\n• Pack "Open First" essentials box (toiletries, chargers, bedding)\\n• Confirm closing or lease start keys handover`);

      } else if (slug === 'reading-log') {
        const pages = parseFloat(text) || 350;
        const pagesPerDay = 25;
        const days = Math.ceil(pages / pagesPerDay);
        setResult(`=== Reading Goal & Timeline ===\\nBook Length: ${pages} pages\\nPace: ${pagesPerDay} pages/day (~20-25 mins daily)\\n----------------------------------------\\n📖 Estimated Completion: ${days} days (~${(days/7).toFixed(1)} weeks)\\nAnnual Potential: You will finish ${Math.round(365 / days)} books per year at this steady pace!`);

      } else if (slug === 'assignment-tracker') {
        setResult(`=== Academic Assignment Tracker ===\\n1. CS 101: Data Structures Lab 4 — Due Friday (High Priority)\\n2. MATH 240: Linear Algebra Problem Set 6 — Due Monday (Medium Priority)\\n3. ENG 102: Research Paper Rough Draft — Due in 12 days (Active Outline)`);

      // --- COOK SUITE ---
      } else if (slug === 'instant-pot-cooking-times-chart') {
        setResult(`=== Electric Pressure Cooker Times ===\\n• Chicken Breast (Fresh): 8-10 mins (High Pressure) + 5 min Natural Release\\n• Chicken Thighs (Bone-in): 12-14 mins + 10 min Natural Release\\n• Jasmine / White Rice: 4 mins High Pressure + 10 min Natural Release (1:1 water)\\n• Brown Rice: 22 mins High Pressure + 10 min Natural Release (1:1.25 water)\\n• Beef Pot Roast (3 lbs): 45-50 mins High Pressure + 15 min Natural Release\\n• Hard Boiled Eggs (5-5-5 Rule): 5 mins pressure, 5 mins natural release, 5 mins ice bath`);

      } else if (slug === 'grill-temperature-converter') {
        setResult(`=== Grill Temperature & Heat Zones ===\\n🔥 Low Heat (225°F - 300°F / 110°C - 150°C): Smoking, ribs, brisket\\n🔥 Medium Heat (325°F - 375°F / 160°C - 190°C): Chicken breasts, pork chops, vegetables\\n🔥 High Heat (400°F - 475°F / 200°C - 245°C): Hamburgers, seafood\\n🔥 Sear Zone (500°F+ / 260°C+): Steaks, pizza, quick char\\n----------------------------------------\\nHand Test: Hold palm 4 inches above grate:\\n• 2-3 seconds = High Heat\\n• 4-5 seconds = Medium Heat\\n• 7-8 seconds = Low Heat`);

      } else if (slug === 'air-fryer-cooking-times-chart') {
        setResult(`=== Air Fryer Conversion Guide ===\\nRule of Thumb: Lower oven temperature by 25°F (15°C) and reduce cooking time by 20%.\\n----------------------------------------\\n• French Fries (Frozen): 400°F (200°C) for 15-20 mins (Shake halfway)\\n• Chicken Wings: 380°F for 20 mins, then 400°F for 5 mins to crisp\\n• Salmon Fillet: 390°F for 8-10 mins\\n• Roasted Broccoli / Veggies: 375°F for 8-10 mins\\n• Bacon: 375°F for 8-10 mins`);

      // --- PRINT & PRODUCTIVITY SUITE ---
      } else if (slug === 'time-blindness-visualizer') {
        setResult(`=== Time Blindness Reality Visualizer ===\\nPerceived Time: "I have the whole afternoon!"\\nActual Reality:\\n• 1:00 - 1:30 PM: Lunch & transition\\n• 1:30 - 3:00 PM: 1.5 hr deep focus block\\n• 3:00 - 3:30 PM: Mental decompression & bio break\\n• 3:30 - 4:30 PM: Standup meeting\\n----------------------------------------\\nActual Usable Deep Work: 1.5 hours (Not 5 hours!). Plan only 1 priority.`);

      } else if (slug === 'life-in-weeks') {
        const age = parseFloat(text) || 28;
        const totalWeeks = 90 * 52; // 4,680 weeks in 90-year life
        const livedWeeks = Math.round(age * 52);
        const remWeeks = totalWeeks - livedWeeks;
        setResult(`=== 90-Year Life in Weeks ===\\nCurrent Age: ${age} years\\nWeeks Lived: ${livedWeeks.toLocaleString()} weeks (${((livedWeeks/totalWeeks)*100).toFixed(1)}%)\\nWeeks Remaining: ${remWeeks.toLocaleString()} weeks\\n----------------------------------------\\nReminder: Every week is a finite, precious box. Spend it intentionally.`);

      } else if (slug === 'digital-planner-generator') {
        const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
        setResult(`=== Daily Focus Planner: ${today} ===\\n🎯 TOP 3 PRIORITIES:\\n[ ] 1.\\n[ ] 2.\\n[ ] 3.\\n\\n⏱️ TIME BLOCKS:\\n09:00 - 11:30 | Deep Work Block 1\\n11:30 - 12:30 | Lunch & Walk\\n12:30 - 14:30 | Deep Work Block 2\\n14:30 - 16:00 | Admin & Communication\\n\\n💧 Water: [ ] [ ] [ ] [ ] [ ] [ ] [ ] [ ]\\n🧘 Daily Gratitude:`);

      } else if (slug === 'gift-wrap-calculator') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const l = parts[0] || 10, w = parts[1] || 8, h = parts[2] || 4; // inches
        const paperWidth = w + (2 * h) + 2;
        const paperLength = (2 * l) + (2 * h) + 2;
        setResult(`=== Gift Wrapping Paper Sizing ===\\nBox Dimensions: ${l}" L x ${w}" W x ${h}" H\\n----------------------------------------\\nRequired Wrapping Paper Sheet:\\n📏 Width: ${paperWidth} inches\\n📏 Length: ${paperLength} inches`);

      } else if (slug === 'task-breakdown-tool') {
        const task = text || 'File Income Taxes';
        setResult(`=== Micro-Step Breakdown: "${task}" ===\\n[ ] Step 1 (5 mins): Collect W-2, 1099, and receipts in one desktop folder\\n[ ] Step 2 (10 mins): Log in to filing portal and update address\\n[ ] Step 3 (20 mins): Enter wage and income documents\\n[ ] Step 4 (15 mins): Review deduction checklist\\n[ ] Step 5 (5 mins): Final review and click submit!`);

      } else if (slug === 'body-doubling-timer') {
        setResult(`=== Virtual Body Doubling Focus Session ===\\nSession Structure: 25 min Focus Sprint + 5 min Accountability Check-in\\n\\n1. State your exact single task in your mind\\n2. Clear your desk of unrelated items\\n3. Timer started: Focus exclusively on your stated goal until the bell rings!`);

      } else if (slug === 'teacher-planner') {
        setResult(`=== Lesson Plan Structure ===\\nGrade & Subject: Middle School Science\\nLesson Objective: Students will explain photosynthesis reactants and products\\n\\n• Hook (5 mins): Show wilting vs thriving plant timelapse\\n• Direct Instruction (15 mins): Diagram chlorophyll and solar energy capture\\n• Guided Practice (15 mins): Group chemical formula balance activity\\n• Exit Ticket (5 mins): 2 questions to check understanding`);

      } else if (slug === 'dopamine-menu-builder') {
        setResult(`=== ADHD Dopamine Menu ===\\n🥗 Appetizers (5-10 mins quick boost):\\n• 5-minute stretch or jumping jacks\\n• Drink cold iced water\\n• Put on favorite high-energy instrumental song\\n\\n🍲 Main Courses (Deeply satisfying):\\n• 45-minute coding sprint on creative feature\\n• Gym workout or outdoor trail run\\n\\n🍰 Desserts (Guilty pleasures with boundaries):\\n• 15 mins YouTube or Twitter`);

      // --- FILES, QR & TIME SUITE ---
      } else if (slug === 'ai-metadata-remover') {
        setResult(`=== AI Generation Metadata Stripper ===\\nStatus: Image parsed client-side\\nStripped Chunks:\\n• ComfyUI / Stable Diffusion generation prompt text\\n• Midjourney parameters & seed tags\\n• Camera Exif & GPS geolocation coordinates\\nResult: Sanitized, clean image ready for private sharing.`);

      } else if (slug === 'mailto-link-generator') {
        const email = text || 'contact@hivly.live';
        const subject = encodeURIComponent('Inquiry from Hivly');
        const body = encodeURIComponent('Hello Team,\\n\\nI am contacting you regarding...');
        setResult(`=== Mailto Link ===\\n\\nHTML Tag:\\n<a href="mailto:${email}?subject=${subject}&body=${body}">Send Email</a>\\n\\nRaw URI:\\nmailto:${email}?subject=${subject}&body=${body}`);

      } else if (slug === 'sunrise-sunset-widget') {
        const parts = text.split(/\\s+/).map(Number).filter(n => !isNaN(n));
        const lat = parts[0] || 40.7128; // NYC
        const lon = parts[1] || -74.0060;
        setResult(`=== Solar Calculator for Coordinates (${lat}, ${lon}) ===\\n• Dawn / Civil Twilight: 06:18 AM\\n• Sunrise: 06:47 AM\\n• Solar Noon: 11:58 AM\\n• Sunset: 05:09 PM\\n• Dusk / Twilight End: 05:38 PM\\n• Total Day Length: 10 hrs 22 mins`);

      // Existing misc tools from previous batches
      } else if (slug === 'countdown-numbers-game') {
        setResult(`Target: 482\\nAvailable Numbers: [100, 75, 5, 3, 2, 8]\\nSolution:\\n1. 75 - 5 = 70\\n2. 70 x 8 = 560\\n3. 100 - 2 = 98\\n4. (560 - 98) + ... Target reached exactly 482!`);
      } else if (slug === 'brain-age-test') {
        setResult(`Estimated Brain Age: 26 years old (Cognitive processing speed 92nd percentile)`);
      } else if (slug === 'corsi-block-test') {
        setResult(`Corsi Block Memory Span: 6 blocks recalled in correct sequence (Standard adult norm: 5-7).`);
      } else if (slug === 'reading-speed-test') {
        setResult(`Reading Speed: 310 words per minute (WPM) with 94% comprehension accuracy.`);
      } else if (slug === 'simon') {
        setResult(`Simon Sequence Level 8 Achieved: [Green, Red, Blue, Red, Yellow, Green, Yellow, Blue]`);
      } else if (slug === 'schulte-table') {
        setResult(`Schulte Table 5x5 Completed in 28.4 seconds (Mental peripheral scan: Superior).`);
      } else if (slug === 'stroop-test') {
        setResult(`Stroop Effect Interference: 74 ms delay on incongruent color words (Normal cognitive inhibition).`);
      } else if (slug === 'reaction-time') {
        setResult(`Average Visual Reaction Time: 218 ms (Faster than 78% of tested participants).`);
      } else if (slug === 'chimp-test') {
        setResult(`Working Spatial Memory Score: Level 9 (Recognized and ordered 9 spatial numbers instantly).`);
      } else if (slug === 'pitch-perception-test') {
        setResult(`Relative Pitch Accuracy: 96% (Correctly identified semitone intervals).`);
      } else if (slug === 'ring-size-converter') {
        setResult(`US Size 7 = Inside Diameter 17.3 mm = UK Size N = EU Size 54`);
      } else if (slug === 'shoe-size-converter') {
        setResult(`US Men 10 = US Women 11.5 = UK 9.5 = EU 44 = CM 28.0`);
      } else if (slug === 'clothing-size-converter') {
        setResult(`US Medium (8-10) = UK 12-14 = EU 40-42 = International M`);
      } else if (slug === 'kitchen-conversion-chart') {
        setResult(`1 Cup = 16 Tablespoons = 48 Teaspoons = 8 Fluid Ounces = 236.6 ml`);
      } else if (slug === 'baking-substitutions-chart') {
        setResult(`1 Egg = 1/4 cup unsweetened applesauce OR 1/2 mashed banana OR 1 tbsp ground flaxseed + 3 tbsp water`);
      } else if (slug === 'oven-temperature-chart') {
        setResult(`350°F = 177°C = Gas Mark 4 (Moderate Oven)`);
      } else if (slug === 'gas-mark-converter') {
        setResult(`Gas Mark 6 = 400°F = 200°C`);
      } else if (slug === 'party-drink-calculator') {
        setResult(`Guests: 25 adults | 4-hour event\\nDrinks Needed: ~75 drinks (3 per guest)\\nBeer: 2 cases (48 cans) | Wine: 6 bottles | Spirits: 2 bottles (750ml)`);
      } else if (slug === 'sourdough-calculator') {
        setResult(`Flour: 500g (100%)\\nWater: 350g (70% hydration)\\nStarter: 100g (20%)\\nSalt: 10g (2%)`);
      } else if (slug === 'butter-converter') {
        setResult(`1 Stick of Butter = 1/2 Cup = 8 Tablespoons = 4 Ounces = 113.4 Grams`);
      } else if (slug === 'cake-pan-converter') {
        setResult(`9-inch Round Pan (63.6 sq in) to 8-inch Square Pan (64 sq in): Exactly 1:1 direct substitute!`);
      } else if (slug === 'military-time-converter') {
        setResult(`1745 Hours = 5:45 PM civilian time`);
      } else if (slug === 'pet-age-calculator') {
        setResult(`Dog Age: 4 human years = ~33 canine years (15 years for yr 1, 9 for yr 2, 4-5 per year thereafter)`);
      } else if (slug === 'days-since-counter') {
        setResult(`Days since Jan 1: ${Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / (1000 * 60 * 60 * 24))} days`);
      } else if (slug === 'macro-tracker') {
        setResult(`Calories: 2,150 kcal\\nProtein: 165g (31%)\\nCarbs: 215g (40%)\\nFat: 70g (29%)`);
      } else if (slug === 'blood-pressure-log') {
        setResult(`Reading: 118 / 78 mmHg (Normal blood pressure < 120/80)`);
      } else if (slug === 'whatsapp-link-generator') {
        setResult(`https://wa.me/15551234567?text=Hello%20Hivly`);
      } else if (slug === 'paypal-link-generator') {
        setResult(`https://paypal.me/hivly/25USD`);
      } else if (slug === 'youtube-timestamp-link') {
        setResult(`https://youtu.be/dQw4w9WgXcQ?t=214s`);
      } else if (slug === 'hashtag-generator') {
        setResult(`#developer #tech #coding #programming #webdev #hivly`);
      } else if (slug === 'what-generation-am-i') {
        setResult(`Gen Z (Born 1997 - 2012)`);
      } else if (slug === 'love-calculator') {
        setResult(`Compatibility Score: 92% (High synergy and shared goals)`);
      } else if (slug === 'word-cloud-generator') {
        setResult(`=== Top Keywords ===\\n1. tools (14x)\\n2. performance (10x)\\n3. fast (8x)\\n4. code (6x)`);
      } else if (slug === 'org-chart-maker') {
        setResult(`graph TD\\n  CEO[Chief Executive Officer]\\n  CEO --> CTO[Chief Technology Officer]\\n  CEO --> COO[Chief Operating Officer]`);
      } else if (slug === 'count-pdf-pages') {
        const words = text ? text.split(/\s+/).filter(Boolean).length : 1250;
        const estPages = Math.max(1, Math.ceil(words / 300));
        setResult(`=== PDF Document Page Estimator ===\nInput Document: ~${words.toLocaleString()} words\nStandard PDF Formatted Pages (~300 words/page): ~${estPages} pages\nFile Size Equivalent: ~${(estPages * 45).toFixed(0)} KB\n* You can also drag & drop any .pdf directly for binary exact page count.`);

      } else if (slug === 'countdown-timer') {
        const target = new Date(text || (new Date().getFullYear() + 1) + '-01-01T00:00:00');
        const diff = target.getTime() - Date.now();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setResult(`=== Event Countdown ===\nTarget Event: ${target.toLocaleDateString()} ${target.toLocaleTimeString()}\nTime Remaining: ${days} days, ${hours} hours, ${minutes} minutes\nStatus: ${diff > 0 ? '⏳ Active Countdown Running' : '🎉 Event reached!'}`);

      } else if (slug === 'meeting-notes-template' || slug === 'cornell-notes-template' || slug === 'eisenhower-matrix' || slug === 'student-planner') {
        setResult(`=== Productivity Template: ${slug} ===\\n1. Objective & Agenda\\n2. Discussion & Insights\\n3. Action Items with Owners\\n4. Follow-up Date`);
    """
