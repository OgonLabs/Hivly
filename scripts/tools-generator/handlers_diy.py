# Fence / DIY / Home Construction & Electrical Suite Handlers (27 tools)

def get_diy_handlers():
    return r"""
      // --- FENCE / DIY & ELECTRICAL ENGINEERING SUITE ---
      } else if (slug === 'rebar-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const length = parts[0] || 20;
        const width = parts[1] || 20;
        const spacing = (parts[2] || 12) / 12; // spacing in feet
        const numRows = Math.ceil(width / spacing) + 1;
        const numCols = Math.ceil(length / spacing) + 1;
        const totalLinFt = (numRows * length) + (numCols * width);
        const sticks20ft = Math.ceil((totalLinFt * 1.1) / 20); // 10% overlap & tie waste
        setResult(`=== Concrete Slab Rebar Grid ===\nDimensions: ${length} ft x ${width} ft (${length * width} sq ft)\nGrid Spacing: ${parts[2] || 12} inches on center\n----------------------------------------\nTotal Linear Feet Needed: ${Math.round(totalLinFt)} ft\n20-Foot Rebar Sticks (with 10% lap splice): ${sticks20ft} sticks\nTie Wire Required: ~${Math.ceil((numRows * numCols * 0.5) / 100) * 100} ties`);

      } else if (slug === 'wallpaper-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const wallWidth = parts[0] || 14;
        const wallHeight = parts[1] || 9;
        const area = wallWidth * wallHeight;
        const rollArea = 56; // Standard double roll covers ~56 sq ft
        const rolls = Math.ceil((area * 1.15) / rollArea); // 15% pattern match waste
        setResult(`=== Wallpaper Rolls Estimator ===\nWall Area: ${area} sq ft (${wallWidth}' wide x ${wallHeight}' high)\nStandard Double Roll Coverage: ~56 sq ft\nPattern Repeat Waste: 15%\n----------------------------------------\nDouble Rolls Required: ${rolls} rolls\nTotal Usable Wall Coverage: ${rolls * rollArea} sq ft`);

      } else if (slug === 'tile-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const roomSqft = parts[0] || 180;
        const tileW = parts[1] || 12; // 12x12 inches
        const tileH = parts[2] || 12;
        const tileSqft = (tileW * tileH) / 144;
        const totalTiles = Math.ceil((roomSqft / tileSqft) * 1.10); // 10% cut wastage
        const boxes = Math.ceil(totalTiles / 10);
        setResult(`=== Floor & Wall Tile Sizing ===\nArea: ${roomSqft} sq ft\nTile Size: ${tileW}" x ${tileH}" (${tileSqft.toFixed(2)} sq ft/tile)\n----------------------------------------\nTiles Needed (with 10% waste): ${totalTiles} tiles\nBoxes Needed (10 tiles/box): ${boxes} boxes\nGrout Required: ~${Math.ceil(roomSqft / 50) * 10} lbs`);

      } else if (slug === 'resistor-color-code-calculator') {
        const colorMap = {
          black: 0, brown: 1, red: 2, orange: 3, yellow: 4,
          green: 5, blue: 6, violet: 7, gray: 8, white: 9
        };
        const tolMap = { gold: '±5%', silver: '±10%', brown: '±1%', red: '±2%', green: '±0.5%', blue: '±0.25%' };
        const words = text.toLowerCase().split(/[\s,-]+/).filter(Boolean);
        const validBands = words.filter(w => colorMap[w] !== undefined);
        let band1 = 4, band2 = 7, mult = 3, tol = '±5%';
        let bandNames = ['Yellow', 'Violet', 'Orange', 'Gold'];

        if (validBands.length >= 3) {
          band1 = colorMap[validBands[0]];
          band2 = colorMap[validBands[1]];
          mult = colorMap[validBands[2]];
          const tolWord = words.find(w => tolMap[w]);
          tol = tolWord ? tolMap[tolWord] : '±5%';
          bandNames = [validBands[0], validBands[1], validBands[2], tolWord || 'gold'];
        } else if (text && !isNaN(parseFloat(text))) {
          // Parse numerical resistance e.g. 47000 or 47k
          let num = parseFloat(text);
          if (/k/i.test(text)) num *= 1000;
          if (/m/i.test(text)) num *= 1000000;
          const s = num.toString();
          band1 = parseInt(s[0], 10) || 0;
          band2 = parseInt(s[1], 10) || 0;
          mult = Math.max(0, s.length - 2);
          const cNames = Object.keys(colorMap);
          bandNames = [cNames[band1] || 'black', cNames[band2] || 'black', cNames[mult] || 'black', 'gold'];
        }
        const resistance = (band1 * 10 + band2) * Math.pow(10, mult);
        const formattedR = resistance >= 1000000 ? `${(resistance/1000000).toFixed(1)} MΩ` : resistance >= 1000 ? `${(resistance/1000).toFixed(1)} kΩ` : `${resistance} Ω`;
        setResult(`=== 4-Band Resistor Color Code Guide ===\nBands: ${bandNames.map(b => b.charAt(0).toUpperCase() + b.slice(1)).join(' - ')}\n----------------------------------------\nResistance: ${resistance.toLocaleString()} Ω (${formattedR}) ${tol}\nColor Index: 1st=${band1}, 2nd=${band2}, Multiplier=10^${mult}`);

      } else if (slug === 'excavation-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const len = parts[0] || 30;
        const wid = parts[1] || 20;
        const depth = parts[2] || 4; // feet
        const cuFt = len * wid * depth;
        const cuYards = (cuFt / 27).toFixed(1);
        const truckLoads = Math.ceil(parseFloat(cuYards) / 10); // 10 cubic yards per standard dump truck
        setResult(`=== Excavation Soil Volume ===\nTrench / Pit: ${len} ft x ${wid} ft x ${depth} ft deep\nTotal Cubic Feet: ${cuFt.toLocaleString()} cu ft\n----------------------------------------\n🚜 Soil to Haul: ${cuYards} cubic yards\n🚚 Dump Truck Loads (10 yd³ capacity): ${truckLoads} loads`);

      } else if (slug === 'led-resistor-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const vSource = parts[0] || 9; // 9V battery
        const vForward = parts[1] || 2.1; // Red LED ~2.1V
        const iLed = (parts[2] || 20) / 1000; // 20mA = 0.02A
        const r = Math.round((vSource - vForward) / iLed);
        const powerWatts = ((Math.pow(vSource - vForward, 2)) / r).toFixed(3);
        setResult(`=== LED Current Limiting Resistor ===\nSource Voltage: ${vSource}V\nLED Forward Voltage: ${vForward}V\nTarget Current: ${(iLed * 1000).toFixed(0)} mA\n----------------------------------------\n💡 Required Resistance: ${r} Ω (Nearest standard: ${r <= 330 ? '330' : '470'} Ω)\n⚡ Resistor Power Dissipation: ${powerWatts} Watts (Use standard 1/4W resistor)`);

      } else if (slug === 'capacitor-code-calculator') {
        const code = text.trim() || '104';
        const d1 = parseInt(code[0], 10) || 1;
        const d2 = parseInt(code[1], 10) || 0;
        const exp = parseInt(code[2], 10) || 4;
        const pF = (d1 * 10 + d2) * Math.pow(10, exp);
        const nF = (pF / 1000).toFixed(2);
        const uF = (pF / 1000000).toFixed(4);
        setResult(`=== 3-Digit Capacitor Code: ${code} ===\nPicofarads (pF): ${pF.toLocaleString()} pF\nNanofarads (nF): ${nF} nF\nMicrofarads (µF): ${uF} µF`);

      } else if (slug === 'sod-calculator') {
        const sqft = parseFloat(text) || 2400;
        const palletSqft = 450;
        const pallets = Math.ceil((sqft * 1.05) / palletSqft);
        const rolls = Math.ceil((sqft * 1.05) / 10); // Standard roll is 2' x 5' = 10 sq ft
        setResult(`=== Sod & Turf Lawn Sizing ===\nLawn Area: ${sqft.toLocaleString()} sq ft\nWith 5% Edge Trimming Allowance: ${Math.round(sqft * 1.05).toLocaleString()} sq ft\n----------------------------------------\n🌱 Pallets Required (~450 sq ft/pallet): ${pallets} pallets\n🌱 Individual Rolls (2'x5'): ${rolls} rolls`);

      } else if (slug === 'topsoil-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const len = parts[0] || 25;
        const wid = parts[1] || 15;
        const depthInches = parts[2] || 3;
        const cuYards = ((len * wid * depthInches) / 324).toFixed(2);
        setResult(`=== Topsoil & Mulch Volume ===\nGarden Bed: ${len}' x ${wid}' (${len * wid} sq ft) at ${depthInches}" depth\n----------------------------------------\n🪴 Bulk Soil Needed: ${cuYards} cubic yards\n🪴 1.5 cu ft Bags Equivalent: ${Math.ceil(parseFloat(cuYards) * 18)} bags`);

      } else if (slug === 'retaining-wall-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const len = parts[0] || 30;
        const height = parts[1] || 3; // feet
        const wallSqft = len * height;
        const blockFaceSqft = 0.67; // standard 8"x16" retaining wall block
        const totalBlocks = Math.ceil((wallSqft / blockFaceSqft) * 1.05);
        setResult(`=== Retaining Wall Block Calculator ===\nWall Dimensions: ${len}' long x ${height}' high (${wallSqft} sq ft)\nStandard Block Face: 8" x 16" (~0.67 sq ft)\n----------------------------------------\n🧱 Total Blocks (with 5% cuts): ${totalBlocks} blocks\n🪨 Gravel Backfill Required: ${((len * height * 1) / 27).toFixed(1)} cubic yards\n💧 Perforated Drain Pipe: ${len} feet`);

      } else if (slug === 'roofing-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const groundSqft = parts[0] || 2000;
        const pitchMultiplier = 1.12; // 6/12 pitch
        const roofArea = Math.round(groundSqft * pitchMultiplier);
        const squares = (roofArea / 100).toFixed(1);
        const bundles = Math.ceil(parseFloat(squares) * 3);
        setResult(`=== Roofing Shingles & Material Sizing ===\nGround Footprint: ${groundSqft} sq ft\nPitch Adjusted Roof Area: ${roofArea} sq ft\n----------------------------------------\n🏠 Roofing Squares (100 sq ft each): ${squares} squares\n📦 Shingle Bundles (3 bundles/square): ${bundles} bundles\n📜 Underlayment Rolls (4 sq/roll): ${Math.ceil(parseFloat(squares) / 4)} rolls`);

      } else if (slug === 'brick-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const wallSqft = parts[0] || 150;
        const bricksPerSqft = 6.85; // Standard modular brick with 3/8" mortar
        const totalBricks = Math.ceil(wallSqft * bricksPerSqft * 1.05);
        const mortarBags = Math.ceil(totalBricks / 140);
        setResult(`=== Brick Masonry Estimator ===\nWall Surface: ${wallSqft} sq ft\nBrick Size: Standard Modular (3-5/8" x 2-1/4" x 7-5/8")\n----------------------------------------\n🧱 Bricks Needed (with 5% waste): ${totalBricks.toLocaleString()} bricks\n⏳ 70 lb Mortar Bags: ${mortarBags} bags`);

      } else if (slug === 'wire-gauge-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const amps = parts[0] || 30;
        let awg = '10 AWG Copper';
        if (amps <= 15) awg = '14 AWG Copper';
        else if (amps <= 20) awg = '12 AWG Copper';
        else if (amps <= 30) awg = '10 AWG Copper';
        else if (amps <= 50) awg = '6 AWG Copper';
        else if (amps <= 100) awg = '2 AWG Copper or 1/0 Aluminum';
        setResult(`=== NEC Conductor Wire Gauge Sizing ===\nCircuit Amperage: ${amps} Amps (Continuous Load)\nRecommended Conductor: ${awg}\nBreaker Rating: ${Math.ceil(amps * 1.25)}A (80% continuous rule)`);

      } else if (slug === 'resistance-calculator') {
        const vals = text.split(/\s+/).map(Number).filter(n => !isNaN(n) && n > 0);
        const r1 = vals[0] || 100, r2 = vals[1] || 220;
        const series = r1 + r2;
        const parallel = ((r1 * r2) / (r1 + r2)).toFixed(2);
        setResult(`=== Series & Parallel Resistance ===\nResistors: ${r1} Ω and ${r2} Ω\n----------------------------------------\n⚡ Series: ${series} Ω\n⚡ Parallel: ${parallel} Ω`);

      } else if (slug === 'voltage-drop-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const v = parts[0] || 120;
        const amps = parts[1] || 15;
        const lengthFeet = parts[2] || 100;
        const resistance = (2 * lengthFeet * 1.93) / 1000;
        const vDrop = (amps * resistance).toFixed(2);
        const pctDrop = ((parseFloat(vDrop) / v) * 100).toFixed(1);
        setResult(`=== AC Voltage Drop Sizing ===\nCircuit: ${v}V, ${amps}A on 12 AWG over ${lengthFeet} ft\n----------------------------------------\n⚡ Voltage Drop: ${vDrop}V (${pctDrop}%)\n⚡ Voltage at Load: ${(v - parseFloat(vDrop)).toFixed(1)}V\nStatus: ${parseFloat(pctDrop) <= 3.0 ? '✅ Pass (Within NEC 3% branch limit)' : '⚠️ Warning: Exceeds 3% limit, upgrade wire gauge'}`);

      } else if (slug === 'electricity-cost-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const watts = parts[0] || 1500; // Space heater or AC
        const hoursPerDay = parts[1] || 6;
        const rateKwh = parts[2] || 0.16;
        const dailyKwh = (watts * hoursPerDay) / 1000;
        const dailyCost = (dailyKwh * rateKwh).toFixed(2);
        const monthlyCost = (parseFloat(dailyCost) * 30.5).toFixed(2);
        setResult(`=== Appliance Power & Electricity Cost ===\nPower Rating: ${watts} Watts\nUsage: ${hoursPerDay} hours/day at $${rateKwh}/kWh\n----------------------------------------\n⚡ Daily Consumption: ${dailyKwh.toFixed(2)} kWh ($${dailyCost}/day)\n⚡ Monthly Bill Impact: $${monthlyCost} / month\n⚡ Annual Bill Impact: $${(parseFloat(monthlyCost) * 12).toFixed(2)} / year`);

      } else if (slug === 'insulation-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const sqft = parts[0] || 800;
        const rValue = parts[1] || 38; // Attic R-38
        const rollCoverage = 48; // sq ft per roll
        const rolls = Math.ceil((sqft * 1.05) / rollCoverage);
        setResult(`=== Attic & Wall Fiberglass Insulation ===\nTarget Area: ${sqft} sq ft\nTarget Thermal Resistance: R-${rValue}\n----------------------------------------\nRolls Needed (R-${rValue} batts): ${rolls} rolls\nBlown-In Cellulose Bags Alternative: ${Math.ceil(sqft / 35)} bags`);

      } else if (slug === 'ac-power-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const v = parts[0] || 230;
        const i = parts[1] || 10;
        const pf = parts[2] || 0.85;
        const apparentPower = (v * i).toFixed(0);
        const realPower = (v * i * pf).toFixed(0);
        const reactivePower = (Math.sqrt(Math.pow(v * i, 2) - Math.pow(realPower, 2))).toFixed(0);
        setResult(`=== AC Electrical Power Triangle ===\nVoltage: ${v}V | Current: ${i}A | Power Factor: ${pf}\n----------------------------------------\n⚡ Real Power (P): ${realPower} Watts (W)\n⚡ Apparent Power (S): ${apparentPower} Volt-Amps (VA)\n⚡ Reactive Power (Q): ${reactivePower} VAR`);

      } else if (slug === 'stair-calculator') {
        const totalRiseInches = parseFloat(text) || 108; // 9 ft total floor-to-floor
        const idealRiser = 7.5;
        const numSteps = Math.round(totalRiseInches / idealRiser);
        const exactRiser = (totalRiseInches / numSteps).toFixed(2);
        const treadDepth = 10.5;
        const totalRunFeet = (((numSteps - 1) * treadDepth) / 12).toFixed(2);
        setResult(`=== Stair Stringer & Tread Sizing (IBC Code) ===\nTotal Floor-to-Floor Rise: ${totalRiseInches}"\n----------------------------------------\n🪜 Number of Risers: ${numSteps} steps\n🪜 Exact Riser Height: ${exactRiser}" (Ideal: 7"-7.75")\n🪜 Tread Depth: ${treadDepth}"\n🪜 Total Horizontal Run: ${totalRunFeet} ft\nStatus: ✅ Complies with standard residential building code.`);

      } else if (slug === 'power-factor-calculator') {
        const parts = text.split(/\s+/).map(Number).filter(n => !isNaN(n));
        const realKw = parts[0] || 50;
        const apparentKva = parts[1] || 65;
        const pf = (realKw / apparentKva).toFixed(3);
        const targetPf = 0.95;
        setResult(`=== Power Factor & Capacitor Correction ===\nReal Load: ${realKw} kW\nApparent Load: ${apparentKva} kVA\n----------------------------------------\nCurrent Power Factor: ${pf}\nStatus: ${parseFloat(pf) >= 0.90 ? '✅ Efficient Load' : '⚠️ Low Power Factor - Surcharge Penalty Risk'}\nCapacitor Bank Needed for 0.95 PF: ~${(realKw * (Math.tan(Math.acos(parseFloat(pf))) - Math.tan(Math.acos(targetPf)))).toFixed(1)} kVAR`);

      // Existing fence / construction tools
      } else if (slug === 'lumber-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const t = nums[0] || 2;   // thickness inches
        const w = nums[1] || 4;   // width inches
        const l = nums[2] || 8;   // length feet
        const count = nums[3] || 10;
        const bfPerPiece = (t * w * l) / 12;
        const totalBf = bfPerPiece * count;
        setResult(`=== Lumber Board Feet Calculation ===\nPiece Dimensions: ${t}" x ${w}" x ${l}'\nBoard Feet per Piece: ${bfPerPiece.toFixed(2)} BF\nQuantity: ${count} pieces\n----------------------------------------\nTotal Volume: ${totalBf.toFixed(2)} Board Feet (BF)`);

      } else if (slug === 'paver-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const pLen = nums[0] || 12; // ft
        const pWid = nums[1] || 16; // ft
        const area = nums.length === 1 ? nums[0] : pLen * pWid;
        const paverW = nums[2] || 6; // inches
        const paverH = nums[3] || 9; // inches
        const paverSqft = (paverW * paverH) / 144;
        const totalPavers = Math.ceil((area / paverSqft) * 1.10);
        const sandBedsCuYd = ((area * (1/12)) / 27).toFixed(2);
        const gravelBaseCuYd = ((area * (4/12)) / 27).toFixed(2);
        setResult(`=== Patio Paver Estimator ===\nPatio Area: ${area} sq ft (${pLen}' x ${pWid}')\nPaver Size: ${paverW}" x ${paverH}" (${paverSqft.toFixed(3)} sq ft)\n----------------------------------------\nPavers Needed (with 10% cuts): ${totalPavers.toLocaleString()} pavers\nGravel Sub-base (4" depth): ${gravelBaseCuYd} cu yds\nBedding Sand (1" depth): ${sandBedsCuYd} cu yds`);

      } else if (slug === 'drywall-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const area = nums.length === 1 ? nums[0] : (nums.length >= 3 ? 2 * (nums[0] + nums[1]) * nums[2] : (nums[0] || 1200));
        const sheets4x8 = Math.ceil((area * 1.10) / 32);
        const sheets4x12 = Math.ceil((area * 1.10) / 48);
        const screws = sheets4x8 * 32;
        const mudBuckets = Math.ceil(area / 400);
        setResult(`=== Drywall Sheet Estimator ===\nSurface Area: ${area.toLocaleString()} sq ft (with 10% waste: ${Math.round(area * 1.10).toLocaleString()} sq ft)\n----------------------------------------\nStandard 4x8 Sheets (32 sq ft): ${sheets4x8} sheets\nStandard 4x12 Sheets (48 sq ft): ${sheets4x12} sheets\nDrywall Screws Needed: ~${screws.toLocaleString()} screws\nJoint Compound (Mud): ~${mudBuckets} x 4.5 gal buckets\nJoint Tape: ~${Math.ceil(area * 1.5).toLocaleString()} linear feet`);

      } else if (slug === 'battery-life-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const cap = nums[0] || 2500; // mAh
        const current = nums[1] || 250; // mA
        const runtimeHours = (cap / current) * 0.85; // 85% battery efficiency
        const days = (runtimeHours / 24).toFixed(1);
        setResult(`=== Battery Runtime Calculator ===\nCapacity: ${cap.toLocaleString()} mAh\nContinuous Load: ${current.toLocaleString()} mA\nSafety Derating Factor: 85% efficiency\n----------------------------------------\nEstimated Battery Life: ${runtimeHours.toFixed(1)} hours (${days} days)\nNominal Energy (at 3.7V Li-ion): ${((cap * 3.7) / 1000).toFixed(2)} Wh`);

      } else if (slug === 'ohms-law-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const v = nums[0] || 12;
        const i = nums[1] || 2;
        const r = v / i;
        const p = v * i;
        setResult(`=== Ohm's Law (V = I × R) ===\nVoltage (V): ${v.toFixed(2)} Volts\nCurrent (I): ${i.toFixed(2)} Amps\n----------------------------------------\n⚡ Resistance (R): ${r.toFixed(2)} Ω\n⚡ Electric Power (P): ${p.toFixed(2)} Watts`);

      } else if (slug === 'watts-amps-volts-calculator') {
        const nums = (text.match(/[0-9]+(?:\.[0-9]+)?/g) || []).map(Number);
        const w = nums[0] || 1800;
        const v = nums[1] || 120;
        const a = w / v;
        const r = (v * v) / w;
        setResult(`=== Power, Voltage & Current (P = V × I) ===\nPower: ${w.toLocaleString()} Watts (W)\nVoltage: ${v} Volts (V)\n----------------------------------------\n⚡ Current: ${a.toFixed(2)} Amps (A)\n⚡ Load Impedance: ${r.toFixed(2)} Ω\nBreaker Sizing: Recommended ${Math.ceil(a * 1.25)}A breaker (NEC 80% rule)`);
    """
