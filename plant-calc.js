/* WTPESTORE plant sizing engine. Pure functions, no DOM - see plant-calc-ui.js for the page.
   Every function returns { rows, notes, warn, how, summary, link } or { error }. */
(function (root) {
  'use strict';
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var up = function (x, step) { return Math.ceil(x / step - 1e-9) * step; };
  var f = function (n, d) { d = d == null ? (Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2) : d; return Number(n).toLocaleString('en-IN', { maximumFractionDigits: d }); };
  /* FRP vessels stocked: [name, dia inch, height inch] */
  var VES = [['844', 8, 44], ['1054', 10, 54], ['1248', 12, 48], ['1354', 13, 54], ['1465', 14, 65], ['1665', 16, 65], ['1865', 18, 65], ['2162', 21, 62], ['2472', 24, 72], ['3072', 30, 72], ['3672', 36, 72]]
    .map(function (v) { var d = v[1] * 0.0254, h = v[2] * 0.0254, a = Math.PI * d * d / 4; return { n: v[0], a: a, vol: a * h * 1000 }; });
  /* smallest vessel (or equal vessels in parallel) holding `litre` of resin at max fill, and `lph` at max velocity m/h */
  function vessel(litre, lph, fill, vel) {
    for (var n = 1; n <= 12; n++) for (var i = 0; i < VES.length; i++) {
      var v = VES[i];
      if (litre / n <= v.vol * fill && lph / 1000 / n / v.a <= vel) return { n: n, name: v.n, fill: litre / n / v.vol, vel: lph / 1000 / n / v.a, a: v.a, text: (n > 1 ? n + ' × ' : '') + v.n };
    }
    return null;
  }
  var HP = [0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];
  function motor(kw) { var hp = kw / 0.7457; for (var i = 0; i < HP.length; i++) if (HP[i] >= hp) return HP[i]; return Math.ceil(hp); }
  function pick(list, need) { for (var i = 0; i < list.length; i++) if (list[i] >= need * 0.999) return list[i]; return null; }
  function bad(o, req) { for (var k in req) { var v = o[k], r = req[k]; if (!(v >= r[0] && v <= r[1])) return r[2] + ' should be between ' + f(r[0]) + ' and ' + f(r[1]) + '.'; } return ''; }
  function vtxt(v) { return v ? v.text : 'MSRL vessel, custom size'; }

  /* ---------------- RO ---------------- */
  var RO_MODELS = [200, 500, 1000, 2000, 3000, 4000, 5000];
  var FLUX = { bore: 18, surface: 14, waste: 10 };          /* gfd, mid of FilmTec guideline ranges */
  var SRC = { bore: 'borewell', surface: 'municipal / surface', waste: 'treated waste water' };
  function ro(o) {
    var e = bad(o, { litres: [50, 5e6, 'Daily requirement'], hours: [1, 24, 'Running hours'], tds: [50, 10000, 'Feed TDS'], temp: [5, 45, 'Water temperature'], margin: [0, 100, 'Safety margin'] });
    if (e) return { error: e + (o.tds > 10000 ? ' Above 10,000 ppm needs a high-pressure (sea water) design, please contact us.' : '') };
    var need = o.litres / o.hours * (1 + o.margin / 100);
    var std = pick(RO_MODELS, need), cap = std || up(need, 500);
    /* recovery: limited by plant size (few membranes) and by feed TDS */
    var ySize = cap <= 200 ? .47 : cap <= 500 ? .5 : cap <= 1000 ? .57 : cap <= 2000 ? .6 : cap <= 3000 ? .63 : cap <= 4000 ? .67 : cap <= 5000 ? .7 : .75;
    var yTds = o.tds <= 2000 ? .75 : o.tds <= 3000 ? .7 : o.tds <= 5000 ? .6 : .5;
    var Y = o.recovery ? o.recovery / 100 : Math.min(ySize, yTds);
    if (!(Y >= .2 && Y <= .85)) return { error: 'Recovery should be between 20 and 85 %.' };
    var big = cap >= 1500, area = big ? 37.2 : 8.1, target = FLUX[o.source] * 1.699;
    var n = Math.max(1, Math.ceil(cap / (area * target) - 0.05)), J = cap / (n * area);
    var feed = cap / Y, rej = feed - cap;
    var tcf = Math.exp((o.temp > 25 ? 2640 : 3020) * (1 / 298 - 1 / (273 + o.temp)));
    var cf = Math.log(1 / (1 - Y)) / Y, pf = Math.min(1.2, Math.exp(0.7 * (1 - Math.pow(1 - Y, 1 / n))));
    var osm = 0.7 * o.tds / 1000 * cf * pf;                  /* bar */
    var ndp = J / (3.3 * tcf * 0.85), P = ndp + osm + 1;     /* 0.85 fouling factor, 1 bar hydraulic loss */
    var eff = feed < 700 ? .25 : feed < 1300 ? .35 : feed < 2500 ? .42 : .45;   /* pump x motor, checked against WTPESTORE plant data */
    var kw = feed / 1000 * P / 36 / eff, hp = motor(kw * 1.15);
    var cp = o.tds * cf * pf * 0.01 * 44.8 / J * tcf;        /* 1% design salt passage at test flux */
    var cr = (o.tds - Y * cp) / (1 - Y);
    var dose = o.tds < 500 ? 2.5 : o.tds <= 1500 ? 3.5 : o.tds <= 3000 ? 4.5 : 5.5;
    var run = o.litres / cap, feedDay = run * feed, as = feedDay * dose / 1e6;
    var mgf = vessel(0, feed, .6, 15), acf = vessel(0, feed, .6, 12), w = [];
    var prev = std ? RO_MODELS[RO_MODELS.indexOf(std) - 1] : 0, ph = prev ? o.litres / prev : 99;
    if (ph <= 22) w.push('Smaller option: ZS-RO' + prev + ' would also give your daily quantity if it runs ' + f(ph, 1) + ' hours a day.');
    if (P > 40) w.push('Pressure is above the 41 bar limit of standard brackish membranes. Lower the recovery or discuss a high-pressure design.');
    if (Y > yTds + .001) w.push('Recovery is higher than we normally advise at this TDS. Scaling risk rises; check hardness and silica first.');
    if (o.source !== 'bore') w.push('Surface, municipal and waste water need good pre-treatment (UF or MGF with SDI below 5) and chlorine removal before the membranes.');
    return {
      title: 'RO plant: ' + f(cap) + ' LPH',
      rows: [['Capacity needed (with ' + f(o.margin) + '% margin)', f(need, 0) + ' LPH'], ['Suggested plant', std ? 'ZS-RO' + std + ' (' + f(std) + ' LPH)' : f(cap) + ' LPH, custom built', 1],
        ['Actual running time for your daily use', f(run, 1) + ' hours/day'], ['Membranes', n + ' × ' + (big ? '8040' : '4040') + ' (flux ' + f(J, 1) + ' L/m²/h)'],
        ['Recovery', f(Y * 100, 0) + ' %'], ['Feed water needed', f(feed, 0) + ' LPH (' + f(feedDay / 1000, 1) + ' m³/day)'], ['Reject water', f(rej, 0) + ' LPH at about ' + f(Math.round(cr / 10) * 10) + ' ppm'],
        ['Expected product TDS', 'about ' + f(Math.max(2, Math.round(cp * .6)), 0) + '–' + f(Math.max(5, Math.round(cp * 1.5)), 0) + ' ppm'], ['Operating pressure', 'about ' + f(P, 0) + ' bar'],
        ['High pressure pump motor', f(hp) + ' HP'], ['Electricity (HP pump)', f(kw * 1000 / cap, 2) + ' kWh per m³ product'],
        ['Multigrade / carbon filter vessel', vtxt(mgf) + ' / ' + vtxt(acf)], ['Antiscalant at ' + dose + ' ppm', f(as * 1000, 0) + ' g/day, ' + f(as * 30, 1) + ' kg/month']],
      warn: w, how: ['Capacity = daily litres ÷ hours × margin, then the next standard size.', 'Membranes = capacity ÷ (membrane area × design flux). Design flux for ' + SRC[o.source] + ' water: ' + FLUX[o.source] + ' gfd. Areas: 4040 = 8.1 m², 8040 = 37.2 m².',
        'Pressure = net driving pressure + average osmotic pressure (0.7 bar per 1,000 ppm) + 1 bar losses, corrected to ' + f(o.temp) + ' °C (factor ' + f(tcf, 2) + ').', 'Pump power assumes ' + f(eff * 100, 0) + '% overall efficiency and 15% motor margin. Filters: 15 m/h for MGF, 12 m/h for carbon.', 'Product TDS uses 1% design salt passage. A new membrane usually does better, an old one worse.'],
      link: std ? ['/products/ro-plant-' + std + '-lph.html', 'See ZS-RO' + std + ' price and specifications'] : ['/ro-plant.html', 'See RO plants'],
      summary: 'RO plant: ' + f(o.litres) + ' L/day in ' + f(o.hours) + ' h, feed TDS ' + f(o.tds) + ' ppm (' + SRC[o.source] + ') = ' + f(cap) + ' LPH, ' + n + ' x ' + (big ? '8040' : '4040') + ', ' + f(hp) + ' HP',
      raw: { need: need, cap: cap, n: n, Y: Y, feed: feed, P: P, hp: hp, cp: cp, J: J, as: as, kw: kw }
    };
  }

  /* ---------------- Softener ---------------- */
  var SALT = { 100: 45, 150: 55, 200: 62 };                  /* g NaCl/L resin : g CaCO3/L resin, co-current */
  function soft(o) {
    var e = bad(o, { hard: [20, 3000, 'Raw water hardness'], out: [0, 500, 'Required hardness'], litres: [50, 5e6, 'Daily water use'], days: [0.25, 14, 'Days between regenerations'], flow: [20, 5e5, 'Peak flow'] });
    if (e) return { error: e }; if (o.out >= o.hard) return { error: 'Required hardness must be lower than raw water hardness.' };
    var cap = SALT[o.salt] * 0.9;
    var byp = o.out > 5 ? (o.out - 2) / (o.hard - 2) : 0, treat = o.litres * (1 - byp), q = o.flow * (1 - byp);
    var load = o.hard * treat * o.days / 1000, rLoad = load / cap, rFlow = q / 40, R = Math.max(5, rLoad, rFlow); R = R < 25 ? Math.ceil(R) : up(R, 5);
    var v = vessel(R, q, .6, 40), obr = R * cap * 1000 / o.hard, days = obr / treat, salt = R * o.salt / 1000, reg = 30 / days, w = [];
    if (rFlow > rLoad) w.push('Peak flow decides the resin quantity here, not the hardness load, so the softener will run longer than ' + f(o.days) + ' day(s) between regenerations.');
    if (days > 7) w.push('Regenerate at least once a week even if capacity is left, to avoid bacterial growth and channelling.');
    if (o.hard > 1000) w.push('Above about 1,000 ppm hardness some leakage is normal. Consider two softeners in series or RO.');
    return {
      title: 'Softener: ' + f(R) + ' litres of resin',
      rows: [['Resin required', f(R) + ' litres', 1], ['FRP vessel', vtxt(v) + (v ? ' (' + f(v.fill * 100, 0) + '% filled, ' + f(v.vel, 0) + ' m/h)' : ''), 1], ['Soft water between regenerations', f(Math.round(obr / 10) * 10) + ' litres'],
        ['Regeneration needed every', f(days, 1) + ' days'], ['Salt per regeneration', f(salt, 1) + ' kg'], ['Salt per month', f(salt * reg, 0) + ' kg'], ['Brine volume per regeneration', f(salt / 0.318, 0) + ' litres of saturated brine'],
        ['Water used per regeneration', 'about ' + f(R * 9, 0) + ' litres']].concat(byp ? [['Raw water to blend back', f(byp * 100, 0) + ' % (to reach ' + f(o.out) + ' ppm)']] : []),
      warn: w, how: ['Hardness load per cycle = hardness × litres × days = ' + f(load / 1000, 2) + ' kg as CaCO₃.', 'Resin capacity at ' + o.salt + ' g salt per litre: ' + SALT[o.salt] + ' g CaCO₃ per litre, less 10% design margin.', 'Resin is also checked for flow: not more than 40 bed volumes per hour.', 'Vessel: resin fills at most 60% so there is room for backwash, and velocity stays below 40 m/h.', 'Brine: saturated brine holds about 318 g salt per litre. Regeneration water taken as 9 bed volumes.'],
      link: ['/zero-scale-water-softener.html', 'See water softener models and prices'],
      summary: 'Softener: hardness ' + f(o.hard) + ' to ' + f(o.out) + ' ppm, ' + f(o.litres) + ' L/day, peak ' + f(o.flow) + ' LPH = ' + f(R) + ' L resin, vessel ' + vtxt(v) + ', salt ' + f(salt, 1) + ' kg per regeneration',
      raw: { R: R, days: days, salt: salt, obr: obr, v: v, month: salt * reg, load: load }
    };
  }

  /* ---------------- DM ---------------- */
  function dm(o) {
    var e = bad(o, { tds: [5, 2000, 'Feed TDS'], litres: [20, 1e6, 'Daily DM water'], hours: [1, 24, 'Running hours'], days: [0.25, 7, 'Days between regenerations'], sio2: [0, 150, 'Silica'] });
    if (e) return { error: e };
    var cat = o.tds * 0.85, alk = o.alk == null ? cat * 0.4 : o.alk; if (alk > cat) return { error: 'Alkalinity cannot be higher than the total salts (' + f(cat, 0) + ' ppm as CaCO₃ at this TDS).' };
    var co2 = o.degas ? 5 * 1.14 : alk + 5 * 1.14, an = (cat - alk) + co2 + o.sio2 * 0.83;
    var cS = 50 * 0.9, cA = (o.type === 2 ? 32 : 25) * 0.9, q = o.litres / o.hours, V = o.litres * o.days;
    var A = Math.max(5, an * V / 1000 / cA, q / 30); A = A < 25 ? Math.ceil(A) : up(A, 5);
    var gross = V + 8 * A, C = Math.max(5, cat * gross / 1000 / cS, q / 30); C = C < 25 ? Math.ceil(C) : up(C, 5);
    var vc = vessel(C, q, .6, 30), va = vessel(A, q, .5, 30), hcl = C * 0.1, naoh = A * 0.09, w = [];
    if (o.tds > 500) w.push('Above about 500 ppm TDS, RO followed by a mixed bed usually costs much less to run than DM alone.');
    if (o.alk == null) w.push('Alkalinity was not entered, so 40% of the salts were assumed to be alkalinity. Enter your test value for a better anion size.');
    return {
      title: 'DM plant: ' + f(C) + ' L cation + ' + f(A) + ' L anion',
      rows: [['Flow rate', f(q, 0) + ' LPH'], ['Cation resin (SAC)', f(C) + ' litres', 1], ['Anion resin (SBA Type ' + (o.type === 2 ? 'II' : 'I') + ')', f(A) + ' litres', 1], ['Cation / anion vessel', vtxt(vc) + ' / ' + vtxt(va)],
        ['Hydrochloric acid per regeneration', f(hcl / 0.32, 1) + ' kg of 32% acid'], ['Caustic soda per regeneration', f(naoh / 0.98, 1) + ' kg flakes'], ['Water made per cycle', f(V) + ' L net, ' + f(gross, 0) + ' L gross'], ['Expected quality (two bed)', 'usually below 30 µS/cm'], ['For below 1 µS/cm', 'add a mixed bed, about ' + f(Math.max(10, up(q / 30, 5))) + ' L resin in total']],
      warn: w, how: ['Cation load = TDS × 0.85 = ' + f(cat, 0) + ' ppm as CaCO₃. Anion load = strong acids + CO₂' + (o.degas ? ' (after degasser)' : ' (alkalinity, no degasser)') + ' + silica = ' + f(an, 0) + ' ppm.', 'Capacity used: cation 50 g/L at 100 g HCl; anion ' + (o.type === 2 ? 32 : 25) + ' g/L at 90 g NaOH, each less 10%.', 'The anion bed is rinsed with decationised water (8 bed volumes), so the cation bed is sized for the gross volume.', 'Flow limited to 30 bed volumes per hour. Fill: cation 60%, anion 50% to allow for swelling and backwash.'],
      link: ['/dm-plant.html', 'See DM plants and prices'],
      summary: 'DM plant: TDS ' + f(o.tds) + ' ppm, ' + f(o.litres) + ' L/day = ' + f(C) + ' L cation + ' + f(A) + ' L anion resin, vessels ' + vtxt(vc) + ' / ' + vtxt(va),
      raw: { C: C, A: A, cat: cat, an: an, gross: gross, hcl: hcl, naoh: naoh }
    };
  }

  /* ---------------- Biological section shared by ETP and STP ---------------- */
  function bio(Q, bod, out, tech, psa, depth, N) {
    var load = Q * bod / 1000, rem = Q * (bod - out) / 1000, V, media = 0, t = {};
    if (tech === 'mbbr') { media = load * 1000 / 5 / psa; V = Math.max(media / 0.4, Q * 8 / 24); t = { o2: 1.5, y: .7, sote: .03, ff: .65, sor: 16 }; }
    else { V = Math.max(load / (0.1 * 3.5), Q * 18 / 24); t = { o2: 2.0, y: .4, sote: .055, ff: .5, sor: 12 }; }
    var o2 = rem * t.o2 + (N ? 4.57 * Q * N / 1000 : 0), eff = t.sote * (depth - .3) * t.ff;
    var aProc = o2 / (0.277 * eff) / 24 * 1.3, aMix = tech === 'mbbr' ? V / depth * 8 : V * 1.0;
    return { load: load, rem: rem, V: V, media: media, o2: o2, eff: eff, aProc: aProc, aMix: aMix, air: Math.max(aProc, aMix), sludge: rem * t.y, sor: t.sor, t: t };
  }
  function blower(m3h, depth) { var pr = 1 + (depth * 0.0981 + 0.1) / 1.013; return m3h / 3600 * 101.3 * 3.5 * (Math.pow(pr, .283) - 1) / 0.5; }
  function works(o, Q, b, eqH, kind) {
    var qh = Q / 20, eq = Q * eqH / 24, eqAir = eq * 0.9, air = b.air + eqAir, kw = blower(air, o.depth), cl = qh * 24 / b.sor, media = [];
    var psf = vessel(0, qh * 1000, .6, 12), acf = vessel(0, qh * 1000, .6, 10);
    if (b.media) media = [['MBBR media', f(b.media, 1) + ' m³ (' + f(o.psa) + ' m²/m³, ' + f(b.media / b.V * 100, 0) + '% fill)']];
    return { eq: eq, air: air, kw: kw, cl: cl, qh: qh, rows: [
      ['BOD load', f(b.load, 1) + ' kg/day'], ['Equalisation tank (' + f(eqH) + ' hours)', f(eq, 1) + ' m³'], [o.tech === 'mbbr' ? 'MBBR aeration tank' : 'Aeration tank (extended aeration)', f(b.V, 1) + ' m³ (' + f(b.V / Q * 24, 1) + ' hours)', 1]].concat(media, [
      ['Clarifier area / volume', f(cl, 1) + ' m² / ' + f(cl * 2.5, 1) + ' m³ at 2.5 m depth'], ['Oxygen required', f(b.o2, 1) + ' kg/day'], ['Total air (aeration + equalisation)', f(air, 0) + ' m³/h (' + f(air / 1.699, 0) + ' CFM)', 1],
      ['Blower', f(o.depth * 0.0981 + 0.1, 2) + ' bar, about ' + f(motor(kw * 1.15)) + ' HP, plus one standby'], [o.tech === 'mbbr' ? 'Coarse bubble diffusers' : '300 mm fine bubble disc diffusers', Math.max(1, Math.ceil(b.air / (o.tech === 'mbbr' ? 8 : 4))) + ' nos in the aeration tank'],
      ['Biological sludge', f(b.sludge, 1) + ' kg dry solids/day, about ' + f(b.sludge / 0.2, 0) + ' kg wet cake'], ['Sand / carbon filter vessel', vtxt(psf) + ' / ' + vtxt(acf)]]) };
  }
  function bioHow(o, b) {
    return [o.tech === 'mbbr' ? 'MBBR: surface loading 5 g BOD per m² of media per day, media filling up to 40% of the tank, not less than 8 hours retention.' : 'Extended aeration: F/M 0.1 per day at MLSS 3,500 mg/L, not less than 18 hours retention.',
      'Air = oxygen ÷ (0.277 kg O₂ per m³ × ' + f(b.eff * 100, 1) + '% field transfer at ' + f(o.depth) + ' m depth), with 1.3 peak factor. It is never less than the air needed for mixing' + (b.aMix > b.aProc ? ', which decides the size here.' : '.'),
      'Clarifier: ' + b.sor + ' m³/m²/day. Plant pumped over 20 hours a day.', 'Sludge cake taken at 20% solids. Chemical sludge from primary treatment is extra.'];
  }
  /* ---------------- ETP ---------------- */
  var ETP = [5, 10, 20, 30, 40], ETPL = { 5: 'etp-plant-05kld', 10: 'etp-plant-10-kld', 20: 'etp-plant-20-kld', 30: 'etp-plant-30-kld', 40: 'etp-plant-40-kld' };
  function etp(o) {
    var e = bad(o, { kld: [0.5, 5000, 'Effluent flow'], bod: [40, 5000, 'Inlet BOD'], out: [5, 100, 'Outlet BOD'], depth: [1.5, 6, 'Water depth'], psa: [200, 1200, 'Media surface area'] });
    if (e) return { error: e }; if (o.out >= o.bod) return { error: 'Outlet BOD must be lower than inlet BOD.' };
    if (o.cod && o.cod < o.bod) return { error: 'COD cannot be lower than BOD. Please check the two values.' };
    var b = bio(o.kld, o.bod, o.out, o.tech, o.psa, o.depth, 0), W = works(o, o.kld, b, 12, 'ETP'), m = pick(ETP, o.kld), w = [], ok = m && o.bod <= (m <= 10 ? 300 : 350);
    if (o.cod / o.bod > 3) w.push('COD is ' + f(o.cod / o.bod, 1) + ' times BOD. Biological treatment alone will not bring COD down enough; chemical treatment and a lab trial are needed.');
    if (o.bod > 1000) w.push('High BOD. A two-stage design or anaerobic pre-treatment is normally cheaper to run.');
    if (m && !ok) w.push('Our standard ' + m + ' KLD plant is rated for BOD up to ' + (m <= 10 ? 300 : 350) + ' mg/L, so this needs a larger biological section.');
    w.push('Oil and grease removal, pH correction and chemical dosing depend on the effluent and are not included in these sizes.');
    return { title: 'ETP: ' + f(o.kld) + ' KLD biological section', rows: [['Suggested plant', ok ? m + ' KLD (ZS-ETP-' + (m < 10 ? '0' : '') + m + 'KLD)' : f(o.kld) + ' KLD, custom design', 1]].concat(W.rows), warn: w, how: bioHow(o, b),
      link: ok ? ['/products/' + ETPL[m] + '.html', 'See ' + m + ' KLD ETP price and specifications'] : ['/etp-plant.html', 'See ETP plants'],
      summary: 'ETP: ' + f(o.kld) + ' KLD, BOD ' + f(o.bod) + ' to ' + f(o.out) + ' mg/L' + (o.cod ? ', COD ' + f(o.cod) : '') + ', ' + (o.tech === 'mbbr' ? 'MBBR' : 'extended aeration') + ' = aeration ' + f(b.V, 1) + ' m3, equalisation ' + f(W.eq, 1) + ' m3, air ' + f(W.air, 0) + ' m3/h', raw: { b: b, W: W } };
  }
  /* ---------------- STP ---------------- */
  var USE = { flat: ['residents', 135], hotel: ['guests', 180], hosp: ['beds (up to 100)', 340], hospb: ['beds (above 100)', 450], office: ['staff', 45], school: ['day students', 45], hostel: ['residents', 135], rest: ['seats', 70] };
  var STP = [10, 20, 30, 40, 50];
  function stp(o) {
    var Q = o.kld, u = USE[o.use], calc = '';
    if (!(Q > 0)) { if (!(o.people >= 1 && o.people <= 1e6)) return { error: 'Enter the number of people, or the sewage flow in KLD.' }; Q = o.people * u[1] * 0.8 / 1000; calc = f(o.people) + ' ' + u[0] + ' × ' + u[1] + ' L/day water × 80% = ' + f(Q, 1) + ' KLD sewage'; }
    var e = bad({ q: Q, bod: o.bod, out: o.out, depth: o.depth, psa: o.psa }, { q: [0.5, 5000, 'Sewage flow (KLD)'], bod: [80, 600, 'Inlet BOD'], out: [5, 50, 'Outlet BOD'], depth: [1.5, 6, 'Water depth'], psa: [200, 1200, 'Media surface area'] });
    if (e) return { error: e };
    var des = Q * (1 + o.margin / 100), m = pick(STP, des), D = m || up(des, des > 100 ? 10 : 5), b = bio(D, o.bod, o.out, o.tech, o.psa, o.depth, o.nit ? 35 : 0), W = works(o, D, b, 8, 'STP'), w = [];
    if (D < 5 || Q < 5) w.push('For very small flows a packaged plant is usually better than civil tanks.');
    w.push('Treated water limits differ by state and project. Confirm the BOD, TSS, nitrogen and coliform limits with your State Pollution Control Board before finalising.');
    return { title: 'STP: ' + f(D) + ' KLD', rows: [['Sewage flow', f(Q, 1) + ' KLD'], ['Suggested plant', m ? m + ' KLD (ZS-STP-' + m + 'KLD)' : f(D) + ' KLD, custom design', 1]].concat(W.rows, [['Chlorine (sodium hypochlorite 10%)', 'about ' + f(D * 5 / 100, 1) + ' litres/day at 5 ppm'], ['Treated water available for reuse', 'about ' + f(Q * 0.9, 1) + ' KLD']]),
      warn: w, how: (calc ? [calc + ', plus ' + f(o.margin) + '% margin. Tanks are sized for the full ' + f(D) + ' KLD plant.'] : ['Your flow plus ' + f(o.margin) + '% margin. Tanks are sized for the full ' + f(D) + ' KLD plant.']).concat(o.nit ? ['Nitrification oxygen: 4.57 kg per kg of ammonia nitrogen, taken at 35 mg/L.'] : [], bioHow(o, b)),
      link: m ? ['/products/stp-plant-' + m + '-kld.html', 'See ' + m + ' KLD STP price and specifications'] : ['/stp-plant.html', 'See STP plants'],
      summary: 'STP: ' + (calc || f(Q, 1) + ' KLD') + ', ' + (o.tech === 'mbbr' ? 'MBBR' : 'extended aeration') + ' = ' + f(D) + ' KLD plant, aeration ' + f(b.V, 1) + ' m3, air ' + f(W.air, 0) + ' m3/h', raw: { Q: Q, D: D, b: b, W: W } };
  }
  /* ---------------- UF ---------------- */
  var UFM = [10, 20, 30, 40, 50];
  function uf(o) {
    var e = bad(o, { lph: [50, 1e6, 'Required flow'], hours: [1, 24, 'Running hours'], area: [1, 120, 'Membrane area per module'], temp: [5, 45, 'Water temperature'] }); if (e) return { error: e };
    var J25 = { bore: 60, surface: 50, waste: 40 }[o.source], J = J25 * Math.min(1.2, Math.pow(1.024, o.temp - 25));
    var bw = 2.2 / 30, avail = 30 / 31.5, net = (1 - bw) * avail, inst = o.lph / net, n = Math.max(1, Math.ceil(inst / (J * o.area) - 0.03)), act = inst / (n * o.area), kld = o.lph * o.hours / 1000, m = pick(UFM, o.lph * 20 / 1000);
    return { title: 'UF plant: ' + n + ' module' + (n > 1 ? 's' : ''), rows: [['Net UF water', f(o.lph) + ' LPH, ' + f(kld, 1) + ' m³/day'], ['Membrane modules', n + ' × ' + f(o.area) + ' m²', 1], ['Actual flux', f(act, 0) + ' L/m²/h (design limit ' + f(J, 0) + ')'], ['Feed pump', f(inst * 1.1, 0) + ' LPH at 2–2.5 bar'],
      ['Backwash pump', f(act * 2.2 * n * o.area, 0) + ' LPH, about 1 minute every 30 minutes'], ['Backwash water', f(kld / (1 - bw) - kld, 1) + ' m³/day'], ['Recovery', f((1 - bw) * 100, 0) + ' %'], ['Nearest standard plant (20 hours/day)', m ? m + ' KLD (ZS-UF-' + m + 'KLD)' : 'custom design', 1]],
      warn: ['Use the membrane area printed in the data sheet of your module. It differs from maker to maker, even for the same size.'].concat(o.source === 'waste' ? ['Treated waste water fouls membranes quickly. Plan daily chemical backwash and a pilot trial.'] : []),
      how: ['Modules = gross flow ÷ (flux × area). Design flux at 25 °C for ' + SRC[o.source] + ' water: ' + J25 + ' L/m²/h, corrected for temperature.', 'Gross flow is higher than net because about 7% of the water is used for backwash and the plant stops for about 1.5 minutes in each cycle.', 'Backwash at 2.2 times the filtration flux.'],
      link: m ? ['/products/uf-plant-' + m + '-kld.html', 'See ' + m + ' KLD UF plant price and specifications'] : ['/uf-plant.html', 'See UF plants'],
      summary: 'UF plant: ' + f(o.lph) + ' LPH net, ' + SRC[o.source] + ' water = ' + n + ' modules of ' + f(o.area) + ' m2', raw: { n: n, inst: inst, act: act } };
  }
  /* ---------------- Dosing ---------------- */
  function dose(o) {
    var e = bad(o, { lph: [10, 1e7, 'Water flow'], ppm: [0.05, 2000, 'Dose'], pct: [0.1, 100, 'Solution strength'], pump: [0.1, 2000, 'Pump capacity'], tank: [1, 20000, 'Tank size'], hours: [0.5, 24, 'Running hours'] }); if (e) return { error: e };
    var g = o.lph * o.ppm / 1000, ml = g / (o.pct / 100), st = ml / (o.pump * 1000) * 100, d = o.tank * 1000 / (ml * o.hours), w = [];
    var ideal = g / (o.pump * 1000 * .4) * 100;
    if (st > 100) w.push('The pump is too small. Use a pump of at least ' + f(ml / 1000 / .7, 1) + ' LPH or a stronger solution.');
    else if (st < 10) w.push('Below 10% setting, dosing is not accurate. Use a smaller pump or a weaker solution (about ' + f(Math.max(.05, ideal), 2) + '% gives a 40% setting).');
    if (d > 20) w.push('The tank lasts more than 20 days. Prepare a smaller batch, because diluted chemicals lose strength.');
    return { title: 'Pump setting: ' + f(Math.min(st, 999), 1) + ' %', rows: [['Neat chemical', f(g, 1) + ' g/hour'], ['Chemical per day / month', f(g * o.hours, 0) + ' g / ' + f(g * o.hours * 30 / 1000, 1) + ' kg'], ['Solution to dose', f(ml, 0) + ' ml/hour', 1], ['Pump setting', st > 100 ? 'pump too small' : f(st, 1) + ' % of ' + f(o.pump) + ' LPH', 1], ['Chemical for one tank', f(o.tank * o.pct / 100, 2) + ' kg in ' + f(o.tank) + ' litres'], ['Tank lasts', f(d, 1) + ' days']],
      warn: w, how: ['Neat chemical (g/h) = flow (LPH) × dose (ppm) ÷ 1,000.', 'Solution (ml/h) = g/h ÷ strength. Dilute solution density is taken as 1.', 'For RO antiscalant, use the feed flow and not the product flow.'], link: ['/edose-dosing-metering-pumps.html', 'See dosing pumps and prices'],
      summary: 'Dosing: ' + f(o.lph) + ' LPH at ' + f(o.ppm) + ' ppm, ' + f(o.pct) + '% solution = ' + f(ml, 0) + ' ml/hour', raw: { g: g, ml: ml, st: st, d: d } };
  }
  var api = { ro: ro, soft: soft, dm: dm, etp: etp, stp: stp, uf: uf, dose: dose, USE: USE, VES: VES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WTPCALC = api;
})(this);
