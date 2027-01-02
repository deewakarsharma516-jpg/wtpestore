/* WTPESTORE — SEO page builder
   Sheet se products padh kar Google-friendly HTML banata hai.
   GitHub Action roz chalata hai — Sheet badli to pages khud update.

   NAYA (SEO — individual product pages):
   - Har achhi-quality product ka apna static page /products/<slug>.html banta hai
   - Har page: unique title/meta/H1, breadcrumb, Product schema, spec table,
     category ka "about" blurb, related products, WhatsApp CTA
   - Photo seedha Sheet ke Image column (ImgBB URL) se — kuch alag se upload nahi hota
   - Adhoore/junk rows (na spec, na model, na price, na make) ke liye page NAHI banta,
     taaki Google ise "thin content" na maane
   - sitemap.xml me sirf in static pages ka URL jata hai (?p= wale URL se duplicate na ho)
   - products.html ke "View" links bhi in static pages par point karte hain
*/
const fs = require('fs');
const path = require('path');
const https = require('https');

const SHEET = process.env.SHEET_CSV ||
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vSSwvqzlRLqyMtcXio41rcwR4jZK0aHASM0uApcARGUC-qvIn9Zvk6ywVUfSUVbO3OsjGbvzFgrikg-/pub?gid=170402937&single=true&output=csv';
const SITE = 'https://www.wtpestore.co.in';
/* Bing/Google: meta description 25-160 akshar */
const clampDesc = d => { d = String(d || '').replace(/\s+/g, ' ').trim(); if (d.length <= 158) return d; let s = d.slice(0, 155); const i = s.lastIndexOf('. '); s = i > 90 ? s.slice(0, i + 1) : s.slice(0, s.lastIndexOf(' ')).replace(/[ ,—·]+$/, ''); return s; };
const INDEXNOW_KEY = '8f5a3c07370eb06f0e0c740875f9589d';   /* Bing IndexNow key - same naam ki .txt file site par hai */
const PRODUCTS_DIR = 'products';

/* Chemical pages — sitemap me hamesha rahenge */
const CHEM_PAGES = [
   '/ro-chemicals.html',
  '/boiler-chemicals.html',
  '/cooling-tower-chemicals.html',
  '/zeroscale-chemicals.html',
  '/ro-antiscalant.html',
  '/ro-membrane-cleaner-acidic.html',
  '/ro-membrane-cleaner-alkaline.html',
  '/ro-biocide.html',
  '/smbs-dechlorination-chemical.html',
  '/ro-ph-booster.html',
  '/boiler-oxygen-scavenger.html',
  '/boiler-antiscalant.html',
  '/boiler-alkalinity-ph-builder.html',
  '/condensate-corrosion-inhibitor.html',
  '/cooling-tower-scale-corrosion-inhibitor.html',
  '/cooling-tower-oxidizing-biocide.html',
  '/cooling-tower-non-oxidizing-biocide.html',
  '/cooling-tower-algaecide.html'
];
/* Blog posts — sitemap me hamesha rahenge.
   NAYA BLOG BANAO to bas yahan ek line jod dena. */
const BLOG_PAGES = [
  '/blog.html',
  '/blog/absolute-vs-nominal-micron.html',
  '/blog/antiscalant-dosing-calculation.html',
  '/blog/astero-11nxt-vs-13nxt-vs-33nxt.html',
  '/blog/bag-filter-kab-behtar-hai.html',
  '/blog/boiler-oxygen-scavenger-kyun.html',
  '/blog/boiler-scale-kaise-rokein.html',
  '/blog/brine-director-brine-switch.html',
  '/blog/cartridge-filter-kitne-micron-lagayein.html',
  '/blog/cartridge-housing-size-guide.html',
  '/blog/cartridge-kitne-din-mein-badlein.html',
  '/blog/chlorine-meter-kab-lagayein.html',
  '/blog/cip-acidic-vs-alkaline.html',
  '/blog/condensate-line-corrosion.html',
  '/blog/conductivity-controller-se-ro-reject-control.html',
  '/blog/cooling-tower-algae-control.html',
  '/blog/cooling-tower-biocide-oxidising-non-oxidising.html',
  '/blog/disc-vs-screen-filter-kaunsa-lein.html',
  '/blog/distribution-system-hub-lateral.html',
  '/blog/dm-plant-vs-ro-plant.html',
  '/blog/do-meter-etp-mein-kaise-use-karein.html',
  '/blog/dosing-accessories-nozzle-foot-valve.html',
  '/blog/dosing-pump-kaise-select-karein.html',
  '/blog/dosing-pump-prime-nahi-ho-raha.html',
  '/blog/dosing-tank-size-kaise-nikalein.html',
  '/blog/dry-run-protection-kya-hai.html',
  '/blog/edose-neo-vs-pro-vs-max.html',
  '/blog/electromagnetic-flow-meter-kab-lein.html',
  '/blog/etp-discharge-norms-monitoring.html',
  '/blog/etp-ke-liye-special-sensor-kyun.html',
  '/blog/etp-plant-stages-explained.html',
  '/blog/etp-stp-automation-panel-kaise-chunein.html',
  '/blog/evolve-mpv-series.html',
  '/blog/flow-meter-4-20ma-rs485-output-guide.html',
  '/blog/flow-meter-nb-size-kaise-chunein.html',
  '/blog/flow-meter-reading-galat-kyun.html',
  '/blog/frp-vessel-size-chart.html',
  '/blog/frp-vs-ms-vessel.html',
  '/blog/ft-650-insertion-vs-full-bore.html',
  '/blog/hard-water-nuksan.html',
  '/blog/housing-se-leakage-o-ring.html',
  '/blog/level-switch-dosing-pump-mein-kyun-zaroori.html',
  '/blog/manual-vs-automatic-mpv.html',
  '/blog/membrane-cip-cleaning.html',
  '/blog/membrane-life-kaise-badhayein.html',
  '/blog/motorised-vs-solenoid-dosing-pump.html',
  '/blog/mpv-backwash-troubleshooting.html',
  '/blog/mpv-code-samajhna.html',
  '/blog/mpv-kaise-chunein.html',
  '/blog/orp-kya-hai-cooling-tower-mein.html',
  '/blog/ph-controller-po-650-installation.html',
  '/blog/ph-correction-dosing-system.html',
  '/blog/ph-sensor-life-kab-badlein.html',
  '/blog/pp-spun-vs-string-wound-vs-pleated.html',
  '/blog/pressure-gauge-kahan-lagayein.html',
  '/blog/pump-baar-baar-trip-ho-raha-hai.html',
  '/blog/pvdf-vs-pp-dosing-pump.html',
  '/blog/remote-monitoring-panel-fayda-cost.html',
  '/blog/ro-antiscalant-kya-karta-hai.html',
  '/blog/ro-membrane-4040-vs-8040.html',
  '/blog/ro-membrane-housing-pressure-rating.html',
  '/blog/ro-membrane-kab-badlein.html',
  '/blog/ro-plant-capacity-kaise-nikalein.html',
  '/blog/ro-plant-control-panel-kaise-chunein.html',
  '/blog/ro-plant-mein-flow-meter-kahan-lagayein.html',
  '/blog/ro-plant-output-kam-ho-gaya.html',
  '/blog/ro-plant-pretreatment-design.html',
  '/blog/ro-recovery-reject-water.html',
  '/blog/rotameter-float-atak-jaye-to-kya-karein.html',
  '/blog/rotameter-kaise-chunein-flow-range-guide.html',
  '/blog/rotameter-vs-digital-flow-meter.html',
  '/blog/sensor-calibration-kaise-karein.html',
  '/blog/smbs-dechlorination-dose.html',
  '/blog/softener-not-working-troubleshooting.html',
  '/blog/softener-regeneration-process.html',
  '/blog/softener-salt-consumption.html',
  '/blog/softener-sizing-hardness-resin.html',
  '/blog/softener-water-slippery-feel.html',
  '/blog/ss304-housing-kab-zaroori.html',
  '/blog/star-delta-panel-kab-chahiye.html',
  '/blog/stp-plant-mbbr-sbr-difference.html',
  '/blog/tds-meter-vs-conductivity-meter.html',
  '/blog/top-mount-vs-side-mount-vessel.html',
  '/blog/turbidity-meter-ntu-kitna-hona-chahiye.html',
  '/blog/uf-plant-backwash-cycle.html',
  '/blog/uf-plant-controller-vs-ro-controller.html',
  '/blog/uf-vs-ro-membrane.html',
  '/blog/vessel-leakage-bulging.html',
  '/blog/vessel-media-freeboard-rule.html',
  '/blog/water-plant-amc-checklist.html',
  '/blog/water-plant-kharidne-se-pehle.html',
  '/blog/water-testing-kya-karayein.html',
  '/blog/water-treatment-common-mistakes.html',
  '/blog/multigrade-filter-kya-hai.html',
  '/blog/activated-carbon-filter-guide.html',
  '/blog/sdi-test-kaise-karein.html',
  '/blog/uv-purifier-size-guide.html',
  '/blog/water-atm-business-guide.html',
  '/blog/cpcb-ocems-online-monitoring-etp.html',
  '/blog/dwlr-borewell-water-level-monitoring.html',
  '/blog/iron-removal-filter-borewell.html',
  '/blog/water-plant-for-hotel-hospital.html',
  '/blog/eureka-forbes-aquaguard-softener-comparison.html',
  '/blog/gopani-cartridge-range-guide.html',
  '/blog/boiler-feed-water-treatment.html',
  '/blog/ro-plant-price-list.html',
  '/blog/stp-etp-uf-plant-cost-per-kld.html'
];

/* ---------- helpers ---------- */
function get(url, redirects) {
  /* local test: SHEET_CSV=file:/path/to.csv */
  if (/^file:/.test(url)) return Promise.resolve(fs.readFileSync(url.slice(5), 'utf8'));
  redirects = redirects || 0;
  return new Promise((res, rej) => {
    https.get(url, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && redirects < 5) {
        r.resume(); return res(get(r.headers.location, redirects + 1));
      }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      let d = ''; r.setEncoding('utf8');
      r.on('data', c => d += c); r.on('end', () => res(d));
    }).on('error', rej);
  });
}
function csvParse(t) {
  const R = []; let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else {
      if (ch === '"') q = true;
      else if (ch === ',') { r.push(c); c = ''; }
      else if (ch === '\n') { r.push(c); R.push(r); r = []; c = ''; }
      else if (ch !== '\r') c += ch;
    }
  }
  if (c !== '' || r.length) { r.push(c); R.push(r); }
  return R;
}
const clean = x => String(x || '').replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim();
const esc = s => String(s || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const slug = n => String(n || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const rupee = n => { n = Number(n || 0); return '₹' + n.toLocaleString('en-IN', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
/* GST-inclusive price — Google Merchant Center (India) ko GST sahit price chahiye, aur page par bhi wahi dikhna chahiye */
const gstOf = p => (p.gst == null ? 18 : p.gst);
const inclGst = (p, amt) => {
  const v = Math.round((amt == null ? p.p : amt) * (100 + gstOf(p))) / 100;
  /* MOP (GST sahit) se nikale price: ₹59,990.02 jaisa paise ka farak poore rupaye par */
  return Math.abs(v - Math.round(v)) < 0.05 ? Math.round(v) : v;
};

/* ---------- Sheet ki aam galtiyan apne aap sudhaaro (Sheet nahi badalti) ----------
   CAT_FIXES  : ek hi category do tarah likhi ho -> ek naam
   TYPO_FIXES : spelling galti (naam badla to purana URL apne aap naye par redirect)  */
const CAT_FIXES = { 'CARTRIDGE FILTERSSTRING WOUND': 'CARTRIDGE FILTERS STRING WOUND', 'FILTER BAG': 'FILTERS BAG' };
function fixCat(c) { const k = String(c || '').toUpperCase(); return CAT_FIXES[k] || c; }
const TYPO_FIXES = [[/\bANTISCALENT\b/gi, 'ANTISCALANT'], [/GYLCERINE/gi, 'GLYCERINE'], [/\bWHIT\b/gi, 'WHITE'],
  [/\bSOFTNER\b/gi, 'SOFTENER'], [/\bFLITER\b/gi, 'FILTER'], [/\bPLANNT\b/gi, 'PLANT'], [/\bSENSSIT\b/gi, 'SENSIT']];
/* "25NB", "5 micron x 10''" jaise naam Google ko kuch nahi batate -> aage category jodo */
const GENERIC_OK = new Set(['micron', 'microns', 'inch', 'with', 'type', 'dia', 'top', 'bottom', 'vessel', 'model', 'size', 'fitting', 'between', 'clamp', 'flanged']);
function isGenericName(n) { return !(String(n).toLowerCase().match(/[a-z]{4,}/g) || []).some(w => !GENERIC_OK.has(w)); }


/* ---------- catalogue PDF apne aap: Sheet mein PDF khaali ho to brand/category se ----------
   Sirf wahi PDF jo /catalogues/ folder mein sach mein hai. */
const PDF_BASE = 'https://www.wtpestore.co.in/catalogues/';
const AUTO_PDF = [
  [/^(?=.*(zero ?scale|zs-(ro|bo|ct)))(?=.*(chemical|antiscal|biocide|scaveng|inhibitor|algaecide|booster|builder|smbs|cleaner))/i, 'zero-scale-chemical-cataloge.pdf'],
  [/eureka|aquaguard/i, 'eureka-forbes.pdf'],
  [/alfa|u\.?v\.? (purif|system)/i, 'alfa-uv-catalog.pdf'],
  [/air blower|roots blower|twin lobe/i, 'air-blower-catalog.pdf'],
  [/tube deck|settler media/i, 'tube-deck-settler-media-catalog.pdf'],
  [/tiens/i, 'Tiens-Fruit-Vegetable-Purifier-TQ-D41.pdf'],
  [/^(?=.*(zero ?scale|^water softener))(?=.*soften)/i, 'zero-scale-water-softener.pdf'],
  [/multigrade|sand filter|carbon filter|zs\d{3,4}/i, 'zero-scale-water-filter.pdf'],
  [/\b(industrial )?ro plant\b|reverse osmosis plant/i, 'zero-scale-ro-plant.pdf'],
  [/\bdm (water )?plant\b|demineral/i, 'zero-scale-dm-plant.pdf'],
  [/\buf plant\b|ultrafiltration plant/i, 'zero-scale-uf-plant.pdf'],
  [/\betp plant\b|effluent treatment plant/i, 'zero-scale-etp-plant.pdf'],
  [/\bstp plant\b|sewage treatment plant/i, 'zero-scale-stp-plant.pdf'],
];
function autoPdf(o) {
  const t = (o.c + ' | ' + o.n + ' | ' + (o.make || '')).toLowerCase();
  if (/astero|accessor|end cap|conector|connector/i.test(t)) return '';
  if (/controller|panel|valve|membrane|cartridge|housing|pump|meter|sensor|vessel|media(?! filter)/i.test(o.n) && !/chemical|softener|plant|blower|tube deck|uv|eureka|tiens/i.test(o.n + ' ' + o.c)) return '';
  for (const [re, f] of AUTO_PDF) if (re.test(t)) { try { if (fs.existsSync(path.join('catalogues', f))) return PDF_BASE + f; } catch (e) {} }
  return '';
}

/* ---------- read sheet ---------- */
async function load() {
  const rows = csvParse(await get(SHEET)).filter(r => r.length >= 2 && r.join('').trim());
  if (rows.length < 2) throw new Error('Sheet khaali');
  const h = rows[0].map(x => clean(x).toLowerCase());
  const ix = (...names) => { for (const n of names) { const i = h.indexOf(n); if (i > -1) return i; } return -1; };
  const ci = ix('category'), ni = ix('product', 'name'), pi = ix('price'),
    mi = ix('make', 'brand'), mo = ix('model'), sp = ix('specification', 'spec'),
    ii = ix('image', 'photo'), mrp = ix('mrp', 'list price', 'old price'),
    dsc = ix('discount', 'disc', 'off'), pdfi = ix('catalogue', 'catalog', 'pdf'),
    shi = ix('courier charge', 'courier', 'shipping', 'shipping charge'),
    fri = ix('freight', 'freight charge', 'freight (approx)', 'freight approx'),
    gsi = ix('gst rate', 'gst', 'gst %', 'gst%'), dti = ix('dispatch time', 'dispatch', 'dispatch days');
  const numOr = (v) => { const t = String(v == null ? '' : v).trim(); if (!t) return null; const x = parseFloat(t.replace(/[^0-9.]/g, '')); return isFinite(x) ? x : null; };
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i], n = clean(r[ni]);
    if (n.length < 2) continue;
    const o = {
      c: fixCat(clean(r[ci])) || 'General', n,
      p: parseFloat(String(r[pi] || '').replace(/[^0-9.]/g, '')) || 0,
      make: mi > -1 ? clean(r[mi]) : '', model: mo > -1 ? clean(r[mo]) : '',
      spec: sp > -1 ? String(r[sp] || '').replace(/\r/g, '').split('\n').map(clean).filter(Boolean).join('\n') : '', img: ii > -1 ? clean(r[ii]) : '', mrp: 0,
      pdf: pdfi > -1 ? clean(r[pdfi]) : '',
      k: n,  /* Sheet ka asli naam — cart/server isi se product pehchante hain */
      ship: shi > -1 ? numOr(r[shi]) : null,
      freight: fri > -1 ? numOr(r[fri]) : null,   // sirf Google feed ke liye: courier khaali ho to yeh freight
      gst: gsi > -1 ? numOr(r[gsi]) : null,
      disp: dti > -1 ? numOr(r[dti]) : null
    };
    if (mrp > -1) { const m = parseFloat(String(r[mrp] || '').replace(/[^0-9.]/g, '')) || 0; if (m > o.p) o.mrp = m; }
    if (!o.mrp && dsc > -1) {
      const d = parseFloat(String(r[dsc] || '').replace(/[^0-9.]/g, '')) || 0;
      if (d > 0 && d < 95 && o.p > 0) { o.mrp = o.p; o.p = Math.round(o.p * (100 - d) / 100); }
    }
    if (!o.pdf) o.pdf = autoPdf(o);
    /* Gopani: Sheet ka photo link toota hua hai -> Gopani ki official site ki photo */
    if (/gopani/i.test(o.n) && (!o.img || /ibb\.co|wp-content/i.test(o.img))) {
      o.img = /ro protect/i.test(o.n) ? 'https://www.gopani.com/img/lineup/meltblown.webp'
        : /ultra/i.test(o.n) ? 'https://www.gopani.com/img/products/string-wound-clarywound-ultra-10inch-parallel-1600.jpg'
        : 'https://www.gopani.com/img/lineup/string-wound.webp';
    }
    /* dispatch khaali ho to category ke hisaab se (Sheet mein bhara ho to wahi chalega) */
    if (o.disp == null) {
      const t = (o.c + ' ' + o.n).toUpperCase();
      if (/\b(RO|DM|UF|ETP|STP)\s*PLAN+T\b|TREATMENT PLANT/.test(t)) o.disp = 30;
      else if (/ASTER|EMBARK|EDOSE|E-DOSE/.test(t)) o.disp = 7;
    }
    o.slug = slug(o.n);
    out.push(o);
  }
  return out;
}

/* ---------- display helpers (SEO polish) ----------
   - Category strings aate hain Sheet se aksar ALL CAPS mein ("ASTERO CONTROLLERS").
     Display ke liye Title Case karte hain, lekin known short-forms (RO, UV, FRP, DM...)
     capital hi rehne dete hain, taaki "R.O." "R.o." na ban jaye.
   - <title> tag Google SERP mein ~60 characters ke baad kat jaata hai — isliye sirf
     <title> ko chhota karte hain; H1, meta description aur breadcrumb poora naam rakhte hain.
*/
const CAT_KEEP_CAPS = new Set(['RO', 'R.O.', 'UV', 'U.V.', 'FRP', 'DM', 'ETP', 'STP', 'UF', 'MPV', 'SDI', 'PVDF', 'PTFE', 'ATM', 'PP', 'GST', 'NB', 'SS', 'SS304', 'LPH', 'KLD']);
function titleCaseCat(raw) {
  return String(raw || '').trim().split(/\s+/).map(tok => {
    if (CAT_KEEP_CAPS.has(tok.toUpperCase())) return tok.toUpperCase();
    if (/\d/.test(tok)) return tok;              // model/size codes: chhedte nahi
    if (tok === '&' || tok === '/') return tok;
    return tok.charAt(0).toUpperCase() + tok.slice(1).toLowerCase();
  }).join(' ');
}
function shortTitle(name, maxLen) {
  const n = String(name || '').trim();
  if (n.length <= maxLen) return n;
  const cut = n.slice(0, maxLen);
  const sp = cut.lastIndexOf(' ');
  let t = (sp > 20 ? cut.slice(0, sp) : cut).trim();
  /* adhoora bracket ya beech ka shabd na chhode (jaise "(Flow Range ... I/O") */
  const ob = t.lastIndexOf('('), cb = t.lastIndexOf(')');
  if (ob > cb) {
    const inner = t.slice(ob + 1).replace(/,.*$/, '').trim();
    t = (ob > 15 && inner.length < 6 ? t.slice(0, ob).trim() : t.slice(0, ob).trim() + (inner ? ', ' + inner : '')).trim();
  }
  t = t.replace(/,\s*\S{1,2}$/, '').replace(/[\s,;:\-–\/&]+$/, '').replace(/\b(with|and|for|of|to|I\/O|in|at)$/i, '').replace(/[\s,;:\-–\/&]+$/, '').trim();
  return t || n.slice(0, maxLen);
}


/* Product <title>: chhota, lekin har product ka ALAG (duplicate title Google ko pasand nahi) */
const _TITLE_SEEN = {};
/* Google result ki 2 line: naam + model + price (incl. GST) + 1-2 khaas specs + bharosa. Max ~158 akshar. */
function productMetaDesc(p) {
  const md = p.model || extractModel(p.n) || '';
  const head = 'Buy ' + p.n + (md && p.n.toUpperCase().indexOf(md.toUpperCase()) === -1 ? ' (' + md + ')' : '') +
    (p.p > 0 ? ' at ' + rupee(Math.round(inclGst(p))) + (priceUnit(p) ? ' per ' + priceUnit(p) : '') + ' incl. GST.' : ' at best price.');
  const tail = ' GST invoice, pan-India dispatch from Faridabad.';
  const skip = /^(type|brand|make|model|material code|supplied by|price|warranty|carton size|applications?)$/i;
  const nameU = p.n.toUpperCase();
  const bits = String(p.spec || '').split(/\n|\s\|\s|;\s/).map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/^([^:]{2,30}):\s*(.+)$/); if (m && skip.test(m[1].trim())) return '';
    return (m ? m[1].trim() + ' ' + m[2].trim() : x).replace(/\s+/g, ' ');
  }).filter(x => x && x.length < 70 && nameU.indexOf(x.toUpperCase()) === -1);
  let mid = '';
  for (const b of bits) { const add = (mid ? mid + ', ' : ' ') + b; if ((head + add + '.' + tail).length > 158) break; mid = add; }
  let d = head + (mid ? mid + '.' : '') + tail;
  if (d.length > 158) d = head.length <= 158 ? head : clampDesc(head);
  return d;
}

function productTitle(p) {
  const tail = p.model && p.n.toUpperCase().indexOf(p.model.toUpperCase()) === -1 ? ' - ' + p.model : '';
  const taken = x => _TITLE_SEEN[x] !== undefined && _TITLE_SEEN[x].slug !== p.slug;
  let t = shortTitle(p.n, 52) + tail;
  if (p.n.length > 52 && taken(t)) {
    const end = p.n.slice(-26); const sp = end.indexOf(' ');
    t = shortTitle(p.n, 30) + ' … ' + (sp >= 0 && sp < 10 ? end.slice(sp + 1) : end).trim() + tail;
  }
  /* Abhi bhi same? To woh shabd jodo jo doosre product ke naam mein nahi hai (jaise 65NB / 80NB) */
  if (taken(t)) {
    const other = new Set(String(_TITLE_SEEN[t].n).toUpperCase().split(/\s+/));
    const diff = p.n.split(/\s+/).filter(w => w && !other.has(w.toUpperCase()));
    t = t + ' - ' + (diff.length ? diff.slice(0, 2).join(' ') : p.slug.slice(-12));
  }
  let k = 2; const base = t;
  while (taken(t)) t = base + ' (' + (k++) + ')';
  if (_TITLE_SEEN[t] === undefined) _TITLE_SEEN[t] = { slug: p.slug, n: p.n };
  return (t + ' | WTPESTORE').length > 65 ? t : t + ' | WTPESTORE';
}

/* ---------- page shell ---------- */

/* ---- Price List 2026 pages — Sheet se apne aap banti hain (har 2 ghante) ---- */
const PRICE_LISTS = [
  { file: 'ro-plant-price-list.html', h: 'Industrial RO Plant Price List', short: 'RO plant', perItemFaq: true,
    test: p => /RO PLANT/i.test(p.c) && !/ACCESSOR/i.test(p.c),
    intro: 'Latest prices of industrial and commercial RO (reverse osmosis) plants from 100 LPH upwards, supplied, installed and commissioned by Aqua Filtration System, Faridabad.' },
  { file: 'water-softener-price-list.html', h: 'Water Softener Price List', short: 'water softener', perItemFaq: true,
    test: p => /SOFTENER/i.test(p.c),
    acc: p => /\bsalt\b|relay module|pre-?filter|booster pump|\bkit\b|spare/i.test(p.n), accH: 'Softener accessories and spares', useCol: true,
    title: (yr, lo) => `Water Softener Price in India ${yr}: Models from ${rupee(Math.round(lo))} | WTPESTORE`,
    desc: (yr, n, lo, hi) => `Water softener price list ${yr}: ${n} models for homes, buildings and industry, ${rupee(Math.round(lo))} to ${rupee(Math.round(hi))} + GST. Compare flow and use, get the best price.`,
    groups: [
      { h: 'Bathroom and point of use softeners', use: 'One bathroom or one tap line', test: p => /point of use/i.test(p.spec) },
      { h: 'Whole house softeners', use: 'Complete home, villa or floor', test: p => /whole house/i.test(p.spec) },
      { h: 'Commercial and industrial softeners', use: 'Buildings, hotels, boilers, cooling towers', test: p => true }],
    extraFaq: [['Which water softener size do I need?', 'It depends on your daily water use, hardness (ppm) and peak flow. As a guide, check the maximum flow and suggested use shown for each model in the list, or enter your water hardness and daily use in our free softener calculator. You can also send us your water report and we will suggest a model.'],
      ['Which water softener is suitable for a building or society?', 'Multi-storey buildings, hotels and societies need a higher flow and more resin than a home. See the higher flow models in the list, and share the number of flats, water hardness and tank size so we can size it correctly.']],
    intro: 'Latest prices of domestic, commercial and industrial water softeners — ZeroScale and Eureka Forbes (authorised distributor) — with GST invoice.' },
  { file: 'flow-meter-price-list.html', h: 'Flow Meter & Rotameter Price List', short: 'flow meter',
    test: p => /FLOW ?METER|ROTAMETER/i.test(p.c) || (/flow meter|rotameter/i.test(p.n) && !/sensor only|spare/i.test(p.n)),
    acc: p => /air release|adaptor|flow sensor|insertion sensors|extra sensor|extra price|modem|add-on|batch controller/i.test(p.n), accH: 'Flow meter sensors, modems and accessories',
    title: (yr, lo) => `Flow Meter Price List ${yr}: Rotameter, Digital, Magnetic from ${rupee(Math.round(lo))}`,
    desc: (yr, n, lo, hi) => `Flow meter price list ${yr}: ${n} rotameter, digital, electromagnetic, ultrasonic, turbine and vortex models from ${rupee(Math.round(lo))} + GST, with size and flow range.`,
    groups: [
      { h: 'Rotameters', use: 'Direct reading, RO and dosing lines', test: p => /rotameter|^aster model|^model f/i.test(p.n) },
      { h: 'Digital flow meters (FT-650)', use: 'Flow rate and total on a display', test: p => /ft.?650/i.test(p.n) },
      { h: 'Electromagnetic flow meters', use: 'ETP, STP, raw water, high accuracy', test: p => /electromagnetic/i.test(p.n) },
      { h: 'Ultrasonic water meters', use: 'Water billing, with RS485 or telemetry', test: p => /ultrasonic water meter/i.test(p.n) },
      { h: 'Ultrasonic flow meters (clamp-on, portable, open channel)', use: 'Site checks, open channels, existing pipes', test: p => /ultrasonic/i.test(p.n) },
      { h: 'Turbine flow meters', use: 'Clean liquids, batching', test: p => /turbine/i.test(p.n) },
      { h: 'Vortex flow meters', use: 'Steam, gas and compressed air', test: p => /vortex/i.test(p.n) }],
    extraFaq: [['Which flow meter should I choose?', 'For a simple local reading on RO, softener and dosing lines, a rotameter is the lowest cost choice. For a display with total flow, choose a digital flow meter. For effluent, sewage or dirty water, choose an electromagnetic flow meter, as it has no moving parts. For steam or gas, choose a vortex flow meter.']],
    intro: 'Latest prices of rotameters, digital, electromagnetic, ultrasonic, turbine and vortex flow meters (Aster, Everest and others) for water and process lines.' },
  { file: 'cartridge-filter-price-list.html', h: 'Cartridge Filter & Housing Price List', short: 'cartridge filter',
    test: p => /CARTRIDGE|GOPANI|FILTERS BAG/i.test(p.c),
    intro: 'Latest prices of PP spun, string wound and pleated cartridge filters, bag filters and filter housings (slim, jumbo, SS304).' },
  { file: 'dosing-pump-price-list.html', h: 'Dosing Pump Price List', short: 'dosing pump',
    test: p => /METERING PUMP|DOSING PUMP/i.test(p.c) || (/dosing pump|metering pump/i.test(p.n) && !/tank|vessel/i.test(p.n)),
    acc: p => /extra price/i.test(p.n), accH: 'Options (added to the pump price)',
    title: (yr, lo) => `Dosing Pump Price List ${yr}: 6 LPH to 1000 LPH from ${rupee(Math.round(lo))}`,
    desc: (yr, n, lo, hi) => `Dosing pump price list ${yr} for India: ${n} models from ${rupee(Math.round(lo))} + GST. E-Dose, Milton Roy and Everest pumps, 6 LPH to 1000 LPH, for chlorine, acid, antiscalant.`,
    groups: [
      { h: 'pH / ORP / chlorine controlled dosing pumps', use: 'Automatic dosing with sensor', test: p => /neutra|chloro/i.test(p.n) && !/unichlor/i.test(p.n) },
      { h: 'Motorised and plunger dosing pumps (25 LPH and above)', use: 'ETP, STP, cooling tower, larger plants', test: p => /\bmax\b|plunger/i.test(p.n) },
      { h: 'Electronic dosing pumps (up to 20 LPH)', use: 'RO antiscalant, chlorine, small plants', test: p => true }],
    extraFaq: [['Which dosing pump size do I need?', 'Dose in LPH = (water flow in m3/hr x dose in ppm) / (solution strength in % x 10), for a solution close to the density of water. For example, 10 m3/hr at 5 ppm with a 1% solution needs 5 LPH. Choose a pump that runs at about 50 to 70% of its capacity.']],
    intro: 'Latest prices of electronic and motorised dosing / metering pumps (eDose and others) for antiscalant, chlorine and pH dosing.' },
  { file: 'pressure-gauges-price-list.html', h: 'Pressure Gauge Price List', short: 'pressure gauge', perItemFaq: true,
    test: p => /PRESSURE GAUGE/i.test(p.c),
    title: (yr, lo) => `Pressure Gauge Price List ${yr}: Glycerine Filled from ${rupee(Math.round(lo))}`,
    desc: (yr, n, lo, hi) => `Pressure gauge price list ${yr}: glycerine filled 63 mm gauges 0-7 and 0-21 kg/cm2 and 100 mm SS gauge, ${rupee(Math.round(lo))} to ${rupee(Math.round(hi))} + GST. Dispatch across India.`,
    extraFaq: [['Which pressure gauge range should I choose?', 'Choose a gauge whose full scale is about 1.5 to 2 times your normal working pressure. For filters and softeners working at 2 to 4 kg/cm2, a 0 to 7 kg/cm2 gauge is usual. For RO high pressure lines working at about 10 to 14 kg/cm2, a 0 to 21 kg/cm2 gauge is usual.'],
      ['What is the benefit of a glycerine filled pressure gauge?', 'Glycerine damps vibration and pressure pulses, so the needle stays steady and the gauge lasts longer near pumps.'],
      ['What is the difference between bottom and back connection?', 'A bottom connection gauge mounts directly on a pipe or tee. A back connection gauge is made for panel mounting, with the connection behind the dial.']],
    intro: 'Latest prices of glycerine filled and stainless steel pressure gauges for RO plants, filters, softeners, pumps and pipelines.' },
  { file: 'stp-plant-price-list.html', h: 'STP Plant Price List', short: 'STP plant', perItemFaq: true,
    test: p => /STP PLANT/i.test(p.c),
    intro: 'Latest prices of packaged sewage treatment plants (STP, MBBR / SBR) from 10 KLD upwards, designed, supplied and commissioned by Aqua Filtration System, Faridabad. Civil work, if needed, is quoted separately.' },
  { file: 'ro-antiscalant-chemicals-price-list.html', h: 'RO Antiscalant, Chemicals & Resin Price List', short: 'RO antiscalant or chemical', perItemFaq: true,
    test: p => /CHEMICAL|ANTISCAL|RESIN/i.test(p.c) || /antiscal|ion exchange resin/i.test(p.n),
    intro: 'Latest prices of RO antiscalants, membrane cleaning chemicals, dechlorination chemicals and ion exchange resins (ZeroScale, Thermax Tulsion and others). Pack size and price unit are shown in each product name.' },
  { file: 'multiport-valve-price-list.html', h: 'Multiport Valve (MPV) Price List', short: 'multiport valve',
    test: p => /MULTIPORT|MPV/i.test(p.c) || /multiport valve|\bmpv\b/i.test(p.n),
    intro: 'Latest prices of manual and automatic multiport valves (Initiative, QFLO and others) for sand / multigrade filters, carbon filters and softeners, from 20NB to 65NB, top and side mounted.' },
  { file: 'ro-spare-parts-price-list.html', h: 'RO Plant Spare Parts Price List', short: 'RO spare part',
    test: p => /HOUSING|COUPLING|MULTIPORT|MPV|FRP VESSEL|PENTAIR|DISTRIBUTION|PRESSURE|SOLENOID|ROTAMETER|RO PLANT ACCESSOR|CARTRIDGE|GOPANI|METERING PUMP|DOSING PUMP/i.test(p.c),
    intro: 'Buy RO plant spare parts online: membrane housings and end caps, FRP vessels, multiport valves, distribution systems, cartridge filters and housings, rotameters, dosing pumps, pressure switches and solenoid valves. Genuine brands, GST invoice and pan-India dispatch from Faridabad.' }
];
/* Google me title ~60 akshar tak dikhta hai: lambe naam par chhota roop */
function plTitle(h, yr) {
  const c = [`${h} ${yr} — Latest Prices in India | WTPESTORE`, `${h} ${yr} | Latest Prices | WTPESTORE`, `${h} ${yr} | WTPESTORE`, `${h} ${yr}`];
  return c.find(x => x.length <= 65) || c[3];
}
/* "a STP plant" / "a valves" jaisi galti na ho */
function plWhat(L) { return L.many ? L.short : (/^(RO|STP|MPV|ETP|UF|[aeiou])/i.test(L.short) && !/^(UF|uv)/i.test(L.short) ? 'an ' : 'a ') + L.short; }

function buildPriceLists(P) {
  const yr = new Date().getFullYear();
  const upd = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const made = [];
  const renderPL = (L, all, othersHtml) => {
    /* accessories (salt, kit, pre-filter) alag table mein — warna "₹296 se" jaisa galat daam dikhta hai */
    const accs = L.acc ? all.filter(L.acc) : [], items = accs.length && accs.length < all.length - 1 ? all.filter(p => !L.acc(p)) : all;
    const accItems = items === all ? [] : accs;
    const specOf = (p, re) => { const l = String(p.spec || '').split('\n').find(x => re.test(x)); return l ? l.replace(/^[^:]*:\s*/, '') : ''; };
    const useCell = p => { const fl = specOf(p, /^(max\.? input )?flow( rate)?\s*:/i), us = specOf(p, /^application\s*:/i); return `<td class="mk" style="padding:9px 10px;border-top:1px solid #eef1f3">${esc([fl ? 'Up to ' + fl.replace(/^up to /i, '') : '', us].filter(Boolean).join(' · ') || '—')}</td>`; };
    const lo = items[0].p, hi = items[items.length - 1].p;
    const row = p => {
      const nm = p.link ? `<a href="${p.link}">${esc(p.n)}</a>` : STATIC_SLUGS.has(p.slug) ? `<a href="/products/${p.slug}.html">${esc(p.n)}</a>` : esc(p.n);
      const mk = [p.make, p.model].filter(Boolean).join(' / ');
      return `<tr><td class="im">${thumb(p, 'tim')}</td><td class="nm" style="padding:9px 10px;border-top:1px solid #eef1f3">${nm}</td>${L.useCol ? '' : `<td class="mk" style="padding:9px 10px;border-top:1px solid #eef1f3">${esc(mk || '—')}</td>`}<td class="pr" style="white-space:nowrap;font-weight:700;color:#067d62">${rupee(p.p)}${priceUnit(p) ? ' / ' + priceUnit(p) : ''}${p.gst === 0 ? '' : ' + GST'}</td>${L.useCol ? useCell(p) : ''}<td class="by">${atcBtn(p)}</td></tr>`;
    };
    const rowsHtml = a => a.map(row).join('\n').replace(/<td>/g, '<td style="padding:9px 10px;border-top:1px solid #eef1f3">').replace(/<td class="pr" style="white/g, '<td class="pr" style="padding:9px 10px;border-top:1px solid #eef1f3;white');
    const title = L.title ? L.title(yr, lo) : plTitle(L.h, yr);
    const desc = L.desc ? L.desc(yr, items.length, lo, hi) : `${L.h} ${yr}: ${items.length} models from ${rupee(lo)} to ${rupee(hi)} + GST. Updated ${upd}. Aqua Filtration System, Faridabad. Call / WhatsApp +91 99106 46957.`;
    const faq = [
      [`What is the price of ${plWhat(L)} in ${yr}?`, `${L.h.replace(' Price List', '')} prices at WTPESTORE currently range from ${rupee(lo)} to ${rupee(hi)} plus GST, depending on model and capacity. This list was last updated on ${upd}.`],
      [`Are these prices inclusive of GST?`, `No. Prices are exclusive of GST (usually 18%). Freight / courier charges are extra and depend on your location.`],
      [`Where can I buy ${plWhat(L)} in Faridabad / Delhi NCR?`, `Aqua Filtration System (WTPESTORE), B-198, Royal Plaza, Near Domino's, Green Field, Sector 43, Faridabad, Haryana 121003. Phone +91 99106 46950, +91 99106 46957, WhatsApp +91 98991 93589. We deliver across India.`],
      [`Do you supply outside India?`, `Yes. Export enquiries are welcome — see our export page or WhatsApp us for a quotation in USD.`]
    ];
    if (L.extraFaq) faq.splice(2, 0, ...L.extraFaq);
    /* Har model ka seedha sawaal-jawab ("1000 LPH RO plant ka price?") — AI aur Google ke liye */
    if (L.perItemFaq) items.slice(0, 14).forEach(p => {
      const u = priceUnit(p);
      faq.splice(faq.length - 2, 0, [`What is the price of ${p.n}?`,
        `${p.n}${p.make ? ' (' + p.make + ')' : ''} costs ${rupee(p.p)}${u ? ' per ' + u : ''} + ${p.gst == null ? 18 : p.gst}% GST (${rupee(inclGst(p))}${u ? ' per ' + u : ''} including GST) at WTPESTORE, Aqua Filtration System, Faridabad. Freight extra. Price updated ${upd}.`]);
    });
    /* type ke hisaab se alag table + upar chhoti summary */
    const mainTable = a => `<div style="overflow-x:auto;background:#fff;border:1px solid #d5d9d9;border-radius:12px;margin:14px 0">
<table class="plt" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="background:#0B2A4A;color:#fff;text-align:left"><th style="padding:10px" colspan="2">Product</th>${L.useCol ? '' : '<th class="mk" style="padding:10px">Make / Model</th>'}<th style="padding:10px">Price</th>${L.useCol ? '<th class="mk" style="padding:10px">Flow and use</th>' : ''}<th style="padding:10px">Order</th></tr></thead>
<tbody>${rowsHtml(a)}</tbody></table></div>`;
    let mainHtml = mainTable(items), sumHtml = '';
    if (L.groups) {
      const left = new Set(items), gs = L.groups.map(g => { const a = items.filter(p => left.has(p) && g.test(p)); a.forEach(p => left.delete(p)); return { h: g.h, use: g.use, a, id: slug(g.h) }; }).filter(g => g.a.length);
      if (left.size) gs.push({ h: 'Other models', use: '', a: [...left], id: 'other-models' });
      gs.sort((x, y) => x.a[0].p - y.a[0].p);
      const td = 'style="padding:9px 10px;border-top:1px solid #eef1f3"', P0 = n => rupee(Math.round(n));
      sumHtml = `<h2 style="font-size:18px;color:#0B2A4A">${esc(L.h.replace(/ Price List$/, ''))} price by type</h2>
<div style="overflow-x:auto;background:#fff;border:1px solid #d5d9d9;border-radius:12px;margin:10px 0 18px"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="background:#f2f6f9;text-align:left"><th style="padding:10px">Type</th><th style="padding:10px">Price (+ GST)</th><th style="padding:10px">Best for</th></tr></thead><tbody>
${gs.map(g => `<tr><td ${td}><a href="#${g.id}"><b>${esc(g.h)}</b></a></td><td ${td}><b style="color:#067d62">${P0(g.a[0].p)}${g.a.length > 1 && g.a[g.a.length - 1].p !== g.a[0].p ? ' to ' + P0(g.a[g.a.length - 1].p) : ''}</b></td><td ${td}>${esc(g.use)}</td></tr>`).join('\n')}</tbody></table></div>`;
      mainHtml = gs.map(g => `<h2 id="${g.id}" style="font-size:18px;color:#0B2A4A;scroll-margin-top:70px">${esc(g.h)}: price list</h2>${mainTable(g.a)}`).join('\n');
    }
    const body = `<nav class="bc"><a href="/">Home</a> › <a href="/products.html">All Products</a> › ${esc(L.h)} ${yr}</nav>
<h1>${esc(L.h)} ${yr}</h1>
<p class="lede">${esc(L.intro)} <b>${items.length} models</b>, from <b>${rupee(lo)}</b> to <b>${rupee(hi)}</b> + GST. <span style="color:#565959">Last updated: ${upd}.</span></p>
${sumHtml}${mainHtml}
${accItems.length ? `<h2 style="font-size:18px;color:#0B2A4A">${esc(L.accH)}</h2>
<div style="overflow-x:auto;background:#fff;border:1px solid #d5d9d9;border-radius:12px;margin:14px 0">
<table class="plt" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="background:#0B2A4A;color:#fff;text-align:left"><th style="padding:10px" colspan="2">Product</th>${L.useCol ? '' : '<th class="mk" style="padding:10px">Make / Model</th>'}<th style="padding:10px">Price</th>${L.useCol ? '<th class="mk" style="padding:10px">Use</th>' : ''}<th style="padding:10px">Order</th></tr></thead>
<tbody>${rowsHtml(accItems)}</tbody></table></div>` : ''}${L.useCol ? '<p>Not sure which size you need? <a href="/plant-calculators.html"><b>Use the free softener calculator</b></a>.</p>' : ''}
<p style="font-size:13px;color:#565959">Prices are exclusive of GST and freight, and are subject to change. Please confirm the final price on WhatsApp <a href="https://wa.me/919899193589">+91 98991 93589</a> or call <a href="tel:+919910646957">+91 99106 46957</a> before ordering.</p>
<section style="background:#fff;border:1px solid #d5d9d9;border-radius:12px;padding:16px 18px;margin:18px 0"><h2 style="font-size:18px;color:#0B2A4A;margin-bottom:8px">Frequently Asked Questions</h2>
${faq.map(([q, a]) => `<details style="border-bottom:1px solid #eef1f3;padding:9px 0"><summary style="font-weight:600;cursor:pointer">${esc(q)}</summary><p style="margin-top:6px">${esc(a)}</p></details>`).join('')}</section>
<p>${othersHtml}</p>`;
    const ld = `<script type="application/ld+json">${JSON.stringify([
      { "@context": "https://schema.org", "@type": "ItemList", "name": `${L.h} ${yr}`, "numberOfItems": all.length,
        "itemListElement": items.concat(accItems).filter(p => STATIC_SLUGS.has(p.slug)).slice(0, 100).map((p, i) => ({ "@type": "ListItem", "position": i + 1, "url": SITE + "/products/" + p.slug + ".html" })) },
      { "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faq.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a } })) }
    ])}</script>`;
    fs.writeFileSync(L.file, shell(title, desc, SITE + '/' + L.file, body.replace('<nav class="bc">', '<!-- wtpe-pl-auto --><nav class="bc">'), ld + '<script src="/lead-form.js" defer></script>'));
    made.push(L.file + ' (' + items.length + ')');
  };
  const hubLink = `<a href="/price-list.html"><b>All price lists (${yr})</b></a>`;
  PRICE_LISTS.forEach(L => {
    const items = P.filter(p => p.p > 0 && L.test(p)).sort((a, b) => a.p - b.p);
    if (items.length < 2) { console.log('  price list skipped (too few items): ' + L.file); return; }
    renderPL(L, items, `Other price lists: ${PRICE_LISTS.filter(x => x !== L).map(x => `<a href="/${x.file}">${esc(x.h)}</a>`).join(' · ')} · ${hubLink}`);
  });

  /* ---- Har Sheet category ki apni price list (3+ priced products) — apne aap ---- */
  const titleCase = t => String(t).toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase())
    .replace(/\b(Ro|Uf|Dm|Etp|Stp|Mpv|Frp|Uv|Sdi|Lldpe|Pp|Ss)\b/g, m => m.toUpperCase()).replace(/\bU\.v\./g, 'U.V.').replace(/\bR\.o\./g, 'R.O.').replace(/\bU\.f\./g, 'U.F.');
  const fixedFiles = new Set(PRICE_LISTS.map(x => x.file));
  const groups = {};
  P.filter(p => p.p > 0 && p.c && p.c !== 'General').forEach(p => { (groups[p.c] = groups[p.c] || []).push(p); });
  const cats = [];
  Object.keys(groups).sort().forEach(c => {
    const items = groups[c].sort((a, b) => a.p - b.p);
    const file = slug(c) + '-price-list.html';
    if (items.length < 3 && !(items.length && fs.existsSync(file))) return;   /* chhoti category — alag page nahi (purana page ho to taaza rakho) */
    if (c === 'INDUSTRIAL RO PLANT') {   /* yahi list ro-plant-price-list.html par hai: Google ko ek hi page */
      fs.writeFileSync(file, '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><!-- wtpe-pl-auto --><meta name="robots" content="noindex,follow"><link rel="canonical" href="' + SITE + '/ro-plant-price-list.html"><meta http-equiv="refresh" content="0; url=/ro-plant-price-list.html"><title>RO plant price list | WTPESTORE</title></head><body><p><a href="/ro-plant-price-list.html">RO plant price list</a></p></body></html>\n');
      return;
    }
    if (fixedFiles.has(file)) return;
    try { if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').indexOf('wtpe-pl-auto') < 0) { console.log('  skipped (hand-made file exists): ' + file); return; } } catch (e) { }
    const nice = titleCase(c);
    cats.push({ c, nice, file, n: items.length, lo: items[0].p, hi: items[items.length - 1].p });
    renderPL({ file, h: nice + ' Price List', short: nice, many: true,
      intro: `Latest prices of ${nice} available at WTPESTORE — genuine products with GST invoice and pan-India delivery.` },
      items, `See also: ${hubLink} · <a href="/products.html#${slug(c)}">${esc(nice)} — all products</a>`);
  });

  /* ---- Hub page: /price-list.html ---- */
  const fixedCards = PRICE_LISTS.map(L => {
    const it = P.filter(p => p.p > 0 && L.test(p)); if (it.length < 2) return null;
    const v = it.map(p => p.p); return { nice: L.h.replace(/ Price List$/, ''), file: L.file, n: it.length, lo: Math.min(...v), hi: Math.max(...v), top: true };
  }).filter(Boolean);
  const all = fixedCards.concat(cats.map(x => ({ nice: x.nice, file: x.file, n: x.n, lo: x.lo, hi: x.hi })));
  const card = x => `<a class="plc" href="/${x.file}" data-n="${esc(x.nice.toLowerCase())}" style="display:block;background:#fff;border:1px solid #d5d9d9;border-radius:12px;padding:14px 16px;text-decoration:none;color:#0F1111">
<div style="font-weight:700;color:#0B2A4A;font-size:15px">${esc(x.nice)}${x.top ? ' <span style="font-size:10px;background:#f39200;color:#fff;border-radius:4px;padding:1px 6px;vertical-align:middle">POPULAR</span>' : ''}</div>
<div style="font-size:13px;color:#565959;margin-top:4px">${x.n} products · ${rupee(x.lo)} – ${rupee(x.hi)} + GST</div>
<div style="font-size:12px;color:#0a6ebd;margin-top:6px;font-weight:600">View price list →</div></a>`;
  const total = all.reduce((a, x) => a + x.n, 0);
  const hubBody = `<!-- wtpe-pl-auto --><nav class="bc"><a href="/">Home</a> › Price Lists ${yr}</nav>
<h1>Water Treatment Price Lists ${yr}</h1>
<p class="lede">Latest prices of <b>${P.length}+ products</b> across <b>${all.length} categories</b> — RO plants, softeners, flow meters, dosing pumps, cartridges, instruments and spares. Prices are exclusive of GST and freight. <span style="color:#565959">Last updated: ${upd}.</span></p>
<input id="plq" type="search" placeholder="Search a category, e.g. flow meter, softener, Aster…" style="width:100%;padding:12px 14px;border:1px solid #c7ced4;border-radius:10px;font-size:15px;margin:12px 0" oninput="var q=this.value.toLowerCase();document.querySelectorAll('.plc').forEach(function(e){e.style.display=e.getAttribute('data-n').indexOf(q)>-1?'block':'none'})">
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;margin:10px 0 20px">
${all.map(card).join('\n')}
</div>
<p style="font-size:13px;color:#565959">Can't find what you need? See <a href="/products.html">all ${P.length}+ products</a>, WhatsApp <a href="https://wa.me/919899193589">+91 98991 93589</a> or call <a href="tel:+919910646957">+91 99106 46957</a> for a quotation.</p>`;
  const hubLd = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", "name": `Water Treatment Price Lists ${yr}`, "numberOfItems": all.length,
    "itemListElement": all.map((x, i) => ({ "@type": "ListItem", "position": i + 1, "url": SITE + "/" + x.file, "name": x.nice + " Price List" })) })}</script>`;
  const hubFaq = faqBlock(SITE_FAQ.price);
  fs.writeFileSync('price-list.html', shell(`Water Treatment Price List ${yr} — ${all.length} Categories | WTPESTORE`,
    `Latest ${yr} prices of ${P.length}+ water treatment products in ${all.length} categories — RO plants, softeners, flow meters, dosing pumps, spares. Updated ${upd}. WTPESTORE, Faridabad.`,
    SITE + '/price-list.html', hubBody + hubFaq.html, hubLd + hubFaq.ld));
  PL_AUTO_URLS = ['/price-list.html'].concat(cats.map(x => '/' + x.file));
  console.log('price lists ✓ ' + made.length + ' pages + hub (' + all.length + ' categories, ' + total + ' priced items)');
}
let PL_AUTO_URLS = [];

/* ===== Common header (ui-header.txt) — ek jagah badlo, har page par badal jata hai ===== */
let SX_HEADER = '<!--SX-->' + fs.readFileSync('ui-header.txt', 'utf8').trim() + '<!--/SX-->';
const SX_HEAD = '<link rel="stylesheet" href="/site-ui.css?v=2"><script src="/site-ui.js?v=1" defer></script>';
function applyCommonHeader() {
  const skip = /^(admin.*|quotation|proforma-invoice|payment|pay|plant-form|plant-approve|instagram-post|blog-post-template)\.html$/;
  let n = 0;
  const files = fs.readdirSync('.').filter(f => /\.html$/.test(f) && !skip.test(f) && f !== 'ui-header.txt').concat(fs.existsSync('blog') ? fs.readdirSync('blog').filter(f => /\.html$/.test(f)).map(f => 'blog/' + f) : []);
  files.forEach(f => {
    const s = fs.readFileSync(f, 'utf8'); let t = s;
    if (/<!--SX-->/.test(t)) t = t.replace(/<!--SX-->[\s\S]*?<!--\/SX-->/, () => f === 'index.html' ? SX_HEADER.replace('id="subnav"', 'id="sxSubnav"') : SX_HEADER);
    else if (f !== 'index.html' && /<header[\s\S]*?<\/header>/.test(t)) t = t.replace(/<header[\s\S]*?<\/header>/, h => SX_HEADER + (/<div id="google_translate_element"><\/div>/.test(h) ? '<div class="wrap" style="padding-top:10px"><div id="google_translate_element"></div></div>' : ''));
    else return;
    if (/\/site-ui\.css/.test(t)) t = t.replace(/<link rel="stylesheet" href="\/site-ui\.css[^>]*><script src="\/site-ui\.js[^>]*><\/script>/, () => SX_HEAD); else t = t.replace('</head>', () => SX_HEAD + '</head>');
    if (t !== s) { fs.writeFileSync(f, t); n++; }
  });
  console.log('common header ✓ ' + files.length + ' pages, ' + n + ' updated');
}
function shell(title, desc, canon, body, extraLd) {
  return `<!DOCTYPE html><html lang="en"><head>
<!-- Google Analytics 4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-3XGD177T0C"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-3XGD177T0C');</script>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clampDesc(desc))}">
<link rel="canonical" href="${canon}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}"><meta property="og:image" content="${SITE}/og-banner.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#0B2A4A">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32.png">
${SX_HEAD}
${extraLd || ''}
<style>
:root{--navy:#0B2A4A;--orange:#ff9900;--green:#067d62;--border:#d5d9d9}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Inter,system-ui,Arial,sans-serif;background:#eaeded;color:#0f1111;line-height:1.6}
header{background:var(--navy);position:sticky;top:0;z-index:50;padding:10px 0}
.wrap{max-width:1180px;margin:0 auto;padding:0 14px}
header .wrap{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header img{height:40px;width:auto;display:block}
header a.call{margin-left:auto;color:#fff;font-weight:700;font-size:14px;text-decoration:none;background:rgba(255,255,255,.12);padding:8px 14px;border-radius:8px}
.bc{font-size:13px;color:#565959;padding:12px 0}
.bc a{color:var(--navy)}
h1{font-size:26px;color:var(--navy);margin:8px 0}
.lede{color:#444;font-size:14.5px;margin-bottom:14px;max-width:900px}
h2{font-size:19px;color:var(--navy);margin:26px 0 10px;padding-bottom:6px;border-bottom:2px solid #e3e9ee}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.pc{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.pc h3{font-size:14.5px;color:var(--navy);margin-bottom:6px;font-weight:700;line-height:1.35}
.pc .md{display:inline-block;font-size:11px;font-weight:800;color:#8a5a00;background:#fff6e6;border:1px solid #ffe0a3;border-radius:6px;padding:2px 8px;margin-bottom:6px}
.pc .sp{font-size:12.5px;color:#555;margin:6px 0;line-height:1.55}
.pc .pr{font-size:18px;font-weight:800;color:var(--green);margin-top:8px}
.pc .pr small{font-size:11.5px;color:#565959;font-weight:500}
.pc .old{color:#8a94a6;text-decoration:line-through;font-size:13px;font-weight:600;margin-right:4px}
.pc .off{background:#e7f7ee;color:#0e7a3d;border:1px solid #bfe6cf;border-radius:6px;padding:1px 7px;font-size:11px;font-weight:800;margin-left:4px}
.pc .acts{display:flex;gap:7px;margin-top:10px;flex-wrap:wrap}
.pc a.b{flex:1;text-align:center;text-decoration:none;font-size:12.5px;font-weight:700;padding:8px 10px;border-radius:8px;min-width:96px}
.pc a.wa{background:#25d366;color:#fff}
.pc a.vw{background:var(--navy);color:#fff}
.plb{background:#ff9900;color:#111;border:0;border-radius:8px;padding:9px 12px;font:700 13px Inter,Arial,sans-serif;cursor:pointer;white-space:nowrap;justify-content:center}
.plb.q{background:#fff;border:1.5px solid #0a62a8;color:#0a62a8}.pc .plb{flex:1 0 100%}
td.by{padding:7px 10px;border-top:1px solid #eef1f3}
.pc{display:flex;flex-direction:column}.pc .md{align-self:flex-start}.pc .acts{margin-top:auto;padding-top:10px}
.pim,.tim{text-decoration:none}.pim{display:flex;align-items:center;justify-content:center;height:170px;margin-bottom:10px;background:#fff}.pim img{max-width:100%;max-height:170px;object-fit:contain}
.tim{display:flex;align-items:center;justify-content:center;width:84px;height:84px;background:#fff}.tim img{max-width:84px;max-height:84px;object-fit:contain}
.pim.no,.tim.no{background:#eef3f7;border-radius:8px}.pim.no::after,.tim.no::after{content:"Photo on request";font-size:12px;color:#56697a;text-align:center;padding:6px}
td.im{width:104px;padding:8px 6px 8px 10px;border-top:1px solid #eef1f3}td.by .plb{min-width:112px}
@media(max-width:600px){.plt,.plt tbody{display:block}.plt thead,.plt .mk{display:none}.plt tr{display:grid;grid-template-columns:104px 1fr;gap:2px 12px;padding:12px;border-top:1px solid #e2e8ee}.plt tr:first-child{border-top:0}.plt td{border:0!important;padding:0!important}.plt td.im{grid-row:1/4;width:auto}.tim{width:104px;height:104px}.tim img{max-width:104px;max-height:104px}.plt td.nm{overflow-wrap:anywhere}.plt td.pr{font-size:17px}.plt td.by{margin-top:6px}.plt td.by .plb{width:100%;padding:11px}}
.toc{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px;margin:14px 0}
.toc a{display:inline-block;margin:4px 8px 4px 0;font-size:13px;color:var(--navy);text-decoration:none;background:#f2f6f9;border:1px solid #e2e9ef;border-radius:20px;padding:5px 12px}
footer{background:var(--navy);color:#cfe0ee;margin-top:34px;padding:22px 0;font-size:13px}
footer a{color:#7ff0ff}
@media(max-width:600px){h1{font-size:21px}}
</style></head><body>
${SX_HEADER}
<div class="wrap">
${body}
</div>
<footer><div class="wrap">
<b>WTPESTORE — powered by Aqua Filtration System</b><br>
B-198, Royal Plaza, Near Domino's, Green Field, Faridabad, Haryana 121003 · GSTIN 06DMUPS2289L1ZZ<br>
📞 9910646950 · 9910646957 · 0129-4340856 · <a href="mailto:info@aquafiltrationsystem.in">info@aquafiltrationsystem.in</a> · <a href="mailto:aquazone350@gmail.com">aquazone350@gmail.com</a><br>
<a href="/">Home</a> · <a href="/products.html">All Products</a> · <a href="/catalogues.html">Catalogues</a> · <a href="/plant-calculators.html">Calculators</a><br>
<a href="/shipping-policy.html">Shipping</a> · <a href="/cancellation-refund-policy.html">Cancellation &amp; Refund</a> · <a href="/terms-and-conditions.html">Terms</a> · <a href="/privacy-policy.html">Privacy</a> · <a href="/contact-us.html">Contact</a> · <a href="https://www.google.com/maps/place/?q=place_id:ChIJWZKL-wnnDDkRA9yC2mE7Zhs" target="_blank" rel="noopener">📍 Google Maps</a><br>
<span style="font-size:11.5px;color:#8fb8d6">*Product pages show the price inclusive of GST, with the ex-GST price and courier charge listed below it. Price lists show prices exclusive of GST. A GST invoice is issued with every order.</span>
</div></footer>
<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}</script>
<script src="/cart.js" defer></script>
</body></html>`;
}

/* Slugs jinke apne static /products/<slug>.html page ban chuke hain (card() isse View link decide karta hai) */
const STATIC_SLUGS = new Set();

/* ---------------------------------------------------------------
   LASTMOD - a page's date changes only when its content changes.
   Stamping every URL with today's date on every build teaches
   Google to ignore our lastmod, which slows crawling of pages that
   really did change. State lives in products/ (the workflow commits
   that folder).
--------------------------------------------------------------- */
const LASTMOD_FILE = path.join(PRODUCTS_DIR, 'lastmod-state.json');
function readLastmodState() {
  try { return JSON.parse(fs.readFileSync(LASTMOD_FILE, 'utf8')); } catch (e) { return {}; }
}
/* hash only what a reader would see change - dates (build stamps,
   priceValidUntil, "last updated") are removed first */
function contentHash(file) {
  let t;
  try { t = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
  t = t.replace(/\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?/g, '')
       .replace(/<!--WTPE_SP_START-->[\s\S]*?<!--WTPE_SP_END-->/, '');
  return require('crypto').createHash('sha1').update(t).digest('hex').slice(0, 16);
}
/* site URL -> local file in the checkout (null if it is not a file) */
function urlToFile(u) {
  let p = String(u).replace(SITE, '');
  if (p.indexOf('?') > -1 || p.indexOf('#') > -1) return null;
  if (p === '' || p === '/') return 'index.html';
  p = decodeURIComponent(p.replace(/^\//, ''));
  if (!/\.html$/.test(p)) return null;               /* folders like /blog/icons */
  try { return fs.statSync(p).isFile() ? p : null; } catch (e) { return null; }
}

/* ---------------------------------------------------------------
   index.html needs to know which products have a real page, so that
   an old /?p=<slug> link goes straight to /products/<slug>.html
   instead of opening a popup on a copy of the homepage.
   Written between markers; harmless if the markers are missing.
--------------------------------------------------------------- */
function writeStaticMapIntoIndex(P) {
  const groups = {};
  P.forEach(p => { (groups[p.slugOrig] = groups[p.slugOrig] || []).push(p); });
  const same = [], moved = {};
  Object.keys(groups).forEach(orig => {
    const g = groups[orig];
    if (g.length !== 1) {                          /* old shared slug: send to its chooser page, if one was written */
      if (fs.existsSync(path.join(PRODUCTS_DIR, orig + '.html'))) same.push(orig);
      return;
    }
    const p = g[0];
    if (!STATIC_SLUGS.has(p.slug)) return;
    if (p.slug === orig) same.push(orig); else moved[orig] = p.slug;
  });
  /* very old links were made before "&" became "and" in URLs
     (…-tank-application-fitting). Point those at the same page. */
  const legacySlug = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  const known = new Set(Object.keys(groups));
  let legacy = 0;
  P.forEach(p => {
    if (!STATIC_SLUGS.has(p.slug)) return;
    const old = legacySlug(p.nOrig || p.n);
    if (old && !known.has(old) && !moved[old]) { moved[old] = p.slug; legacy++; }
  });
  if (legacy) console.log('index.html: ' + legacy + ' legacy ?p= links mapped');
  let html;
  try { html = fs.readFileSync('index.html', 'utf8'); } catch (e) { return; }
  if (html.indexOf('<!--WTPE_SP_START-->') < 0) { console.log('index.html: static map markers missing - skipped'); return; }
  const data = JSON.stringify({ s: same.join('|'), m: moved, c: CHEM_MAP }).replace(/</g, '\\u003c');
  const block = '<!--WTPE_SP_START--><script>window.WTPE_SP=' + data + ';</script><!--WTPE_SP_END-->';
  const out = html.replace(/<!--WTPE_SP_START-->[\s\S]*?<!--WTPE_SP_END-->/, block);
  if (out !== html) fs.writeFileSync('index.html', out);
  console.log('index.html static map ✓ (' + same.length + ' direct, ' + Object.keys(moved).length + ' renamed)');
}

/* ---------------------------------------------------------------
   Several products once shared ONE url (e.g. /products/water-softener.html).
   Now each has its own page. Google still knows the old url, so it
   becomes a small noindex page listing the real products - Google
   follows the links, old visitors pick the right one, nothing 404s.
--------------------------------------------------------------- */
function writeOldSharedSlugPages(P) {
  const groups = {};
  P.forEach(p => { (groups[p.slugOrig] = groups[p.slugOrig] || []).push(p); });
  let made = 0;
  Object.keys(groups).forEach(orig => {
    const live = groups[orig].filter(p => STATIC_SLUGS.has(p.slug) && p.slug !== orig);
    if (!live.length || STATIC_SLUGS.has(orig)) return;
    if (live.length === 1) {                        /* renamed (e.g. typo fix) - plain redirect */
      const target = SITE + '/products/' + live[0].slug + '.html';
      fs.writeFileSync(path.join(PRODUCTS_DIR, orig + '.html'),
        '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
        '<meta name="robots" content="noindex,follow"><link rel="canonical" href="' + target + '">' +
        '<meta http-equiv="refresh" content="0; url=' + target + '"><title>Moved</title></head><body>' +
        '<p>This page has moved to <a href="' + target + '">' + esc(live[0].n) + '</a>.</p>' +
        '<script>location.replace(' + JSON.stringify(target) + ');<\/script></body></html>');
      made++; return;
    }
    const items = live.map(p =>
      `<li><a href="/products/${p.slug}.html">${esc(p.n)}</a>${p.p > 0 ? ' &mdash; ' + rupee(p.p) + ' + GST' : ''}</li>`).join('');
    const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex,follow"><title>Choose a model | WTPESTORE</title>' +
      '<style>body{font-family:system-ui,Arial,sans-serif;max-width:720px;margin:30px auto;padding:0 16px;color:#0f1111}' +
      'h1{font-size:21px;color:#0B2A4A}li{margin:10px 0;font-size:15px}a{color:#0B2A4A;font-weight:600}</style></head><body>' +
      '<h1>This product now has a separate page for each model</h1><p>Please choose the one you need:</p>' +
      '<ul>' + items + '</ul><p><a href="/products.html">See all products</a> &middot; <a href="/">Home</a></p></body></html>';
    fs.writeFileSync(path.join(PRODUCTS_DIR, orig + '.html'), html);
    made++;
  });
  if (made) console.log('old shared-url chooser pages ✓ (' + made + ')');
}


/* ---------------------------------------------------------------
   Purane product URL kabhi 404 na hon (Search Console "Not found").
   seo-known-slugs.txt me har woh slug yaad rehta hai jo kabhi bana.
   Agar ab us naam ka page nahi hai (naam badla / product hata),
   to sabse milte-julte live page par redirect page ban jata hai.
--------------------------------------------------------------- */
function writeRetiredSlugPages() {
  const F = 'seo-known-slugs.txt';
  let known = [];
  try { known = fs.readFileSync(F, 'utf8').split(/\r?\n/).map(x => x.trim()).filter(Boolean); } catch (e) { }
  const live = Array.from(STATIC_SLUGS);
  const toks = x => new Set(x.split('-').filter(t => t.length > 1));
  let made = 0;
  known.forEach(old => {
    if (STATIC_SLUGS.has(old) || fs.existsSync(path.join(PRODUCTS_DIR, old + '.html'))) return;
    const A = toks(old); let best = null, bs = 0;
    live.forEach(l => {
      const B = toks(l); let c = 0; A.forEach(t => { if (B.has(t)) c++; });
      const sc = c / (A.size + B.size - c || 1);
      if (sc > bs) { bs = sc; best = l; }
    });
    const target = SITE + (best && bs >= 0.4 ? '/products/' + best + '.html' : '/products.html');
    fs.writeFileSync(path.join(PRODUCTS_DIR, old + '.html'),
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="robots" content="noindex,follow"><link rel="canonical" href="' + target + '">' +
      '<meta http-equiv="refresh" content="0; url=' + target + '"><title>Moved | WTPESTORE</title></head><body>' +
      '<p>This page has moved. <a href="' + target + '">Continue</a></p>' +
      '<script>location.replace(' + JSON.stringify(target) + ');<\/script></body></html>');
    made++;
  });
  const all = Array.from(new Set(known.concat(live))).sort();
  fs.writeFileSync(F, all.join('\n') + '\n');
  if (made) console.log('retired-url redirect pages ✓ (' + made + ')');
}

/* Add to Cart (products.html + price lists) */
function atcBtn(p) {
  if (p.p > 0 && p.ship != null)
    return `<button type="button" class="wtpe-atc plb" style="display:none" data-k="${esc(p.k || p.n)}" data-m="${esc(p.model || p.c || '')}" data-n="${esc(p.n)}" data-p="${p.p}" data-ship="${p.ship}" data-gst="${p.gst == null ? 18 : p.gst}" data-disp="${p.disp == null ? 3 : p.disp}" data-img="${esc(p.img || '')}" onclick="wtpeAddFromBtn(this)">Add to Cart</button>`;
  return `<button type="button" class="plb q" data-q="${esc(p.n)}" onclick="wtpeEnquiry(this.dataset.q)">Get quote</button>`;
}

/* product ki photo (list aur card dono ke liye); photo na ho to halka sa khaali dabba */
function thumb(p, cls) {
  const src = String(p.img || '').replace(SITE + '/', '/'), pic = src ? `<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(p.n)}" onerror="this.parentNode.classList.add('no');this.remove()">` : '';
  const to = p.link || (STATIC_SLUGS.has(p.slug) ? '/products/' + p.slug + '.html' : '');
  return to ? `<a class="${cls}${src ? '' : ' no'}" href="${to}">${pic}</a>` : `<span class="${cls}${src ? '' : ' no'}">${pic}</span>`;
}

function card(p) {
  const off = p.mrp && p.mrp > p.p ? Math.round((p.mrp - p.p) * 100 / p.mrp) : 0;
  const price = p.p > 0
    ? `<div class="pr">${off ? `<span class="old">${rupee(p.mrp)}</span>` : ''}${rupee(p.p)}<small> +GST</small>${off ? `<span class="off">${off}% OFF</span>` : ''}</div>`
    : `<div class="pr" style="color:#565959;font-size:15px">Price on request</div>`;
  const wa = `https://wa.me/919899193589?text=${encodeURIComponent('Hi WTPESTORE, I want a quotation for: ' + p.n + (p.model ? ' (Model ' + p.model + ')' : '') + '. Please share best price.')}`;
  /* Static page hai to wahan; warna category page ke us section par
     (?p= par nahi bhejte — duplicate naam wale slug galat product khol dete hain) */
  const viewHref = p.link ? p.link : STATIC_SLUGS.has(p.slug)
    ? `/products/${p.slug}.html`
    : `/products.html#${slug(p.c)}`;
  return `<article class="pc" id="${p.slug}">
${thumb(p, 'pim')}
${p.model ? `<span class="md">Model: ${esc(p.model)}</span>` : ''}
<h3>${esc(p.n)}</h3>
${p.make ? `<div style="font-size:12px;color:#666">Brand: <b>${esc(p.make)}</b></div>` : ''}
${p.spec ? `<div class="sp">${esc(p.spec.slice(0, 300))}</div>` : ''}
${price}
<div class="acts">${atcBtn(p)}<a class="b wa" href="${wa}" rel="nofollow">WhatsApp</a><a class="b vw" href="${viewHref}">View</a></div>
</article>`;
}

/* ---------- category "about" blurbs (thin/duplicate-content se bachne ke liye) ----------
   Har match ke liye ek chhota, keh-diya-jaa-chuka library jaisa paragraph — jaise Amazon/Flipkart
   product-listing pages par category-level intro hota hai. Har product page par ye SAME text
   aa sakta hai (normal ecommerce practice), lekin har page ka title/spec/price/model alag hota
   hai — isliye Google ise duplicate-content nahi maanta.
*/
function normCat(c) {
  return String(c || '').toUpperCase()
    .replace(/^(ASTER|ASTERO|EDOSE|EMBARK|PENTAIR|QFLO|CHINESE|EVERFLOW|INITIATIVE ENGINEERING)\s+/, '')
    .replace(/\s*[&,].*/, '').trim();
}
const CAT_BLURB_RULES = [
  [/fruit|vegetable/, 'Fruit & Vegetable Purifiers', 'Fruit and vegetable purifiers use hydroxyl-ion water technology to break down pesticide residues, bacteria and hormones on the surface of fruits, vegetables, grains, meat and seafood, using only tap water and no chemicals.'],
  [/rotameter|flow ?meter/, 'Flow Meters', 'Flow meters and rotameters measure the exact litres-per-hour passing through your RO, softener or dosing line, so you can verify system performance and catch fouling or leaks early.'],
  [/electromagnetic/, 'Electromagnetic Flow Meters', 'Electromagnetic flow meters give accurate, maintenance-free flow readings on larger industrial lines where a mechanical rotameter would wear out or restrict flow.'],
  [/dosing|edose|metering pump/, 'Dosing / Metering Pumps', 'Dosing pumps inject precise, adjustable amounts of antiscalant, chlorine or pH-correction chemical into the water stream, protecting membranes and downstream equipment from scale and fouling.'],
  [/frp|vessel/, 'FRP Vessels', 'FRP (fibre-reinforced plastic) vessels house the sand, carbon or resin media in a filtration or softening system, built to safely hold working pressure for years of continuous use.'],
  [/u\.?v\.?|purif/, 'UV Purification Systems', 'UV purification systems use ultraviolet light to disable bacteria and viruses without adding any chemical to the water, commonly used as a final polishing stage after RO or UF.'],
  [/membrane/, 'Membranes', 'Membranes are the core filtration element of an RO or UF plant, rejecting dissolved salts, bacteria and suspended solids to deliver clean permeate water.'],
  [/cartridge/, 'Cartridge Filters', 'Cartridge filters remove sediment, rust and suspended particles ahead of your RO membrane or softener, protecting it from premature fouling and extending its working life.'],
  [/housing|coupling/, 'Housings & Couplings', 'Housings and couplings hold cartridges or membranes securely in place and connect plant piping without leaks, rated for the working pressure of your system.'],
  [/multiport|mpv/, 'Multiport Valves', 'Multiport valves automate the backwash, rinse and service cycles of a sand filter or softener vessel through a single easy-to-operate handle or timer.'],
  [/solenoid/, 'Solenoid Valves', 'Solenoid valves open and close automatically on electrical signal, used for backwash sequencing, dispenser control and automatic shut-off across water treatment skids.'],
  [/valve/, 'Valves', 'Valves control and direct water flow across your plant piping, and are selected by size, pressure rating and application.'],
  [/gauge/, 'Pressure Gauges', 'Pressure gauges let you monitor feed and reject pressure at a glance, helping you spot a choked cartridge or fouled membrane before it causes bigger damage.'],
  [/switch/, 'Pressure & Level Switches', 'Pressure and level switches protect your pump from dry-running and automate tank filling, switching the system on or off at set thresholds.'],
  [/controller|astero/, 'Controllers & Panels', 'Controllers and panels automate pump operation, protection and sequencing for RO, softener, UF and effluent-treatment plants.'],
  [/instrument/, 'Water Quality Instruments', 'Water quality instruments measure parameters like pH, conductivity, TDS or turbidity so you can verify treated water meets the required standard.'],
  [/antiscalant|chemical|resin/, 'Water Treatment Chemicals & Resin', 'Water treatment chemicals and resins keep RO membranes, boilers and softeners free of scale, fouling and microbial growth.'],
  [/carbon/, 'Activated Carbon Media', 'Activated carbon media removes chlorine, colour and organic odour from feed water, protecting RO membranes and improving taste.'],
  [/disc|screen/, 'Disc & Screen Filters', 'Disc and screen filters remove coarse sediment and organic matter from raw or irrigation water ahead of finer filtration stages.'],
  [/distribution/, 'Distribution Systems', 'Distribution systems (top/lateral assemblies) spread water evenly through the media bed inside a softener or sand-filter vessel for efficient filtration and regeneration.'],
  [/atm|dispenser/, 'Water ATM & Dispensers', 'Water ATM and dispenser components let you sell or dispense treated water automatically via card, coin or QR payment.'],
  [/pool|light/, 'Swimming Pool Lights', 'Swimming pool lights are built for continuous underwater use, giving safe, energy-efficient illumination for residential and commercial pools.'],
  [/test|sdi|hardness/, 'Water Test Kits', 'Water test kits let you check hardness, SDI or other key parameters on site, without waiting for a lab report.'],
  [/soft[ei]n/, 'Water Softeners', 'Water softeners remove calcium and magnesium hardness from your supply, preventing scale build-up in pipes, geysers and appliances.']
];
function toTitleCase(s) {
  return String(s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
function catBlurb(category) {
  const c = String(category || '').toLowerCase();
  for (const [re, label, text] of CAT_BLURB_RULES) { if (re.test(c)) return { label, text }; }
  const label = toTitleCase(normCat(category)) || 'Water Treatment Product';
  return { label, text: `${label} from WTPESTORE — powered by Aqua Filtration System — are supplied as genuine, tested products for RO, DM, softening and industrial water-treatment plants across India, backed by a GST invoice and our technical support team.` };
}

/* ---------- thin/junk-row filter ----------
   Kai baar Sheet me koi row adhoora hota hai (jaise sirf ek fragment jaisa naam,
   na spec na model na price). Aise rows ke liye alag static page NAHI banate —
   warna Google poore site ko "thin content" wali site maan sakta hai.
*/
function isQualityProduct(p) {
  const n = (p.n || '').trim();
  if (n.length < 6) return false;
  if (/^\[.*\]$/.test(n)) return false;              // sirf "[Volume (Litres)]" jaisa fragment
  if (p.dupName) return false;                       // naam duplicate hai — upar wali wajah dekhein
  if (/extra price|renewal of|data hosting|sim card|for every additional tap/i.test(n + ' ' + (p.nOrig || ''))) return false; // add-on charge, product nahi - sirf price list par
  if (!(p.spec || p.model || p.p > 0 || p.make)) return false; // kam se kam ek meaningful detail chahiye
  return true;
}

/* ---------- content enrichment helpers ----------
   Sheet me aksar Model/Specification khaali hote hain. Page phir bhi patla na lage,
   isliye jo jaankari naam me chhupi hai use nikaal lete hain (jaise index.html karta hai),
   aur category ke hisaab se features/FAQ jodte hain — yehi Google ko "useful page" lagta hai.
*/
const MODEL_STOPWORDS = new Set(['TO', 'AT', 'FOR', 'WITH', 'AND', 'THE', 'FLOW', 'RANGE', 'MAX', 'MIN', 'SIZE', 'TYPE', 'UPTO', 'FROM']);
function extractModel(name) {
  if (!name) return '';
  /* bracket ke andar spec hoti hai, model nahi — isliye pehla bracket se pehle wala hissa dekho */
  const head = String(name).split('(')[0].toUpperCase();
  /* \b zaroori hai — warna "ASTERO 33NXT" me se "STERO 33NXT" nikal aata hai */
  const pats = [/\b([A-Z]{1,6}\s?\d{2,5}[A-Z]{0,4}\d{0,3})\b/, /\b(\d{1,4}[A-Z]{2,4})\b/];
  for (const re of pats) {
    const m = head.match(re);
    if (m) {
      const v = m[1].replace(/\s+/g, ' ').trim();
      if (!MODEL_STOPWORDS.has(v.split(' ')[0])) return v;
    }
  }
  return '';
}
/* naam ke bracket wale hisse aksar asli spec hote hain:
   "ROTAMETER F500 (FLOW RANGE 50 TO 500 LPH, I/O 15NB M)" */
function specFromName(name) {
  const out = [];
  const br = String(name || '').match(/\(([^)]{4,120})\)/g) || [];
  br.forEach(b => {
    b.replace(/^\(|\)$/g, '').split(',').forEach(part => {
      const t = part.trim();
      if (!t) return;
      const kv = t.match(/^(.{2,40}?)\s*[:=]\s*(.+)$/);
      if (kv) { out.push([kv[1].trim(), kv[2].trim()]); return; }
      const rng = t.match(/^(FLOW RANGE|CAPACITY|RANGE|FLOW|SIZE|I\/O|PACKING|NET WEIGHT|CUT OUT SIZE)\s+(.+)$/i);
      if (rng) { out.push([titleCaseCat(rng[1]), rng[2].trim()]); return; }
      if (t.length <= 60) out.push(['Detail', t]);
    });
  });
  return out.slice(0, 8);
}
/* Specification column ko rows me todo (line / | / ; / "Key: Value") */
function specRowsFromSpec(spec) {
  const s = String(spec || '').replace(/\r/g, '').trim();
  if (!s) return [];
  const out = [];
  const lines = s.split(/\n|\||;/).map(x => x.trim()).filter(Boolean);
  lines.forEach(L => {
    const m = L.match(/^([^:=]{2,60})[:=]\s*(.+)$/);
    if (m) out.push([m[1].trim(), m[2].trim()]);
  });
  if (out.length >= 2) return out.slice(0, 12);
  if (/:/.test(s)) {
    const cs = s.split(/,(?=[^,:]{2,60}\s*:)/), t2 = [];
    cs.forEach(L => { const m = L.trim().match(/^([^:]{2,60}):\s*(.+)$/); if (m) t2.push([m[1].trim(), m[2].trim()]); });
    if (t2.length >= 2) return t2.slice(0, 12);
  }
  return [];
}
/* Category ke hisaab se 3-4 selling points */
/* Google recommends priceValidUntil on Offer - rolls forward 1 year each build */
const PRICE_VALID_UNTIL = (function () {
  const d = new Date(); d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
})();

/* ---------------------------------------------------------------
   REDIRECTS - old slug : new slug
   Use when a product NAME is corrected in the Sheet and its URL
   changes. build-seo.js then writes a small redirect page at the
   old path, so Google and old links reach the new page.
   Uncomment / add a line, save, run the workflow.
--------------------------------------------------------------- */
const REDIRECTS = {
  // 'ro-plannt-3000-lph': 'ro-plant-3000-lph',
};

/* ---------------------------------------------------------------
   CATEGORY_GUIDE - real, category-specific content for the
   Applications / Compatibility / Selection sections plus links to
   the matching guides. Nothing generic: if a category is not
   listed, those sections are simply not rendered.
--------------------------------------------------------------- */
/* ---------------------------------------------------------------
   productIntro - a unique opening paragraph built from the
   product's OWN data: the figures in its name, its model, its
   category context and its price. Sentence order is varied by a
   hash of the slug so neighbouring pages do not read alike.
   Nothing is invented: every clause comes from real data.
--------------------------------------------------------------- */
const CAT_NOUN = [
  [/fruit|vegetable/, 'fruit and vegetable purifier'],
  [/rotameter/, 'rotameter'],
  [/digital flow meter|flow ?meter|electromagnetic/, 'flow meter'],
  [/dosing vessel|lldpe/, 'LLDPE dosing vessel'],
  [/dosing|edose|metering pump/, 'metering pump'],
  [/test kit/, 'test kit'],
  [/pressure gauge/, 'pressure gauge'],
  [/level switch|pressure switch|pressure & level/, 'switch'],
  [/instrument|indicator|transmitter|datalogger/, 'instrument'],
  [/controller|astero|panel/, 'control panel'],
  [/solenoid valve/, 'solenoid valve'],
  [/mpv accessor|multiport valve accessor/, 'multiport valve accessory'],
  [/multiport|mpv/, 'multiport valve'],
  [/distribution system/, 'distribution system'],
  [/diffuser/, 'diffuser'],
  [/frp vessel|pentair|qflo/, 'FRP vessel'],
  [/multigrade|sand filter/, 'multigrade filter'],
  [/membrane housing|pipe joint|coupling/, 'membrane housing'],
  [/u\.?f\.? membrane|everflow/, 'UF membrane'],
  [/membrane/, 'RO membrane'],
  [/cartridge housing/, 'cartridge housing'],
  [/disc & screen|disc filter|screen filter/, 'disc / screen filter'],
  [/bag filter|filters bag|filter bag/, 'bag filter'],
  [/cartridge|gopani|clarywound|ro protect/, 'cartridge filter'],
  [/soft[ei]n/, 'water softener'],
  [/resin/, 'ion exchange resin'],
  [/chemical|antiscalant|carbon/, 'treatment chemical'],
  [/industrial ro plant|ro plant\b/, 'RO plant'],
  [/dm plant/, 'DM plant'],
  [/uf plant/, 'UF plant'],
  [/etp plant/, 'ETP'],
  [/stp plant/, 'STP'],
  [/u\.?v\.?|purif/, 'UV system'],
  [/blower/, 'air blower'],
  [/water atm|dispenser/, 'water dispenser'],
  [/pool light|swimming pool/, 'underwater light'],
];
function catNoun(c) {
  const s = String(c || '').toLowerCase();
  for (const [re, n] of CAT_NOUN) if (re.test(s)) return n;
  return 'product';
}

/* pull the real technical figures out of the product name */
function nameFacts(n) {
  const t = String(n || '');
  const out = [];
  let m;
  if ((m = t.match(/(\d[\d,]*)\s*(?:to|-|–)\s*(\d[\d,]*)\s*LPH/i))) out.push('a flow range of ' + m[1] + ' to ' + m[2] + ' LPH');
  else if ((m = t.match(/(\d[\d,]*)\s*LPH/i))) out.push(m[1] + ' LPH');
  if ((m = t.match(/(\d[\d,]*)\s*KLD/i))) out.push(m[1] + ' KLD');
  if ((m = t.match(/(\d+)\s*NB/i))) out.push(m[1] + 'NB connections');
  if ((m = t.match(/([\d.]+)\s*(?:\/[\d.]+)*\s*micron/i))) out.push(m[0].replace(/\s+/g, ' ').trim());
  if ((m = t.match(/(\d+)\s*(?:"|''|inch)/i))) out.push(m[1] + ' inch');
  if ((m = t.match(/([\d.]+)\s*kg\/cm2/i))) out.push('up to ' + m[1] + ' kg/cm²');
  if ((m = t.match(/([\d.]+)\s*HP/i))) out.push(m[1] + ' HP');
  if ((m = t.match(/(\d+)\s*(?:litre|liter)/i))) out.push(m[1] + ' litre capacity');
  if (/PVDF/i.test(t)) out.push('a PVDF wetted head for aggressive chemicals');
  else if (/PTFE/i.test(t)) out.push('PTFE wetted parts');
  if (/SS\s*304/i.test(t)) out.push('SS304 construction');
  if (/top mount/i.test(t)) out.push('top mounting');
  else if (/side mount/i.test(t)) out.push('side mounting');
  if (/softener/i.test(t) && /mpv|multiport/i.test(t)) out.push('a brine port for regeneration');
  return out;
}

function aOrAn(w) { return /^[aeiou]/i.test(String(w || '').trim()) ? 'an' : 'a'; }

/* lowercase the first word only if it is not an acronym like RO, ETP, UV */
function softLower(t) {
  const s = String(t || '');
  const first = s.split(/\s+/)[0] || '';
  if (/^[A-Z0-9.&/-]{2,}$/.test(first)) return s;      /* RO, ETP, SDI, 4-20mA */
  return s.charAt(0).toLowerCase() + s.slice(1);
}

function productIntro(p, G) {
  const noun = catNoun(p.c);
  const art = aOrAn(noun);
  const facts = nameFacts(p.n);
  const apps = (G && G.apps) ? G.apps : [];
  const name = String(p.n).trim();

  /* stable per-product variation */
  let h = 0;
  const key = String(p.slug || name);
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 100000;

  const openings = [
    `${name} is ${art} ${noun} supplied by WTPESTORE, powered by Aqua Filtration System, Faridabad.`,
    `The ${name} is ${art} ${noun} we supply across India from our Faridabad base.`,
    `WTPESTORE supplies the ${name} — ${art} ${noun} for water and wastewater treatment duty.`,
  ];
  let s = [openings[h % openings.length]];

  if (p.model) s.push(`It carries model reference ${String(p.model).trim()}.`);

  if (facts.length) {
    const f = facts.slice(0, 3);
    const joined = f.length > 1 ? f.slice(0, -1).join(', ') + ' and ' + f[f.length - 1] : f[0];
    s.push(`Key figures for this model are ${joined}.`);
  }

  if (apps.length) {
    const a = [apps[h % apps.length], apps[(h + 1) % apps.length]]
      .filter((x, i, arr) => x && arr.indexOf(x) === i)
      .map(softLower);
    if (a.length) s.push(`It is commonly used for ${a.join(' and ')}.`);
  }

  if (p.make) s.push(`Supplied as a genuine ${String(p.make).trim()} item.`);

  const closers = [
    `Price shown is ex-Faridabad and a GST invoice is issued with every order. Send us your requirement for a quotation on this exact model.`,
    `A GST invoice is issued on every dispatch, and we usually reply to enquiries within two working hours.`,
    `Supplied with GST billing and pan-India dispatch. Tell us your flow, pressure or water analysis and we will confirm the right model.`,
  ];
  s.push(closers[(h >> 3) % closers.length]);

  return s.join(' ');
}

const CATEGORY_GUIDE = [
  [/fruit|vegetable/, {
    apps: ['Home kitchens — washing fruits and vegetables', 'Restaurants, hotels and cloud kitchens', 'Removing pesticide residue from leafy vegetables', 'Cleaning grains, meat, seafood and cutlery'],
    compat: 'Works in any sink, bowl or container with normal municipal tap water. Do not use RO or purified water, because the generator needs dissolved minerals to work.',
    select: 'Pick on the quantity you wash at a time. One wash cleans about 1 kg of fruits and vegetables in 3 to 10 litres of water in 7 minutes.',
    guides: []
  }],
  [/rotameter/, {
    apps: ['RO plant permeate and reject lines', 'Softener and filter backwash setting', 'Dosing and chemical feed lines', 'Cooling tower make-up and blowdown'],
    compat: 'Matches 15NB to 65NB lines. Choose the model whose range puts your normal flow near the middle of the scale, not at either end.',
    select: 'Pick on flow range first, then on the NB of your line. A rotameter reading near the top or bottom of its scale gives poor accuracy, so size it so your working flow sits mid-scale.',
    guides: [['rotameter-kaise-chunein-flow-range-guide', 'How to select a rotameter'], ['flow-meter-nb-size-kaise-chunein', 'Choosing the NB size'], ['rotameter-float-atak-jaye-to-kya-karein', 'If the float sticks']]
  }],
  [/digital flow meter|electromagnetic/, {
    apps: ['ETP and STP discharge flow records', 'Bulk water and process metering', 'Effluent lines with solids', 'Pollution board telemetry reporting'],
    compat: 'Available 25NB to 150NB. 4-20mA and RS485 outputs connect to panels, dataloggers and telemetry modems.',
    select: 'Use an electromagnetic meter where the liquid carries solids or is corrosive, since there is no obstruction in the flow path. For clean water a rotameter or FT-650 costs far less.',
    guides: [['electromagnetic-flow-meter-kab-lein', 'When to use an electromagnetic meter'], ['flow-meter-4-20ma-rs485-output-guide', '4-20mA and RS485 outputs'], ['etp-discharge-norms-monitoring', 'ETP discharge monitoring']]
  }],
  [/dosing|edose|metering pump/, {
    apps: ['Antiscalant dosing ahead of RO membranes', 'SMBS dosing for dechlorination', 'pH correction in ETP and process water', 'Chlorine dosing for disinfection'],
    compat: 'PP heads suit antiscalant, SMBS and hypochlorite. PVDF or PTFE is needed for strong acid. Pair with a level switch, foot valve and injection nozzle.',
    select: 'Size on the LPH you need at your line pressure, then set the stroke to about 50 to 70 percent so there is adjustment either way. Choose the head material from the chemical, not the price.',
    guides: [['dosing-pump-kaise-select-karein', 'How to select a dosing pump'], ['pvdf-vs-pp-dosing-pump', 'PVDF vs PP heads'], ['antiscalant-dosing-calculation', 'Antiscalant dosing calculation'], ['level-switch-dosing-pump-mein-kyun-zaroori', 'Why a level switch matters']]
  }],
  [/controller|astero|panel/, {
    apps: ['RO plant automation and pump control', 'UF plant backwash sequencing', 'ETP and STP pump and blower control', 'Unmanned plants needing protection and alarms'],
    compat: 'Select by pump phase and HP for both raw water and high pressure pumps. Works with conductivity sensors, level switches and pressure switches.',
    select: 'Match the RWP and HPP ratings to your actual motors with margin. Above about 10 HP a star delta panel is needed. Add RS485 only if you will actually read the data.',
    guides: [['ro-plant-control-panel-kaise-chunein', 'Choosing an RO control panel'], ['astero-11nxt-vs-13nxt-vs-33nxt', 'NXT model comparison'], ['dry-run-protection-kya-hai', 'Dry run protection'], ['star-delta-panel-kab-chahiye', 'When you need star delta']]
  }],
  [/instrument|indicator|transmitter|datalogger/, {
    apps: ['RO permeate and feed quality monitoring', 'Boiler and cooling water control', 'ETP pH and discharge monitoring', 'Drinking water and packaged water plants'],
    compat: 'Sensors are field replaceable. Relay versions can drive a dosing pump or diverter valve. 4-20mA and RS485 options feed panels and dataloggers.',
    select: 'Decide first whether you need only a reading or also automatic control. An indicator shows the value; a controller has a relay and can act on it. Match the sensor to the temperature and the water condition.',
    guides: [['tds-meter-vs-conductivity-meter', 'TDS vs conductivity'], ['sensor-calibration-kaise-karein', 'How to calibrate sensors'], ['ph-sensor-life-kab-badlein', 'pH sensor life'], ['etp-ke-liye-special-sensor-kyun', 'Why ETP needs special sensors']]
  }],
  [/pressure & level switch|level switch|pressure switch/, {
    apps: ['Dry run protection on RO high pressure pumps', 'Tank level control', 'High pressure cut-off on membrane housings', 'Pump start and stop automation'],
    compat: 'Two-wire connection to any RO or filtration control panel. Low pressure 0.5 to 5 kg, high pressure 2 to 25 kg.',
    select: 'Fit a low pressure switch on the pump suction and a high pressure switch on the discharge. NXT metal-body versions allow the set point to be adjusted in the field.',
    guides: [['dry-run-protection-kya-hai', 'Dry run protection'], ['pump-baar-baar-trip-ho-raha-hai', 'Why the pump keeps tripping']]
  }],
  [/pressure gauge/, {
    apps: ['Before and after cartridge filters', 'Across membrane housings', 'Pump discharge pressure', 'Media filter backwash monitoring'],
    compat: 'Bottom or back entry, 1/4 and 3/8 connections. Glycerine filled versions suit lines with pump vibration.',
    select: 'Choose a range where your normal pressure sits near mid-scale. Pre-treatment lines usually need 0 to 7 kg; RO membrane feed needs 0 to 25 kg.',
    guides: [['pressure-gauge-kahan-lagayein', 'Where to fit pressure gauges'], ['cartridge-kitne-din-mein-badlein', 'When to change a cartridge']]
  }],
  [/test kit/, {
    apps: ['Daily feed hardness check on softeners', 'Boiler feed water testing', 'SDI measurement before RO design', 'Routine plant log readings'],
    compat: 'No power or instrument needed. Refill reagents and SDI papers available separately.',
    select: 'A hardness kit is the single most useful daily test on any softener. An SDI kit is more relevant than turbidity when designing RO pre-treatment.',
    guides: [['water-testing-kya-karayein', 'Which water tests you need'], ['softener-not-working-troubleshooting', 'Softener troubleshooting']]
  }],
  [/cartridge housing/, {
    apps: ['Final filtration before RO membranes', 'Point-of-use and process filtration', 'Chemical and dosing line filtration', 'Pre-filtration on softeners and plants'],
    compat: 'Takes standard 10, 20 and 30 inch cartridges in slim and jumbo diameters. 15NB to 40NB connections.',
    select: 'Size on flow, not plant output. Always take the air release version. Choose SS304 where pressure is higher, water is hot, or the plant runs continuously.',
    guides: [['cartridge-housing-size-guide', 'Housing size guide'], ['ss304-housing-kab-zaroori', 'When SS304 is necessary'], ['housing-se-leakage-o-ring', 'Fixing housing leaks']]
  }],
  [/disc & screen|disc filter|screen filter/, {
    apps: ['Ahead of cartridge filters to cut consumption', 'Borewell water with sand', 'Cooling tower side stream filtration', 'Irrigation and garden lines'],
    compat: 'Y type up to 1.5 inch, T type from 2 inch upward. Fits directly in line, no housing needed.',
    select: 'Use a screen filter for sand and coarse particles; a disc filter where there is algae or organic matter. Both are washed and reused, so there is no recurring cost.',
    guides: [['disc-vs-screen-filter-kaunsa-lein', 'Disc vs screen filter'], ['cartridge-filter-kitne-micron-lagayein', 'Choosing the micron rating']]
  }],
  [/bag filter|filters bag|filter bag/, {
    apps: ['Very dirty borewell and river water', 'ETP and STP filter feed', 'Pre-filtration ahead of cartridges', 'Cooling tower side stream'],
    compat: 'Fits PP and SS304 bag housings. Available 5 to 100 micron in several sizes.',
    select: 'Use a bag filter where cartridges are choking weekly. Fit 25 to 50 micron ahead of a 5 micron cartridge; the cartridge then lasts far longer.',
    guides: [['bag-filter-kab-behtar-hai', 'When a bag filter is better'], ['cartridge-filter-kitne-micron-lagayein', 'Micron selection']]
  }],
  [/cartridge|gopani|clarywound|ro protect/, {
    apps: ['Final protection before RO membranes', 'Sediment removal on borewell water', 'Polishing after media filters', 'Process and drinking water lines'],
    compat: 'Standard lengths fit common housings. Slim and jumbo diameters available.',
    select: '5 micron is the standard before RO. On dirty water fit 20 micron first and 5 micron after. Change on pressure drop, not on a guess.',
    guides: [['cartridge-filter-kitne-micron-lagayein', 'What micron to use'], ['pp-spun-vs-string-wound-vs-pleated', 'PP spun vs string wound vs pleated'], ['cartridge-kitne-din-mein-badlein', 'When to change it']]
  }],
  [/frp vessel|pentair|qflo/, {
    apps: ['Water softeners', 'Multigrade and sand filters', 'Activated carbon filters', 'DM and iron removal plants'],
    compat: 'Fits standard top and side mount multiport valves. Needs a distribution system and graded media.',
    select: 'Work out the media volume you need first, then take the smallest vessel that holds it, keeping media under about 60 percent so backwash works. Check flow as well as volume.',
    guides: [['frp-vessel-size-chart', 'FRP vessel size chart'], ['vessel-media-freeboard-rule', 'Media loading and freeboard'], ['top-mount-vs-side-mount-vessel', 'Top vs side mount']]
  }],
  [/distribution system|diffuser/, {
    apps: ['Inside softener and filter vessels', 'ETP and STP aeration tanks', 'Even flow distribution across media beds', 'Backwash water distribution'],
    compat: 'Sized to vessel diameter and service flow. Hub and lateral systems for larger vessels.',
    select: 'Choose on vessel size and flow together. An undersized distributor causes channelling, so the vessel treats far less water than it should.',
    guides: [['distribution-system-hub-lateral', 'Distribution system guide'], ['vessel-media-freeboard-rule', 'Media loading guide']]
  }],
  [/multiport|mpv/, {
    apps: ['Softener service and regeneration', 'Sand and carbon filter backwash', 'Multigrade filter operation', 'Automatic plant sequencing with EVOLVE'],
    compat: 'Filter and softener versions are not interchangeable. Must match the vessel mounting, top or side. 20NB to 65NB.',
    select: 'Decide four things: filter or softener, top or side mount, NB size from your flow, and manual or automatic. A filter valve cannot regenerate a softener.',
    guides: [['mpv-kaise-chunein', 'How to select a multiport valve'], ['mpv-code-samajhna', 'Understanding MPV codes'], ['manual-vs-automatic-mpv', 'Manual vs automatic']]
  }],
  [/membrane housing|pipe joint|coupling/, {
    apps: ['Holding RO membrane elements', 'Multi-element RO skids', 'Membrane replacement on existing plants'],
    compat: 'Takes standard 4040 and 8040 elements. Supplied with O-rings and end connections.',
    select: 'Choose a pressure rating comfortably above your operating pressure. Allow clear space at one end equal to the vessel length so elements can be withdrawn.',
    guides: [['ro-membrane-housing-pressure-rating', 'Housing pressure rating'], ['ro-membrane-4040-vs-8040', '4040 vs 8040']]
  }],
  [/membrane/, {
    apps: ['RO plants for drinking and process water', 'Boiler feed water treatment', 'Packaged drinking water', 'UF pre-treatment and tertiary reuse'],
    compat: 'Standard element sizes fit existing housings. Needs antiscalant dosing and chlorine removal upstream.',
    select: 'Choose the element size and count from your plant capacity and feed TDS. Life depends far more on pre-treatment and dosing than on the brand.',
    guides: [['ro-membrane-4040-vs-8040', 'Membrane sizing'], ['membrane-life-kaise-badhayein', 'How to extend membrane life'], ['ro-membrane-kab-badlein', 'When to replace it'], ['membrane-cip-cleaning', 'CIP cleaning']]
  }],
  [/soft[ei]n/, {
    apps: ['Boiler feed water pre-treatment', 'Hotels, hospitals and housing societies', 'Laundry and process water', 'Protecting geysers, fittings and RO membranes'],
    compat: 'Needs a brine tank with a brine director and a supply of clean softener salt.',
    select: 'Size from your water hardness, daily consumption and how often you are willing to regenerate. Check the service flow limit as well as the resin volume.',
    guides: [['softener-sizing-hardness-resin', 'Softener sizing'], ['softener-regeneration-process', 'Regeneration explained'], ['hard-water-nuksan', 'What hard water costs you']]
  }],
  [/multigrade|sand filter/, {
    apps: ['Turbidity removal ahead of RO', 'Borewell water with silt and sand', 'Pre-treatment for softeners', 'Tertiary filtration in ETP and STP'],
    compat: 'FRP vessel with graded media and a filter multiport valve. Needs a drain able to take backwash flow.',
    select: 'Size on flow and inlet turbidity. Above about 5 NTU a media filter is needed before cartridges, otherwise cartridge cost becomes very high.',
    guides: [['turbidity-meter-ntu-kitna-hona-chahiye', 'Turbidity and NTU levels'], ['ro-plant-pretreatment-design', 'Pre-treatment design']]
  }],
  [/resin/, {
    apps: ['Water softeners (cation resin, sodium form)', 'DM plants (cation and anion beds)', 'Mixed-bed polishing after RO or DM', 'Replacement of exhausted resin in existing vessels'],
    compat: 'Loaded into an FRP or MS vessel with a distribution system and an automatic or manual valve. Needs salt (softener) or acid/caustic (DM) for regeneration.',
    select: 'Choose the resin type from the job (softening, DM cation, DM anion, mixed bed) and the quantity from vessel size and treated water per cycle. Send us your water analysis and vessel size.',
    guides: [['softener-sizing-hardness-resin', 'Softener sizing'], ['softener-regeneration-process', 'Regeneration explained']]
  }],
  [/chemical|antiscalant|carbon/, {
    apps: ['RO membrane scale and fouling control', 'Boiler scale and corrosion protection', 'Cooling tower biocide and inhibitor programmes', 'CIP cleaning of membranes'],
    compat: 'Dosed with a metering pump into the feed line. Keep each chemical in its own tank with its own pump.',
    select: 'Dose on feed flow, not plant output. Match the product to your water analysis; send us the analysis and we will confirm the dosage.',
    guides: [['ro-antiscalant-kya-karta-hai', 'What antiscalant does'], ['antiscalant-dosing-calculation', 'Dosing calculation'], ['cip-acidic-vs-alkaline', 'Acidic vs alkaline CIP']]
  }],
  [/industrial ro plant|ro plant\b/, {
    apps: ['Drinking water for offices, schools and hostels', 'Hotels, hospitals and housing societies', 'Packaged drinking water units', 'Industrial process and boiler feed water'],
    compat: 'Supplied as a complete skid. Needs raw water storage able to supply the feed flow, a drain for reject, and the stated power supply.',
    select: 'Size from daily requirement divided by running hours, then work back through recovery to the feed flow. Check your borewell can actually deliver that feed flow.',
    guides: [['ro-plant-capacity-kaise-nikalein', 'RO plant sizing'], ['ro-plant-pretreatment-design', 'Pre-treatment design'], ['ro-recovery-reject-water', 'Recovery and reject water']]
  }],
  [/dm plant/, {
    apps: ['High pressure boiler feed water', 'Pharmaceutical and laboratory water', 'Battery and electronics rinsing', 'Polishing after RO'],
    compat: 'Needs acid and alkali for regeneration, with safe storage and effluent neutralisation.',
    select: 'DM running cost rises with feed TDS, so RO followed by DM is usually far cheaper than DM alone. Decide from the outlet conductivity your process actually requires.',
    guides: [['dm-plant-vs-ro-plant', 'DM vs RO'], ['tds-meter-vs-conductivity-meter', 'Conductivity monitoring']]
  }],
  [/uf plant/, {
    apps: ['RO pre-treatment on river and surface water', 'Housing societies and institutions', 'STP tertiary treatment and reuse', 'Bacteria and turbidity removal'],
    compat: 'Needs a controller for automatic backwash, a drain, and feed water within the stated turbidity.',
    select: 'UF removes turbidity and bacteria but not dissolved salts. If the TDS also needs reducing, use UF ahead of an RO rather than instead of it.',
    guides: [['uf-vs-ro-membrane', 'UF vs RO'], ['uf-plant-backwash-cycle', 'UF backwash and operation']]
  }],
  [/etp plant|stp plant/, {
    apps: ['Industrial effluent treatment', 'Housing society and hotel sewage', 'Hospitals, malls and institutions', 'Treated water reuse for gardening and flushing'],
    compat: 'Needs civil tanks or a prefab skid, power for blowers and pumps, and pH and DO monitoring to run properly.',
    select: 'Size on KLD and inlet BOD/COD. MBBR and SBR suit limited space; conventional needs more land but is simpler to operate.',
    guides: [['etp-plant-stages-explained', 'ETP stages explained'], ['stp-plant-mbbr-sbr-difference', 'MBBR vs SBR vs conventional'], ['do-meter-etp-mein-kaise-use-karein', 'DO monitoring and power saving']]
  }],
  [/u\.?v\.?|purif/, {
    apps: ['Final disinfection after RO', 'Drinking water polishing', 'STP and reuse water disinfection', 'Borewell water bacteriological safety'],
    compat: 'Fits in line at the stated LPH. Water must be low in turbidity for UV to work, so filtration comes first.',
    select: 'Choose on the flow rate through the unit, not on tank size. UV needs clear water, so fit it after filtration and RO, never before.',
    guides: [['turbidity-meter-ntu-kitna-hona-chahiye', 'Why turbidity matters'], ['chlorine-meter-kab-lagayein', 'UV vs chlorination']]
  }],
  [/solenoid valve/, {
    apps: ['Automatic RO permeate diversion on TDS', 'Water ATM and dispenser taps', 'Automatic flush and drain lines', 'Panel-controlled on-off duty'],
    compat: 'Driven by a relay from a controller or panel. SS304 and brass bodies, 15NB to 50NB.',
    select: 'Size on the line NB and check the pressure rating. Choose the normally-closed or open position so that on power failure water goes where it is safe.',
    guides: [['conductivity-controller-se-ro-reject-control', 'Automatic TDS diversion'], ['ro-plant-control-panel-kaise-chunein', 'Panel selection']]
  }],
  [/water atm|dispenser/, {
    apps: ['Community and society water points', 'RO water shops and vending', 'Schools, factories and bus stands', 'Paid water dispensing with usage records'],
    compat: 'Each tap needs a flow sensor and a solenoid valve. Card, coin and QR options; more taps can be added later.',
    select: 'Choose the payment types you actually need, then count the taps. Every additional tap needs its own flow sensor and solenoid valve.',
    guides: [['conductivity-controller-se-ro-reject-control', 'Keeping dispensed water quality right'], ['ro-plant-capacity-kaise-nikalein', 'Sizing the RO plant behind it']]
  }],
  [/pool light|swimming pool/, {
    apps: ['Swimming pool underwater lighting', 'Fountain and water feature lighting', 'Decorative pond lighting'],
    compat: 'Low-voltage operation with a matching LED driver, supplied separately by wattage.',
    select: 'Choose the wattage from pool size and depth, and the colour from the effect you want. Order the driver to match the wattage.',
    guides: [['orp-kya-hai-cooling-tower-mein', 'Pool water ORP and disinfection'], ['ph-correction-dosing-system', 'Pool pH control']]
  }],
  [/aster products/, {
    apps: ['Pollution board online monitoring (CPCB)', 'Borewell water level monitoring (DWLR)', 'Tank level indication and transmission', 'Remote plant data logging'],
    compat: 'Outputs 4-20mA and RS485. Telemetry versions include SIM and server data hosting for the first year.',
    select: 'Confirm what your pollution board or process actually requires before choosing, since these are specialised instruments with annual hosting costs.',
    guides: [['etp-discharge-norms-monitoring', 'ETP discharge monitoring'], ['sensor-calibration-kaise-karein', 'Sensor calibration']]
  }],
  [/blower/, {
    apps: ['ETP and STP aeration tanks', 'Diffused aeration systems', 'Tank mixing and agitation'],
    compat: 'Supplied with standard accessories ready to install. Pair with disc or tube diffusers sized to the airflow.',
    select: 'Size on airflow and discharge pressure for your tank depth. The blower is the largest power consumer in an ETP, so DO monitoring pays for itself.',
    guides: [['do-meter-etp-mein-kaise-use-karein', 'DO monitoring and blower cost'], ['etp-plant-stages-explained', 'ETP stages']]
  }],
];

function guideFor(cat) {
  const c = String(cat || '').toLowerCase();
  for (const [re, g] of CATEGORY_GUIDE) if (re.test(c)) return g;
  return null;
}

const FEATURE_RULES = [
  [/fruit|vegetable/, ['Hydroxyl-ion technology — no chemicals, only tap water', 'Removes up to 95% pesticide residues and 99% bacteria', '6 modes: fruits & vegetables, grains, meat, seafood, cutlery, timer', 'Detachable generator works in any sink or bowl']],
  /* --- order matters: most specific first --- */

  /* plants */
  [/industrial ro plant|ro plant/, ['Complete skid — pre-treatment, membranes, pump and panel', 'Sized for your feed TDS and daily requirement', 'Low/high pressure cut-off protects the pump and membranes', 'Installation and commissioning support across India']],
  [/dm plant/, ['Produces low-conductivity water for boilers and process use', 'Cation and anion resin beds sized for your inlet TDS', 'Manual regeneration with acid and alkali', 'Ideal as a polishing stage after RO']],
  [/uf plant/, ['Removes turbidity, bacteria and colloids without chemicals', 'Hollow-fibre membranes with automatic backwash', 'Brings SDI below 3 — good RO pre-treatment', '90–95% water recovery, very little reject']],
  [/etp plant|stp plant/, ['Designed to meet pollution board discharge norms', 'Biological treatment with diffused aeration', 'Tertiary filtration and disinfection included', 'Treated water suitable for gardening and flushing']],

  /* pumps and dosing */
  [/dosing vessel|lldpe/, ['Food-grade LLDPE — safe with antiscalant, SMBS and acid', 'Moulded in one piece, no joints to leak', 'Graduated body for easy solution make-up', 'Fits standard dosing pump suction assemblies']],
  [/dosing|edose|metering pump/, ['Adjustable stroke for precise chemical dosing', 'Chemical-resistant wetted parts (PP / PVDF options)', 'Protects membranes from scale and biofouling', 'Suitable for antiscalant, chlorine and pH correction']],

  /* instruments — split from controllers */
  [/test kit/, ['Simple drop-count method — results in minutes', 'No power or calibration needed', 'Essential for softener and boiler feed checks', 'Refill reagents available separately']],
  [/pressure gauge/, ['Shows filter choking before flow drops', 'Glycerine-filled options damp pump vibration', 'Standard bottom or back entry connections', 'Stainless internals for water treatment duty']],
  [/pressure & level switch|level switch|pressure switch/, ['Stops the pump on low or high pressure', 'Protects membranes and pump from dry running', 'Adjustable set point on NXT models', 'Simple two-wire panel connection']],
  [/instrument|meter|sensor|indicator|transmitter|datalogger/, ['Continuous reading — catch problems before they cost you', 'Field-replaceable sensor keeps running cost low', 'Relay and 4-20mA / RS485 output options', 'Fittings supplied for easy in-line mounting']],

  /* controllers / panels */
  [/controller|astero|panel/, ['Automatic pump protection against dry run', 'Clear display for quick operator checks', 'Reduces manual supervision and downtime', 'Panel-mount design for RO, UF and ETP plants']],

  /* flow */
  [/rotameter|flow ?meter|electromagnetic/, ['Direct in-line flow reading — no power needed on basic rotameters', 'Corrosion-resistant body suited to treated and raw water lines', 'Helps you spot fouling or leakage before it damages the plant', 'Standard NB end connections for easy retrofit']],

  /* valves */
  [/solenoid valve/, ['Opens and closes automatically on a panel signal', 'SS304 and brass bodies for water treatment lines', 'Normally-closed operation fails safe on power loss', 'Available from 15NB to 50NB']],
  [/mpv accessor|multiport valve accessor|brine director|brine switch|vaccum breaker|vacuum breaker/, ['Genuine spares for Initiative Engineering multiport valves', 'Correct fit — no leakage or thread damage', 'Brine directors, switches, adaptors and air release valves', 'Keeps softener regeneration working as designed']],
  [/multiport|mpv/, ['Single-handle control of service, backwash and rinse', 'Available in filter and softener configurations', 'Top and side-mount options for different vessels', 'Durable body for continuous plant duty']],

  /* vessels and internals */
  [/distribution system|diffuser/, ['Spreads flow evenly so the whole media bed works', 'Prevents channelling and media loss', 'Sized to vessel diameter and service flow', 'Corrosion-free construction for long life']],
  [/frp vessel|pentair|qflo/, ['Corrosion-free FRP construction — no rusting like MS tanks', 'Rated for continuous working pressure', 'Fits standard top or side-mount multiport valves', 'Long service life with minimal maintenance']],
  [/multigrade|sand filter|media filter/, ['Removes turbidity, silt and suspended solids', 'Graded media bed with backwash and rinse', 'Protects cartridges, membranes and softener resin', 'Sized on flow and inlet turbidity']],

  /* membranes and housings */
  [/u\.?f\.? membrane|uf membrane|everflow/, ['Removes turbidity, bacteria and colloids — not dissolved salts', 'Hollow-fibre construction withstands repeated backwash', 'Brings SDI below 3 for RO pre-treatment', 'Replacement modules for existing UF skids']],
  [/membrane housing|pipe joint|coupling|end cap/, ['Rated for RO working pressure with margin', 'Takes standard 4040 and 8040 elements', 'Supplied with O-rings and end connections', 'Corrosion-free construction for long service']],
  [/membrane/, ['High salt rejection for consistent permeate quality', 'Standard element size — fits existing housings', 'Long life when antiscalant dosing is maintained', 'Genuine sourcing with brand traceability']],

  /* filters */
  [/cartridge housing/, ['Holds standard 10, 20 and 30 inch cartridges', 'Air release valve makes cartridge changes easy', 'PP and SS304 options for pressure and temperature', 'Standard NB inlet and outlet connections']],
  [/disc & screen|disc filter|screen filter/, ['Washable and reusable — no recurring cartridge cost', 'Stops sand and coarse particles before the cartridges', 'Y and T type bodies from 3/4 inch to 3 inch', 'Cuts cartridge consumption noticeably']],
  [/bag filter|filters bag|filter bag/, ['Holds far more dirt than a cartridge of the same size', 'Quick to change — lift out and replace the bag', 'Available from 5 to 100 micron', 'Ideal ahead of cartridges on dirty water']],
  [/cartridge|gopani|clarywound|ro protect/, ['Protects RO membranes and pumps from sediment', 'Available in multiple micron ratings', 'Standard length — fits common housings', 'Economical, easy scheduled replacement']],

  /* softener */
  [/soft[ei]n/, ['Removes calcium and magnesium hardness', 'Stops scale in pipes, geysers and boilers', 'Automatic or manual regeneration options', 'Extends the life of downstream equipment']],

  /* chemicals and media */
  [/chemical|antiscalant|resin|carbon/, ['Formulated for Indian feed-water conditions', 'Protects membranes and equipment from scale and fouling', 'Economical dosing rates', 'Technical dosage support on request']],

  /* uv */
  [/u\.?v\.?|purif/, ['Chemical-free disinfection — no taste or odour change', 'Effective against bacteria and viruses', 'Low power consumption, continuous operation', 'Simple lamp replacement schedule']],

  /* misc */
  [/blower/, ['Supplies diffused air to the aeration tank', 'Twin lobe design for steady low-pressure air', 'Dynamically balanced rotors for long bearing life', 'Supplied ready to install with standard accessories']],
  [/water atm|dispenser/, ['Card, coin and QR dispensing options', 'Flow sensor and solenoid valve on every tap', 'Suits community and society water points', 'Expandable — add taps as demand grows']],
  [/pool light|swimming pool/, ['Sealed for continuous underwater use', 'Low-voltage LED — safe and economical', 'Cool white, warm white and RGB options', 'Driver supplied to match the wattage']],
];
function featuresFor(category) {
  const c = String(category || '').toLowerCase();
  for (const [re, list] of FEATURE_RULES) if (re.test(c)) return list;
  return ['Genuine, tested product — no local duplicates', 'Supplied with a valid GST invoice', 'Pan-India dispatch with tracking', 'Technical support on selection and installation'];
}
/* FAQ — SEO ke liye sabse zyada faydemand (Google me accordion dikhta hai) */
function faqsFor(p, blurb) {
  const nm = p.n;
  const f = [
    [`What is the price of ${nm}?`, p.p > 0
      ? `The current price is ${rupee(p.p)} plus ${gstOf(p)}% GST (${rupee(inclGst(p))} including GST), ex-Faridabad.` +
        (p.ship != null ? ` Courier charge is ${rupee(p.ship)} plus GST.` : ` Freight is extra at actual.`) +
        ` You can order it online on WTPESTORE or confirm on WhatsApp at 9899193589.`
      : `The price for this item is quoted on request as rates vary with specification and quantity. Send us the required size and quantity on WhatsApp at 9899193589 and our team will share a GST quotation the same working day.`],
    [`Is a GST invoice provided for ${nm}?`,
      `Yes. Every order is billed with a valid GST invoice under GSTIN 06DMUPS2289L1ZZ from Aqua Filtration System, Faridabad, so you can claim input credit where applicable.`],
    [`Do you deliver ${blurb.label} across India?`,
      `Yes. We dispatch pan-India through reputed courier and transport partners with tracking. Delivery time depends on your location and current stock — confirm on WhatsApp before ordering.`],
    [`How do I choose the right ${blurb.label.toLowerCase()} for my plant?`,
      `Share your water source, required capacity in LPH and the line or vessel size with our team. We will recommend the correct model, or you can use the free plant calculators on our website for a quick estimate.`]
  ];
  const _sr = (specRowsFromSpec(p.spec).length ? specRowsFromSpec(p.spec) : specFromName(p.n)).slice(0, 8);
  if (_sr.length) f.splice(1, 0, [`What are the specifications of ${nm}?`,
    _sr.map(([k, v]) => `${k}: ${v}`).join('; ') + '. Full details are in the specification table on this page.']);
  if (p.p > 0 && p.ship != null) f.push([`How soon is ${nm} dispatched?`,
    `It is usually dispatched from Faridabad within ${p.disp == null ? 3 : p.disp} working day(s) after payment. Delivery normally takes 2 to 7 working days depending on your location.`]);
  const own = /^(wtpestore|afs|zero\s*scale)$/i.test(String(p.make || '').trim());
  if (own) f.splice(1, 0, [`Who supplies ${nm}?`, `It is supplied by Aqua Filtration System, Faridabad, which runs WTPESTORE and has worked in water treatment since 2017. You can call +91 99106 46957 for technical help before and after you buy.`]);
  else if (p.make) f.splice(1, 0, [`Is this a genuine ${p.make} product?`,
    `Yes. We supply only authentic ${p.make} products sourced through proper channels — no local duplicates or refurbished units.`]);
  return f;
}

/* ---------- duplicate-naam detector ----------
   Sheet me kai products ka naam bilkul ek jaisa hota hai (jaise "5/10 micron" 5 baar).
   Aise products ka slug bhi ek hi banta hai, isliye unke page ek doosre ko mita dete the.

   Alag page banana bhi theek nahi hoga — kyunki 5 page jinme sirf price ka farq hai,
   Google ke liye "thin/duplicate content" hain aur wo poore site ko neeche kheenchte hain.
   ("5/10 micron" jaise naam par koi search bhi nahi karta.)

   Isliye: aise products ka static page NAHI banta. Wo apni category page par dikhte hain,
   aur unka link wahin jaata hai. Sheet me naam unique karte hi page apne aap ban jayega.
*/
/* ---------------------------------------------------------------
   NAME_FIXES - straight typo corrections applied to the Sheet name
   before anything else. Key = exact name in the Sheet.
--------------------------------------------------------------- */
const NAME_FIXES = {
  'RO PLANNT 3000 LPH': 'RO PLANT 3000 LPH',
  'PP WITH BAG FLITER': 'PP WITH BAG FILTER',
  'EDOSE NEO PRO 10LPH PVDF WITH LEVEL SWITCH (10LPH at 4 kg/cm2)': 'EDOSE NEO PRO 10LPH PVDF WITH LEVEL SWITCH (10LPH at 4 kg/cm2)',
};

/* words that carry no meaning when building a disambiguating suffix */
const CAT_STOP = new Set(['and','the','for','with','of','systems','system','filters','filter',
  'cartridges','cartridge','valves','valve','vessels','vessel','pumps','pump','meters','meter',
  'instruments','instrument','products','product','plant','kits','kit','accessories','accessory',
  'engineering','initiative','zero','scale','type','types','o','r','u','f','p','c']);

function catToken(cat) {
  return String(cat || '')
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(w => w && !CAT_STOP.has(w.toLowerCase()))
    .slice(0, 3)
    .join(' ')
    .trim();
}

function specToken(spec) {
  const t = String(spec || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  /* prefer a volume / size / capacity looking fragment */
  const m = t.match(/\b\d[\d.,]*\s*(?:litre|liter|l\b|kg|mm|inch|"|lph|kld|m3|micron)\b[^,|]*/i);
  if (m) return m[0].trim().slice(0, 28);
  return t.split(/[|,\n]/)[0].trim().slice(0, 28);
}

function normName(n) { return String(n || '').toLowerCase().replace(/\s+/g, ' ').trim(); }


/* ---------------------------------------------------------------
   prettyName - CAPITAL LETTER wale Sheet naam ko professional
   Title Case mein dikhata hai (page title, H1, Google feed).
   URL (slug) aur Merchant Center ID NAHI badalte - Sheet bhi nahi.
--------------------------------------------------------------- */
const PN_KEEP=new Set('DWLR AWS EM CT PO TB DL CL FT TI CI UT LT PT CO2 H2SO4 NB LPH LPM RO UV UF DM ETP STP SBR MBBR PP PVC UPVC CPVC PVDF PTFE ABS FRP SS MS CI HP KW KLD ORP DO TDS SDI MPV NXT RM WTP NG BWS PLC HMI RS485 USB SIM LED RGB DOE SOE GI HDPE LLDPE EPDM NBR IV BOD COD TSS CPCB ATC CIP FTM STM FSM SSM SA11 SA13 1MP 3MP UK ISO PN IP AC DC VFD GSM GPRS ASTM IS SMBS NC NO TP CP RWP HPP ET'.split(' '));
const PN_BR=[['ASTERO','Aster Astero'],['ASTER','Aster'],['EDOSE','E-Dose'],['EMBARK','Embark'],['EVEREST','Everest'],['INITIATIVE','Initiative'],['GOPANI','Gopani'],['PENTAIR','Pentair'],['ALFA','Alfa'],['EUREKA','Eureka Forbes'],['QFLO','QFLO'],['ZEROSCALE','ZeroScale'],['ZERO SCALE','ZeroScale']];
const PN_SLASH={'I/O':'I/O','B/B':'B/B','A/R':'A/R','O/P':'O/P','M3/HR':'m3/hr','KG/CM2':'kg/cm2','TP/CP':'TP/CP','W/O':'Without'};
function word(w){
  const W=w.toUpperCase().replace(/[(),]/g,'');
  for(const k in PN_SLASH){if(W===k){return w.replace(new RegExp(k.replace('/','\\/'),'i'),PN_SLASH[k])}}
  if(/^[A-Za-z]{1,4}(-[A-Za-z0-9]+)*-\d/.test(w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g,''))&&w===w.toUpperCase())return w;
  if(/[\/,\-]/.test(w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g,''))){return w.split(/([\/,\-])/).map(x=>/^[\/,\-]$/.test(x)||!x?x:word1(x)).join('').replace(/(\D),(?=\S)/g,'$1, ')}
  return word1(w)}
function word1(w){
  if(!/[A-Za-z]/.test(w))return w;
  const core=w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g,'');
  const pre=w.slice(0,w.indexOf(core)), post=w.slice(w.indexOf(core)+core.length);
  const U=core.toUpperCase();
  let out;
  const isCaps = core===U && /[A-Z]{2,}/.test(core);
  if(!isCaps && !PN_KEEP.has(U) && !/^\d/.test(core) && !/^(PH|MA|KGS?|MM|MTRS?|ML)$/i.test(core)) return w;
  if(PN_KEEP.has(U))out=U;
  else if(/^PH$/i.test(core))out='pH';
  else if(/^\d+MA$/i.test(core))out=core.replace(/MA$/i,'mA');
  else if(/^\d+MTRS?$/i.test(core))out=core.replace(/MTRS?$/i,' m');
  else if(/^\d+PHASE$/i.test(core))out=core.replace(/PHASE$/i,' Phase');
  else if(/^[A-Z]{2,3}$/.test(core)&&!/^(TOP|BIG|AIR|DRY|WET|NEW|OLD|BAG|ONE|TWO|PER|MAX|MIN|OUT|LOW|ROW|DIA|END|CUT|SET|KIT|USE|FIT|AND|FOR|THE|WITH|ALL|BOX|CAP|LID|HOT|RED|TEE|PIN|BUY|SUN|ICE|OIL|GAS|NET|ARM|BAR|HUB|TO|IN|ON|AT|BY|OR|OF|AS|IS|UP|NOT|BED|MIX|VAN|FAN|POT|CAN|LOG|DOT|ETC|TAP|ADD|NEO|DEG|REG|PRO|BOX|MAX)$/.test(core))out=core;
  else if(/^MA$/i.test(core))out='mA';
  else if(/^(KG|KGS)$/i.test(core))out='kg';
  else if(/^KG\/CM2$/i.test(core))out='kg/cm2';
  else if(/^(MM|MTR|MTRS|ML)$/i.test(core))out=({MM:'mm',MTR:'m',MTRS:'m',ML:'ml'})[U];
  else if(/^\d+(NB|LPH|HP|MM|KLD|W|V)$/i.test(core))out=core.replace(/(nb|lph|hp|kld)$/i,m=>m.toUpperCase()).replace(/mm$/i,' mm').replace(/(\d)w$/i,'$1 W').replace(/(\d)v$/i,'$1 V');
  else if(/\d/.test(core)&&/[A-Za-z]/.test(core))out=U;            // model codes F1200ES, CT650
  else if(/^(AND|WITH|FOR|OF|TO|IN|ON|AT|BY|OR|THE|A)$/.test(U))out=U.toLowerCase();
  else out=U[0]+U.slice(1).toLowerCase();
  return pre+out+post;
}
function prettyName(name,make,cat){
  const letters=(name.match(/[A-Za-z]/g)||[]).length, up=(name.match(/[A-Z]/g)||[]).length;
  if(letters<3)return name;
  const mostlyCaps = up >= 0.5*letters;
  let n=name.replace(/L\.E\.D\./gi,'LED').replace(/S\.D\.I\./gi,'SDI').replace(/D\.O\./g,'DO').replace(/E\.T\.P\./gi,'ETP').replace(/U\.V\./gi,'UV').replace(/R\.O\./gi,'RO').replace(/I\.V\./gi,'IV').replace(/–/g,'-');
  n=n.split(/(\s+)/).map(w=>/\s/.test(w)?w:word(w)).join('');
  n=n.replace(/^([a-oq-z])/,c=>c.toUpperCase()).replace(/\bwith\b/,'With').replace(/\s+/g,' ').trim();
  // brand prefix
  const mk=String(make||'').trim().toUpperCase();
  const b=PN_BR.find(([k])=>mk.startsWith(k))||PN_BR.find(([k])=>String(cat||'').toUpperCase().startsWith(k));
  n=n.replace(/^Edose\b/,'E-Dose').replace(/\bEdose\b/g,'E-Dose');
  if(mostlyCaps&&b&&!n.toLowerCase().replace(/-/g,'').includes(b[1].toLowerCase().replace(/-/g,'').split(' ').pop()))n=b[1]+' '+n;
  n=n.replace(/\bAntiscalent\b/g,'Antiscalant').replace(/\bPlannt\b/g,'Plant').replace(/\bSenssit\b/g,'Sensit').replace(/\bGylcerine\b/g,'Glycerine').replace(/\bSoftner\b/g,'Softener').replace(/\bFliter\b/g,'Filter').replace(/\bSilicon\b/g,'Silicone').replace(/\bE[jJ][rR][eE][cC][tT][oO][rR]\b/g,'Ejector').replace(/\bQr\b/g,'QR').replace(/\bFt 650\b/g,'FT 650').replace(/\bDl 650\b/g,'DL 650').replace(/\bEm (\d)/g,'EM $1').replace(/\bP\.o\.r\./g,'P.O.R.').replace(/\b(\d+)KGS?\b/gi,'$1 kg').replace(/\b(\d+(?:\.\d+)?)([YT]) Type/g,'$1 Inch $2 Type').replace(/\b(\d+)(LPH)\b/g,'$1 LPH').replace(/\b(\d+(?:\.\d+)?)HP\b/g,'$1 HP').replace(/\bSIZE:/g,'Size: ').replace(/(\d)HX(\d)/g,'$1H x $2').replace(/(\d)V\)/g,'$1V)').replace(/3PH\b/g,'3Ph').replace(/1PH\b/g,'1Ph').replace(/\s+/g,' ');
  return n;
}

/* ---------------------------------------------------------------
   autoUniqueNames
   The product NAME decides the URL slug, so names must be unique
   across the whole catalogue. Rather than asking the Sheet to be
   perfect, we disambiguate here:
     typo fix -> model -> category words -> spec fragment
   Anything still colliding after that is left excluded and listed
   in seo-rename-list.txt for a human to sort out.
--------------------------------------------------------------- */
function markDuplicateNames(P) {
  /* 0. typo corrections */
  P.forEach(p => {
    const fix = NAME_FIXES[String(p.n).trim()];
    if (fix && fix !== p.n) { p.nOrig = p.n; p.n = fix; }
  });
  /* 0b. spelling galti + "M U L T I" jaise faasle wale akshar */
  P.forEach(p => {
    let n = String(p.n).replace(/\b(?:[A-Za-z] ){3,}[A-Za-z]\b/g, w => w.replace(/ /g, ''));
    TYPO_FIXES.forEach(([re, to]) => { n = n.replace(re, to); });
    n = n.replace(/\s+/g, ' ').trim();
    if (n !== p.n) { if (!p.nOrig) p.nOrig = p.n; p.n = n; }
  });
  /* 0c. adhoora naam ("25NB", "5 micron x 10''") -> "Category + naam" */
  P.forEach(p => {
    if (!p.c || p.c === 'General' || !isGenericName(p.n)) return;
    if (!p.nOrig) p.nOrig = p.n;
    p.n = titleCaseCat(p.c) + ' ' + p.n;
  });

  /* catalogue table headings leak in as "[VESSEL MODEL]" etc.
     Drop them - but never if that would collide with a name that is
     already fine, and never if it leaves nothing to identify the row. */
  const existing = new Set(P.map(p => normName(p.n)));
  P.forEach(p => {
    const stripped = String(p.n).replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (!stripped || stripped === p.n || stripped.length < 3) return;
    if (existing.has(normName(stripped))) return;      /* would clash - leave as is */
    if (!p.model && !p.spec) return;                   /* nothing left to re-identify it */
    if (!p.nOrig) p.nOrig = p.n;
    p.n = stripped;
  });

  const groupsOf = () => {
    const m = {};
    P.forEach(p => { const k = normName(p.n); (m[k] = m[k] || []).push(p); });
    return m;
  };

  /* --- helpers: keep only what actually differs inside a clashing group --- */
  const tok = v => String(v || '').split(/[\s\-_/]+/).filter(Boolean);
  function distinctive(values) {
    /* strip the tokens every value shares at the start and at the end */
    const lists = values.map(tok);
    if (lists.some(l => !l.length)) return values.map(v => String(v || '').trim());
    let head = 0;
    const minLen = Math.min(...lists.map(l => l.length));
    while (head < minLen - 1 &&
           lists.every(l => l[head].toLowerCase() === lists[0][head].toLowerCase())) head++;
    let tail = 0;
    while (tail < minLen - head - 1 &&
           lists.every(l => l[l.length - 1 - tail].toLowerCase() ===
                            lists[0][lists[0].length - 1 - tail].toLowerCase())) tail++;
    return lists.map(l => l.slice(head, l.length - tail).join(' ').trim().slice(0, 30));
  }

  /* 1..3 - progressively add a suffix, only inside groups that still clash */
  const steps = [
    rows => distinctive(rows.map(p => p.model || '')),
    rows => rows.map(p => catToken(p.c)),
    rows => distinctive(rows.map(p => specToken(p.spec) || '')),
  ];

  for (const pick of steps) {
    const g = groupsOf();
    Object.keys(g).forEach(k => {
      const rows = g[k];
      if (rows.length < 2) return;
      const suffixes = pick(rows);
      const distinctSet = new Set(suffixes.filter(Boolean).map(x => x.toLowerCase()));
      /* only useful if it actually separates the rows */
      if (distinctSet.size < 2) return;
      rows.forEach((p, i) => {
        const sfx = (suffixes[i] || '').trim();
        if (!sfx) return;
        if (normName(p.n).includes(normName(sfx))) return;
        p.nAuto = true;
        p.n = p.n.trim() + ' ' + sfx;
      });
    });
  }

  /* whatever still collides is excluded, as before */
  const dupGroups = [];
  const g = groupsOf();
  Object.keys(g).forEach(k => {
    if (g[k].length > 1) {
      g[k].forEach(p => { p.dupName = true; });
      dupGroups.push(g[k]);
    }
  });

  const renamed = P.filter(p => p.nAuto).length;
  const fixed = P.filter(p => p.nOrig).length;
  if (fixed) console.log('name typos fixed: ' + fixed);
  if (renamed) console.log('names auto-disambiguated: ' + renamed);
  return dupGroups;
}

/* ---------- individual product page ---------- */
/* product page se uski price list ka link (Google ke liye andar ke links) */
const PL_CAT_N = {};
function plLink(p) {
  const yr = new Date().getFullYear(), L = PRICE_LISTS.find(x => x.test(p));
  const f = L ? L.file : (PL_CAT_N[p.c] >= 3 ? slug(p.c) + '-price-list.html' : ''), t = L ? L.h : titleCaseCat(p.c) + ' Price List';
  return f && fs.existsSync(f) ? `<p style="background:#f2f6f9;border:1px solid #e2e9ef;border-radius:10px;padding:11px 14px;margin:16px 0">Compare all models and prices: <a href="/${f}"><b>${esc(t)} ${yr}</b></a></p>` : '';
}
function productPage(p, related, blurb) {
  const catSlug = slug(p.c);
  const off = p.mrp && p.mrp > p.p ? Math.round((p.mrp - p.p) * 100 / p.mrp) : 0;
  const priceBlock = p.p > 0
    ? `<div class="pp-price">${off ? `<span class="old">${rupee(inclGst(p, p.mrp))}</span>` : ''}${rupee(inclGst(p))}<small>${priceUnit(p) ? ' per ' + priceUnit(p) : ''} incl. GST</small>${off ? `<span class="off">${off}% OFF</span>` : ''}</div><div style="font-size:13px;color:#565959;margin-top:-4px">${rupee(p.p)}${priceUnit(p) ? ' per ' + priceUnit(p) : ''} + ${gstOf(p)}% GST${p.ship != null ? ` · Courier ${rupee(p.ship)} + GST` : ''}</div>`
    : `<div class="pp-price" style="color:#565959;font-size:16px">Price on request — ask on WhatsApp</div>`;
  const wa = `https://wa.me/919899193589?text=${encodeURIComponent('Hi WTPESTORE, I want a quotation for: ' + p.n + (p.model ? ' (Model ' + p.model + ')' : '') + '. Please share best price.')}`;
  const imgBlock = p.img
    ? `<img class="pp-img" src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy">`
    : `<div class="pp-imgph"><span>${esc(blurb.label)}</span></div>`;

  const specRows = [];
  const autoModel = p.model || extractModel(p.n);
  if (p.make) specRows.push(['Brand', p.make]);
  if (autoModel) specRows.push(['Model', autoModel]);
  if (p.c) specRows.push(['Category', titleCaseCat(p.c)]);
  /* Sheet ki Specification ko rows me todo; na ho to naam ke bracket se nikaalo */
  const parsed = specRowsFromSpec(p.spec);
  if (parsed.length) parsed.forEach(r => specRows.push(r));
  else if (p.spec) specRows.push(['Specification', p.spec]);
  else specFromName(p.n).forEach(r => specRows.push(r));
  specRows.push(['Price basis', p.p > 0 ? `${rupee(p.p)} + GST, ex-Faridabad` : 'On request']);
  specRows.push(['Supplied by', 'Aqua Filtration System, Faridabad · GSTIN 06DMUPS2289L1ZZ']);
  const specTable = `<h2>Specifications</h2><table class="pp-spec"><tbody>${specRows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;

  const feats = featuresFor(p.c);
  const featBlock = `<h2>Key features</h2><ul class="pp-feat">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;

  const faqs = faqsFor(p, blurb);
  const faqBlock = `<h2>Frequently asked questions</h2><div class="pp-faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;

  const pageUrl = SITE + '/products/' + p.slug + '.html';
  const shareBlock = `<div class="pp-share"><span class="lbl">Share this product:</span>
<a class="sh wa" href="https://wa.me/?text=${encodeURIComponent(p.n + ' — ' + pageUrl)}" target="_blank" rel="noopener nofollow">WhatsApp</a>
<a class="sh fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}" target="_blank" rel="noopener nofollow">Facebook</a>
<button class="sh cp" onclick="ppCopy(this)" data-u="${esc(pageUrl)}">Copy link</button></div>`;

  const pdfLink = p.pdf && /^https?:\/\//i.test(p.pdf)
    ? `<p><a class="pp-pdf" href="${esc(p.pdf)}" target="_blank" rel="noopener">${/\.pdf(\?|$)/i.test(p.pdf) ? 'Download catalogue (PDF)' : 'View catalogue'}</a></p>` : '';

  /* --- category-specific content: applications, compatibility, selection, guides --- */
  const G = guideFor(p.c);
  const introBlock = `<p class="pp-intro">${esc(productIntro(p, G))}</p>`;
  const appsBlock = (G && G.apps && G.apps.length)
    ? `<h2>Applications</h2><ul class="pfeat">${G.apps.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const selBlock = (G && (G.select || G.compat))
    ? `<h2>How to choose</h2>${G.select ? `<p>${esc(G.select)}</p>` : ''}${G.compat ? `<p><b>Compatibility:</b> ${esc(G.compat)}</p>` : ''}` : '';
  const guideBlock = (G && G.guides && G.guides.length)
    ? `<h2>Related guides</h2><ul class="pfeat">${G.guides.map(function (x) {
        return `<li><a href="/blog/${x[0]}.html">${esc(x[1])}</a></li>`;
      }).join('')}</ul>` : '';

  const relBlock = related.length
    ? `<h2>Related ${esc(blurb.label)}</h2><div class="pgrid">${related.map(card).join('')}</div>` : '';

  const body = `<nav class="bc"><a href="/">Home</a> › <a href="/products.html#${catSlug}">${esc(titleCaseCat(p.c))}</a> › ${esc(p.n)}</nav>
<div class="pp-sticky"><div class="ps-pr">${p.p > 0 ? rupee(inclGst(p)) + '<small>' + (priceUnit(p) ? ' per ' + priceUnit(p) : '') + ' incl. GST</small>' : '<small>Price on request</small>'}</div>${(p.p > 0 && p.ship != null) ? `<button type="button" class="ps-b ps-atc wtpe-atc" style="display:none" data-k="${esc(p.k || p.n)}" data-m="${esc(p.model || p.c || '')}" data-n="${esc(p.n)}" data-p="${p.p}" data-ship="${p.ship}" data-gst="${p.gst == null ? 18 : p.gst}" data-disp="${p.disp == null ? 3 : p.disp}" data-img="${esc(p.img || '')}" onclick="wtpeAddFromBtn(this)">🛒 Add to Cart</button>` : ''}<a class="ps-b ps-wa" href="${wa}" rel="nofollow">💬 ${p.p > 0 ? 'WhatsApp' : 'Get Quote'}</a></div>
<div class="pp-top">
  ${imgBlock}
  <div class="pp-info">
    <h1>${esc(p.n)}</h1>
    ${autoModel ? `<span class="pp-model">Model: ${esc(autoModel)}</span>` : ''}
    ${priceBlock}
    <p class="pp-avail">${p.p > 0 ? `Dispatch in about ${p.disp == null ? 3 : p.disp} days · Delivery across India · GST invoice` : 'Delivery across India · GST invoice'}</p>
    <p class="pp-trust">✔ Aqua Filtration System, Faridabad — since 2017 · GSTIN 06DMUPS2289L1ZZ${/eureka|aquaguard/i.test((p.make || '') + ' ' + p.n + ' ' + (p.c || '')) ? ' · Authorised Eureka Forbes dealer' : ''}<br>⭐ <a href="https://www.google.com/maps/place/?q=place_id:ChIJWZKL-wnnDDkRA9yC2mE7Zhs" target="_blank" rel="noopener">Read our Google reviews</a> · <a href="/shipping-policy.html">Shipping</a> · <a href="/cancellation-refund-policy.html">Cancellation &amp; refund policy</a> · <a href="/contact-us.html">Contact</a></p>
    <div class="pp-cta">${(p.p > 0 && p.ship != null) ? `<button type="button" class="b wtpe-atc" style="display:none;background:#ff9900;color:#111;border:0;cursor:pointer;font-weight:800" data-k="${esc(p.k || p.n)}" data-m="${esc(p.model || p.c || '')}" data-n="${esc(p.n)}" data-p="${p.p}" data-ship="${p.ship}" data-gst="${p.gst == null ? 18 : p.gst}" data-disp="${p.disp == null ? 3 : p.disp}" data-img="${esc(p.img || '')}" onclick="wtpeAddFromBtn(this)">🛒 Add to Cart</button>` : ''}<a class="b wa" href="${wa}" rel="nofollow">💬 Get Quotation on WhatsApp</a><a class="b vw" href="tel:+919910646957">📞 Call 9910646957</a></div>
    ${shareBlock}
    ${introBlock}
  </div>
</div>
${specTable}
${featBlock}
${appsBlock}
${selBlock}
<section class="pp-about"><h2>About ${esc(blurb.label)}</h2><p>${esc(blurb.text)}</p>
<p>This ${esc(p.n)} is supplied by <b>WTPESTORE — powered by Aqua Filtration System</b>, a water-treatment manufacturer, trader and supplier operating from Faridabad, Haryana since 2017. Every unit is genuine, billed with a GST invoice and dispatched pan-India with tracking. For dosage, sizing or compatibility questions, message our team on WhatsApp and we will help you pick the right model for your plant.</p>
${pdfLink}</section>
${faqBlock}
${guideBlock}
${plLink(p)}
${relBlock}
<p style="margin-top:18px"><a href="/products.html#${catSlug}">← View all ${esc(titleCaseCat(p.c))} products</a></p>`;

  const ldProduct = {
    "@context": "https://schema.org", "@type": "Product", "name": String(p.n).slice(0, 150),
    ...(p.img ? { "image": [p.img] } : {}),
    ...(p.make ? { "brand": { "@type": "Brand", "name": p.make } } : {}),
    ...(autoModel ? { "model": autoModel } : {}),
    ...(autoModel && String(autoModel).replace(/[^A-Za-z0-9._\/-]+/g, "-").replace(/^-+|-+$/g, "") ? { "sku": String(autoModel).replace(/[^A-Za-z0-9._\/-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) } : {}),
    "category": p.c,
    "description": (p.spec || blurb.text).slice(0, 300),
    "url": pageUrl,
    ...(p.p > 0 && p.img ? {
      "offers": {
        "@type": "Offer", "price": inclGst(p), "priceCurrency": "INR",
        ...(priceUnit(p) ? { "priceSpecification": { "@type": "UnitPriceSpecification", "price": inclGst(p), "priceCurrency": "INR",
          "referenceQuantity": { "@type": "QuantitativeValue", "value": 1, "unitCode": ({ kg: 'KGM', litre: 'LTR', metre: 'MTR' })[priceUnit(p)], "unitText": priceUnit(p) } } } : {}),
        "availability": "https://schema.org/InStock",
        "url": pageUrl,
        "seller": { "@type": "Organization", "name": "Aqua Filtration System" },
        "itemCondition": "https://schema.org/NewCondition",
        "hasMerchantReturnPolicy": { "@type": "MerchantReturnPolicy", "applicableCountry": "IN", "returnPolicyCategory": "https://schema.org/MerchantReturnNotPermitted" },
        ...(p.ship != null ? { "shippingDetails": { "@type": "OfferShippingDetails",
          "shippingRate": { "@type": "MonetaryAmount", "value": Math.round(p.ship * (100 + gstOf(p))) / 100, "currency": "INR" },
          "shippingDestination": { "@type": "DefinedRegion", "addressCountry": "IN" },
          "deliveryTime": { "@type": "ShippingDeliveryTime",
            "handlingTime": { "@type": "QuantitativeValue", "minValue": 0, "maxValue": p.disp == null ? 3 : p.disp, "unitCode": "DAY" },
            "transitTime": { "@type": "QuantitativeValue", "minValue": 2, "maxValue": 7, "unitCode": "DAY" } } } } : {})
      }
    } : {})
  };
  const ldBreadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/" },
      { "@type": "ListItem", "position": 2, "name": titleCaseCat(p.c), "item": SITE + "/products.html#" + catSlug },
      { "@type": "ListItem", "position": 3, "name": p.n, "item": pageUrl }
    ]
  };
  const ldFaq = {
    "@context": "https://schema.org", "@type": "FAQPage",
    "mainEntity": faqs.map(([q, a]) => ({
      "@type": "Question", "name": q,
      "acceptedAnswer": { "@type": "Answer", "text": a }
    }))
  };

  const extraLd = `<script type="application/ld+json">${JSON.stringify(ldProduct)}</script>
<script type="application/ld+json">${JSON.stringify(ldBreadcrumb)}</script>
<script type="application/ld+json">${JSON.stringify(ldFaq)}</script>
<style>
.pp-top{display:flex;gap:20px;flex-wrap:wrap;margin:14px 0}
.pp-img{width:260px;height:260px;object-fit:contain;background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.pp-imgph{width:260px;height:260px;background:linear-gradient(135deg,#eef4f6,#dce8ec);border-radius:12px;display:flex;align-items:center;justify-content:center;text-align:center;color:#0B2A4A;font-weight:700;font-size:14px;padding:14px}
.pp-info{flex:1;min-width:240px}
.pp-model{display:inline-block;font-size:12px;font-weight:800;color:#8a5a00;background:#fff6e6;border:1px solid #ffe0a3;border-radius:6px;padding:3px 9px;margin-bottom:8px}
.pp-price{font-size:26px;font-weight:800;color:var(--green);margin:8px 0}
.pp-price small{font-size:13px;color:#565959;font-weight:500}
.pp-price .old{color:#8a94a6;text-decoration:line-through;font-size:15px;font-weight:600;margin-right:6px}
.pp-price .off{background:#e7f7ee;color:#0e7a3d;border:1px solid #bfe6cf;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:800;margin-left:6px}
.pp-avail{font-size:12.5px;color:#0e7a3d;font-weight:600;margin:2px 0 4px}
.pp-trust{font-size:12px;color:#37475a;background:#f3f8fb;border:1px solid #d6e6f0;border-radius:8px;padding:7px 10px;margin:4px 0 8px;line-height:1.6}.pp-trust a{color:#0a5e9c}
.pp-intro{font-size:15px;line-height:1.65;color:#333;margin:14px 0 4px;max-width:70ch}
.pp-sticky{display:none}
@media(max-width:760px){.pp-sticky{display:flex;align-items:center;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:9990;background:#fff;border-top:1px solid #e3e8ef;box-shadow:0 -4px 14px rgba(0,0,0,.12);padding:8px 10px calc(8px + env(safe-area-inset-bottom))}
.ps-pr{flex:1;min-width:0;font-weight:800;font-size:16px;color:#0b2545;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ps-pr small{font-size:11px;font-weight:600;color:#565959}
.ps-b{border:0;border-radius:9px;padding:11px 13px;font-weight:800;font-size:13.5px;text-decoration:none;font-family:inherit;cursor:pointer;white-space:nowrap}
.ps-atc{background:#ff9900;color:#111}.ps-wa{background:#25d366;color:#fff}
body{padding-bottom:70px}}
.pp-cta{display:flex;gap:9px;margin-top:12px;flex-wrap:wrap}
.pp-cta a.b,.pp-cta button.b{text-decoration:none;font-weight:700;font-size:13.5px;padding:11px 16px;border-radius:9px;font-family:inherit;line-height:1.3}
.pp-cta a.wa{background:#25d366;color:#fff}
.pp-cta a.vw{background:var(--navy);color:#fff}
.pp-share{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px dashed #dfe6ec}
.pp-share .lbl{font-size:12.5px;color:#64737f;font-weight:600}
.pp-share .sh{font-size:12.5px;font-weight:700;padding:7px 13px;border-radius:8px;text-decoration:none;border:1px solid var(--border);background:#fff;color:#0B2A4A;cursor:pointer;font-family:inherit}
.pp-share .sh.wa{background:#25d366;color:#fff;border-color:#25d366}
.pp-share .sh.fb{background:#1877f2;color:#fff;border-color:#1877f2}
.pp-share .sh:hover{opacity:.9}
.pp-spec{width:100%;border-collapse:collapse;margin:8px 0 18px;font-size:13.5px;border:1px solid var(--border);border-radius:10px;overflow:hidden}
.pp-spec td{padding:9px 12px;border-bottom:1px solid #eef1f4;vertical-align:top}
.pp-spec tr:nth-child(odd){background:#f8fafc}
.pp-spec td:first-child{width:32%;font-weight:700;color:#0b2545}
.pp-feat{margin:8px 0 18px;padding-left:20px}
.pp-feat li{font-size:13.5px;color:#3f4f5b;margin:6px 0;line-height:1.6}
.pp-about p{font-size:13.5px;color:#444;margin-bottom:8px}
.pp-pdf{display:inline-block;margin-top:6px;font-size:13px;font-weight:700;color:#0B2A4A;background:#eef4f8;border:1px solid #d9e5ee;padding:9px 14px;border-radius:9px;text-decoration:none}
.pp-faq details{background:#fff;border:1px solid var(--border);border-radius:11px;padding:12px 16px;margin-bottom:9px}
.pp-faq summary{font-weight:700;color:#0B2A4A;cursor:pointer;font-size:14px}
.pp-faq p{margin-top:9px;color:#51606e;font-size:13.5px;line-height:1.7}
@media(max-width:560px){.pp-img,.pp-imgph{width:100%;height:220px}}
</style>
<script>
function ppCopy(b){var u=b.getAttribute('data-u');var done=function(){var o=b.textContent;b.textContent='Copied!';setTimeout(function(){b.textContent=o;},1600);};
if(navigator.clipboard){navigator.clipboard.writeText(u).then(done).catch(function(){prompt('Copy this link:',u);});}
else{var i=document.createElement('input');i.value=u;document.body.appendChild(i);i.select();try{document.execCommand('copy');done();}catch(e){prompt('Copy this link:',u);}document.body.removeChild(i);}}
</script>`;

  return shell(
    productTitle(p),
    productMetaDesc(p),
    SITE + '/products/' + p.slug + '.html',
    body, extraLd
  );
}

/* Sabhi quality products ke liye /products/<slug>.html banao.
   Purani/hata di gayi product ki file bhi apne aap saaf ho jaati hai (dir clear karke dobara banate hain). */
/* ---------- Google Merchant Center feed: products/merchant-feed.xml ----------
   Sirf woh products jo website par KHAREEDE ja sakte hain (Price + Courier Charge bhara, photo ho, page bana ho).
   Price aur shipping GST sahit (India rule). */

/* ---------------------------------------------------------------
   Google Merchant sirf JPG / PNG / GIF leta hai. Sheet ki photo
   WebP / AVIF ho (naam .jpg ho tab bhi), to use JPG banakar
   /feed-img/ me rakho aur feed me wahi link do. Website ki photo
   waisi hi rehti hai. Cache: feed-img/map.json (har baar download nahi).
--------------------------------------------------------------- */
const FEED_IMG_DIR = 'feed-img';
function getBin(url, hops) {
  return new Promise((res) => {
    let u; try { u = new URL(url); } catch (e) { return res(null); }
    const mod = u.protocol === 'http:' ? require('http') : https;
    const req = mod.get(u, { headers: { 'User-Agent': 'Mozilla/5.0 WTPESTORE-feed' }, timeout: 20000 }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && (hops || 0) < 4) { r.resume(); return getBin(new URL(r.headers.location, u).href, (hops || 0) + 1).then(res); }
      if (r.statusCode !== 200) { r.resume(); return res(null); }
      const ch = []; let n = 0;
      r.on('data', c => { n += c.length; if (n > 15e6) { req.destroy(); } else ch.push(c); });
      r.on('end', () => res(Buffer.concat(ch)));
      r.on('error', () => res(null));
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => res(null));
  });
}
function imgKind(b) {
  if (!b || b.length < 12) return '';
  if (b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'png';
  if (b.slice(0, 3).toString() === 'GIF') return 'gif';
  if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return 'webp';
  if (b.slice(4, 12).toString().indexOf('ftyp') === 0) return 'avif';
  return 'other';
}
async function prepFeedImages(list) {
  let sharp = null; try { sharp = require('sharp'); } catch (e) { console.log('feed-img: sharp nahi mila - WebP photo convert nahi hongi'); }
  if (!fs.existsSync(FEED_IMG_DIR)) fs.mkdirSync(FEED_IMG_DIR, { recursive: true });
  const MAPF = path.join(FEED_IMG_DIR, 'map.json');
  let map = {}; try { map = JSON.parse(fs.readFileSync(MAPF, 'utf8')); } catch (e) { }
  const next = {}; let conv = 0, okN = 0, fail = 0;
  for (const p of list) {
    if (!(p.p > 0) || (p.ship == null && p.freight == null) || !/^https?:\/\//.test(p.img || '')) continue;
    if (p.imgOrig) { okN++; continue; }   /* /img/m/ copy pehle se JPG hai */
    const old = map[p.slug], file = path.join(FEED_IMG_DIR, p.slug + '.jpg');
    if (old && old.src === p.img && (old.ok || (old.file && fs.existsSync(file)))) { next[p.slug] = old; if (old.file) p.feedImg = SITE + '/' + FEED_IMG_DIR + '/' + p.slug + '.jpg'; continue; }
    const b = await getBin(p.img);
    const k = imgKind(b);
    if (k === 'jpg' || k === 'png' || k === 'gif') { next[p.slug] = { src: p.img, ok: 1 }; okN++; continue; }
    if (!b || !sharp) { fail++; continue; }               /* dobara agli baar try */
    try {
      await sharp(b).flatten({ background: '#ffffff' }).resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(file);
      next[p.slug] = { src: p.img, file: 1, was: k }; p.feedImg = SITE + '/' + FEED_IMG_DIR + '/' + p.slug + '.jpg'; conv++;
    } catch (e) { fail++; }
  }
  /* purani, ab kaam ki nahi files hatao */
  for (const f of fs.readdirSync(FEED_IMG_DIR)) { if (/\.jpg$/.test(f) && !(next[f.slice(0, -4)] && next[f.slice(0, -4)].file)) fs.unlinkSync(path.join(FEED_IMG_DIR, f)); }
  fs.writeFileSync(MAPF, JSON.stringify(next));
  console.log(`feed-img: ${okN} naye theek, ${conv} WebP/AVIF -> JPG bane, ${fail} nahi ho paaye (agli baar)`);
}


/* ---------------------------------------------------------------
   mirrorImages - bahar ki free hosting (i.ibb.co, dusri sites) wali
   photo ko apni site par /img/m/ mein copy rakho aur page + Google
   feed mein wahi link do. Bahar ka link toot bhi jaye to photo
   dikhti rahegi. Cache: img/m/map.json (har baar download nahi).
   Download fail ho to purana link hi rehta hai.
--------------------------------------------------------------- */
const MIRROR_DIR = path.join('img', 'm');
async function mirrorImages(list) {
  let sharp = null; try { sharp = require('sharp'); } catch (e) { }
  if (!fs.existsSync(MIRROR_DIR)) fs.mkdirSync(MIRROR_DIR, { recursive: true });
  const MAPF = path.join(MIRROR_DIR, 'map.json');
  let map = {}; try { map = JSON.parse(fs.readFileSync(MAPF, 'utf8')); } catch (e) { }
  const next = {}; let neu = 0, kept = 0, fail = 0;
  const own = /^https?:\/\/(www\.)?wtpestore\.co\.in\//i;
  const srcs = [...new Set(list.map(p => p.img).filter(u => /^https?:\/\//.test(u || '') && !own.test(u)))];
  for (const src of srcs) {
    const f = 'x' + require('crypto').createHash('md5').update(src).digest('hex').slice(0, 12) + '.jpg';
    const file = path.join(MIRROR_DIR, f);
    if (map[src] && fs.existsSync(file)) { next[src] = f; kept++; continue; }
    const b = await getBin(src); const k = imgKind(b);
    if (!b || !k || k === 'other') { fail++; continue; }
    try {
      if (sharp) await sharp(b).flatten({ background: '#ffffff' }).resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(file);
      else if (k === 'jpg') fs.writeFileSync(file, b); else { fail++; continue; }
      next[src] = f; neu++;
    } catch (e) { fail++; }
  }
  for (const f of fs.readdirSync(MIRROR_DIR)) { if (/\.jpg$/.test(f) && !Object.values(next).includes(f)) fs.unlinkSync(path.join(MIRROR_DIR, f)); }
  fs.writeFileSync(MAPF, JSON.stringify(next));
  list.forEach(p => { if (next[p.img]) { p.imgOrig = p.img; p.img = SITE + '/img/m/' + next[p.img]; } });
  console.log(`image mirror: ${neu} naye copy, ${kept} pehle se, ${fail} nahi mili (purana link rakha)`);
}


/* ---------------------------------------------------------------
   ChatGPT (OpenAI) product feed - products/chatgpt-feed.jsonl
   Wahi products jo Google feed mein hain (price + photo + courier/freight).
   Brand na ho to item nahi bhejte (OpenAI mein brand zaroori hai).
--------------------------------------------------------------- */

/* Price kis unit ka hai (Sheet ke naam/spec se): kg, litre, metre ... warna '' (per piece) */
function priceUnit(p) {
  const t = String(p.n || '') + ' ' + String(p.spec || '');
  const m = t.match(/price\s*(?:per|\/)\s*(kg|kgs|ltr|litre|liter|metre|meter|mtr|rmt)\b/i) || t.match(/\bunit\s*:\s*(?:price\s*)?per\s*(kg|ltr|litre|liter|metre|meter|mtr)\b/i);
  if (!m) return '';
  const u = m[1].toLowerCase();
  return /^k/.test(u) ? 'kg' : /^(l)/.test(u) ? 'litre' : 'metre';
}

function writeOpenAIFeed(list) {
  const lines = [], seen = new Set();
  const money = n => (Math.round(n * 100) / 100).toFixed(2) + ' INR';
  const one = (p, link, id) => {
    /* shipping OpenAI feed mein optional hai - freight-extra wale products bhi jayenge */
    if (!(p.p > 0) || !/^https?:\/\//.test(p.img || '') || !p.make) return;
    if (seen.has(id)) return; seen.add(id);
    const model = p.model || extractModel(p.n);
    const desc = (p.spec ? p.spec + '. ' : '') + p.n + ' by ' + p.make + '. ' + (priceUnit(p) ? 'Price is per ' + priceUnit(p) + ' and includes GST;' : 'Price includes GST;') + ((p.ship == null && p.freight == null) ? ' Freight extra at actual, quoted on enquiry.' : ' Courier/freight extra as shown on the product page.') + ' Genuine product with GST invoice, dispatched pan-India from Faridabad.';
    const r = { item_id: String(id).slice(0, 100), title: p.n.slice(0, 150), description: desc.slice(0, 5000), url: link,
      brand: p.make, seller_name: 'WTPESTORE (Aqua Filtration System)', image_url: p.feedImg || p.img,
      price: money(inclGst(p)), availability: 'in_stock', ...(priceUnit(p) ? { unit_pricing_measure: '1 ' + priceUnit(p) } : {}), condition: 'new', target_countries: ['IN'], store_country: 'IN',
      product_category: titleCaseCat(p.c) };
    if (model) r.mpn = model;
    lines.push(JSON.stringify(r));
  };
  for (const p of list) { if (fs.existsSync(path.join('products', p.slug + '.html'))) one(p, SITE + '/products/' + p.slug + '.html', p.slug); }
  for (const c of CHEM_FEED) one(c.p, c.link, 'zs-' + String(c.p.slug || slug(c.p.n)));
  fs.writeFileSync(path.join('products', 'chatgpt-feed.jsonl'), lines.join('\n') + '\n');
  console.log('ChatGPT feed:', lines.length, 'products (products/chatgpt-feed.jsonl)');
  console.log('NO-BRAND (priced, not in ChatGPT feed): ' + list.filter(p => p.p > 0 && !p.make).map(p => p.n).join(' | '));
  console.log('PER-UNIT priced: ' + list.filter(p => priceUnit(p)).map(p => p.n + ' [' + priceUnit(p) + ']').join(' | '));
}

function writeMerchantFeed(list) {
  const x = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const money = n => (Math.round(n * 100) / 100).toFixed(2) + ' INR';
  const items = [], seen = new Set();
  for (const p of list) {
    if (!(p.p > 0) || (p.ship == null && p.freight == null) || !/^https?:\/\//.test(p.img || '')) continue;
    if (!fs.existsSync(path.join('products', p.slug + '.html')) || seen.has(p.slug)) continue;
    seen.add(p.slug);
    const model = p.model || extractModel(p.n);
    const desc = (p.spec ? p.spec + '. ' : '') + p.n + (p.make ? ' by ' + p.make : '') + '. Genuine product with GST invoice, dispatched pan-India from Faridabad by WTPESTORE (Aqua Filtration System).';
    items.push(itemXml(p, SITE + '/products/' + p.slug + '.html', p.slug));
  }
  /* ZeroScale chemicals: har pack alag item, link = chemical ka apna page */
  for (const c of CHEM_FEED) {
    const p = c.p, id = 'zs-' + String(p.slug || slug(p.n));
    if (!(p.p > 0) || (p.ship == null && p.freight == null) || !/^https?:\/\//.test(p.img || '') || seen.has(id)) continue;
    seen.add(id);
    items.push(itemXml(p, c.link, id));
  }
  function itemXml(p, link, id) {
    const model = p.model || extractModel(p.n);
    const desc = (p.spec ? p.spec + '. ' : '') + p.n + (p.make ? ' by ' + p.make : '') + '. Genuine product with GST invoice, dispatched pan-India from Faridabad by WTPESTORE (Aqua Filtration System).';
    return `<item>
<g:id>${x(String(id).slice(0, 50))}</g:id>
<g:title>${x(p.n.slice(0, 150))}</g:title>
<g:description>${x(desc.slice(0, 4900))}</g:description>
<g:link>${x(link)}</g:link>
<g:image_link>${x(p.feedImg || p.img)}</g:image_link>
<g:availability>in_stock</g:availability>
<g:condition>new</g:condition>
<g:price>${money(inclGst(p))}</g:price>${priceUnit(p) ? `<g:unit_pricing_measure>1 ${({ kg: 'kg', litre: 'l', metre: 'm' })[priceUnit(p)]}</g:unit_pricing_measure><g:unit_pricing_base_measure>1 ${({ kg: 'kg', litre: 'l', metre: 'm' })[priceUnit(p)]}</g:unit_pricing_base_measure>` : ''}
${p.make ? `<g:brand>${x(p.make)}</g:brand>\n` : ''}${model ? `<g:mpn>${x(model)}</g:mpn>\n` : ''}<g:identifier_exists>${p.make && model ? 'yes' : 'no'}</g:identifier_exists>
<g:product_type>${x(titleCaseCat(p.c))}</g:product_type>
<g:shipping><g:country>IN</g:country><g:service>Courier</g:service><g:price>${money(inclGst(p, p.ship != null ? p.ship : p.freight))}</g:price><g:min_transit_time>2</g:min_transit_time><g:max_transit_time>7</g:max_transit_time></g:shipping>
<g:min_handling_time>${p.disp != null ? Math.max(0, Math.min(1, Math.round(p.disp))) : 1}</g:min_handling_time>
<g:max_handling_time>${p.disp != null ? Math.max(1, Math.round(p.disp)) : 3}</g:max_handling_time>
</item>`;
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>WTPESTORE — Aqua Filtration System</title>
<link>${SITE}/</link>
<description>Water treatment products sold online on WTPESTORE</description>
${items.join('\n')}
</channel>
</rss>
`;
  fs.writeFileSync(path.join('products', 'merchant-feed.xml'), xml);
  console.log('Merchant feed:', items.length, 'products (products/merchant-feed.xml)');
  return items.length;
}

function buildProductPages(qualityList) {
  fs.rmSync(PRODUCTS_DIR, { recursive: true, force: true });
  fs.mkdirSync(PRODUCTS_DIR, { recursive: true });

  const byCat = {};
  qualityList.forEach(p => { (byCat[p.c] = byCat[p.c] || []).push(p); });

  qualityList.forEach(p => { if (p.p > 0) PL_CAT_N[p.c] = (PL_CAT_N[p.c] || 0) + 1; });
  /* sab product pages pehle register — taaki "Related" cards seedhe product page par link karein */
  qualityList.forEach(p => STATIC_SLUGS.add(p.slug));
  let n = 0;
  for (const p of qualityList) {
    const blurb = catBlurb(p.c);
    const related = (byCat[p.c] || []).filter(x => x.slug !== p.slug).slice(0, 6);
    const html = productPage(p, related, blurb);
    fs.writeFileSync(path.join(PRODUCTS_DIR, p.slug + '.html'), html);
    STATIC_SLUGS.add(p.slug);
    n++;
  }
  try {
    const map = {};
    const bad = new Set();
    qualityList.forEach(p => { const u = '/products/' + p.slug + '.html';
      const ks = [slug(p.n), p.slugOrig, p.nOrig ? slug(p.nOrig) : null].filter(Boolean);
      const b = p.make ? slug(p.make) + '-' : '';
      if (b) ks.slice().forEach(k => { if (k.indexOf(b) === 0) ks.push(k.slice(b.length)); });
      ks.forEach(k => { if (!k) return; if (map[k] && map[k] !== u) bad.add(k); else map[k] = u; }); });
    bad.forEach(k => delete map[k]);   /* ek naam ke kai product — galat page par na bheje */
    fs.writeFileSync(path.join(PRODUCTS_DIR, 'map.json'), JSON.stringify(map));
  } catch (e) { console.log('map.json failed: ' + e.message); }
  return n;
}

/* ---- Blog pages me live price table bharo ----
   Blog HTML me marker lagao:
     <!--WTPE_PRICES:ASTER ROTAMETERS-->  ...purana table...  <!--WTPE_PRICES_END-->
   Har build par table Sheet ke live data se dobara ban jaata hai —
   yaani blog ka price kabhi purana nahi rehta.
*/
function injectBlogPrices(P) {
  let files = [];
  try { files = fs.readdirSync('blog').filter(f => f.endsWith('.html')).map(f => 'blog/' + f); }
  catch (e) { return; }
  let count = 0;
  for (const f of files) {
    let html;
    try { html = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    if (html.indexOf('<!--WTPE_PRICES:') < 0 && html.indexOf('<!--WTPE_PLIST:') < 0) continue;

    let out = html.replace(/<!--WTPE_PRICES:([^>]+)-->[\s\S]*?<!--WTPE_PRICES_END-->/g, (m, catRaw) => {
      const want = String(catRaw).trim().toUpperCase();
      const items = P.filter(p => String(p.c).trim().toUpperCase() === want && p.p > 0);
      if (!items.length) return m;   /* category na mile to purana hi rehne do */

      /* flow range aur NB naam se nikaal lete hain (Sheet me alag column nahi hai) */
      const rows = items.map(p => {
        const model = (p.n.match(/ROTAMETER\s+(\S+)/i) || [])[1] || p.model || extractModel(p.n) || '—';
        const rg = p.n.match(/FLOW RANGE\s+([\d,]+)\s*TO\s*([\d,]+)\s*LPH/i);
        const nb = p.n.match(/I\/O\s*(\d+\s?NB)/i);
        const link = STATIC_SLUGS.has(p.slug) ? `/products/${p.slug}.html` : `/?p=${p.slugOrig || p.slug}`;
        return `<tr><td><b>${esc(model)}</b></td><td>${rg ? esc(rg[1] + ' – ' + rg[2]) : '—'}</td><td>${nb ? esc(nb[1].replace(/\s+/g, '')) : '—'}</td><td>${rupee(p.p)}</td><td><a href="${link}">Dekhein</a></td></tr>`;
      }).join('\n');

      return `<!--WTPE_PRICES:${catRaw}-->
<table>
<thead><tr><th>Model</th><th>Flow range (LPH)</th><th>I/O size</th><th>Price</th><th>Page</th></tr></thead>
<tbody>
${rows}
</tbody></table>
<p style="font-size:12.5px;color:#8b9aa5;margin-top:-8px">Live price list se — last updated ${new Date().toISOString().slice(0, 10)}. GST extra, confirm before order.</p>
<!--WTPE_PRICES_END-->`;
    });

    /* Aam price table (kisi bhi category ke liye):
         <!--WTPE_PLIST:CATEGORY A|CATEGORY B~naam-filter-regex-->  ...  <!--WTPE_PLIST_END-->  */
    out = out.replace(/<!--WTPE_PLIST:([^>]+)-->[\s\S]*?<!--WTPE_PLIST_END-->/g, (m, spec) => {
      const [catPart, rx] = String(spec).split('~');
      const cats = catPart.split('|').map(x => x.trim().toUpperCase()).filter(Boolean);
      let re = null; try { re = rx ? new RegExp(rx, 'i') : null; } catch (e) { }
      const items = P.filter(p => cats.indexOf(String(p.c).trim().toUpperCase()) > -1 && p.p > 0 && (!re || re.test(p.n)));
      if (!items.length) return m;
      const rows = items.map(p => {
        const link = STATIC_SLUGS.has(p.slug) ? `/products/${p.slug}.html` : `/products.html#${slug(p.c)}`;
        return `<tr><td><a href="${link}">${esc(p.n)}</a></td><td>${esc(p.model || extractModel(p.n) || '—')}</td><td>${rupee(p.p)}</td></tr>`;
      }).join('\n');
      return `<!--WTPE_PLIST:${spec}-->
<table>
<thead><tr><th>Product</th><th>Model</th><th>Price (GST extra)</th></tr></thead>
<tbody>
${rows}
</tbody></table>
<p style="font-size:12.5px;color:#8b9aa5;margin-top:-8px">Live price list se — last updated ${new Date().toISOString().slice(0, 10)}. GST extra, confirm before order.</p>
<!--WTPE_PLIST_END-->`;
    });

    if (out !== html) { fs.writeFileSync(f, out); count++; }
  }
  console.log('Blog price tables refreshed in', count, 'file(s)');
}

/* ---------- build ---------- */

/* ---- Category pages me static product list bharo (Google ke liye) ---- */
function injectStatic(P) {
  const files = fs.readdirSync('.').filter(f => f.endsWith('.html'));
  let count = 0;
  for (const f of files) {
    let html;
    try { html = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    if (html.indexOf('<!--WTPE_STATIC_START-->') < 0) continue;
    const cm = html.match(/var CATS\s*=\s*\[([^\]]*)\]/);
    if (!cm) continue;
    const cats = (cm[1].match(/"([^"]+)"/g) || []).map(x => x.slice(1, -1).trim().toUpperCase());
    if (!cats.length) continue;

    const items = P.filter(p => cats.indexOf(String(p.c).trim().toUpperCase()) > -1);
    if (!items.length) continue;
    const top = items.slice(0, 12);

    const rows = top.map(p => {
      const price = p.p > 0 ? (rupee(p.p) + ' + GST') : 'Price on request';
      const bits = [];
      if (p.model) bits.push('Model: ' + esc(p.model));
      if (p.make) bits.push('Brand: ' + esc(p.make));
      if (p.spec) bits.push(esc(p.spec.slice(0, 140)));
      return '<li><b>' + esc(p.n) + '</b>' +
        (bits.length ? ' &mdash; <span>' + bits.join(' &middot; ') + '</span>' : '') +
        ' &mdash; <b>' + price + '</b></li>';
    }).join('\n');

    const block = '<!--WTPE_STATIC_START-->\n' +
      '<section class="statlist"><h2>Available Models &amp; Price List</h2>\n' +
      '<p class="ssub">Live prices from our current price list. Click any product above for full specification, or ask us on WhatsApp.</p>\n' +
      '<ul>\n' + rows + '\n</ul>\n' +
      '<p class="snote">Showing ' + top.length + ' of ' + items.length +
      ' products in this category. Prices exclusive of GST and subject to change &mdash; confirm before order.</p>' +
      '</section>\n<!--WTPE_STATIC_END-->';

    let out = html.replace(/<!--WTPE_STATIC_START-->[\s\S]*?<!--WTPE_STATIC_END-->/, block);
    if (out !== html) {
      if (out.indexOf('.statlist{') < 0) {
        const css = '.statlist{background:#fff;border:1px solid #e3ecf4;border-radius:14px;padding:18px;margin:20px 0}' +
          '.statlist h2{font-size:18px;color:var(--navy);margin:0 0 4px;border:none;padding:0}' +
          '.statlist .ssub{font-size:13px;color:#6b7a88;margin:0 0 12px}' +
          '.statlist ul{margin:0;padding-left:18px}' +
          '.statlist li{font-size:13.5px;line-height:1.7;margin-bottom:7px;color:#333}' +
          '.statlist li b{color:var(--navy)}' +
          '.statlist li span{color:#666;font-size:12.5px}' +
          '.statlist .snote{font-size:12px;color:#8a94a6;margin:12px 0 0}\n';
        const k = out.lastIndexOf('</style>');
        if (k > 0) out = out.slice(0, k) + css + out.slice(k);
      }
      fs.writeFileSync(f, out);
      count++;
    }
  }
  console.log('Static blocks injected into', count, 'category pages');
}

/* ---------------------------------------------------------------
   ZeroScale chemical pages par Sheet se Price / GST / Dispatch +
   Add to Cart. Sheet me Category = "ZEROSCALE CHEMICALS",
   Model = chemical code (ZS-RO-101), naam me pack size (25 kg).
   Har chemical ka URL wahi purana rehta hai — har pack us page par ek option.
--------------------------------------------------------------- */
const CHEM_MAP = {};
const CHEM_FEED = [];   /* chemical packs -> Google Merchant feed (link = chemical page) */   /* chemical row slug -> uska page (homepage click ke liye) */
/* Aam sawaal (products.html + price-list.html) */
const SITE_FAQ = {
  products: [
    ['How do I order online?', 'Press Add to Cart on any product, enter your delivery details and pay by UPI, card or net banking. No sign-up is needed.'],
    ['Why do some products show Get quote?', 'Their delivery cost or final price depends on size and location, for example treatment plants. Press Get quote and we will email you the price.'],
    ['Do I get a GST invoice?', 'Yes. Every order has a GST invoice. Add your GSTIN at checkout to claim input credit.'],
    ['How long does dispatch take?', 'The usual dispatch time is shown on each product page. You can track the order with your order ID and mobile number.']],
  price: [
    ['Do these prices include GST?', 'The price lists show prices without GST. Each product page shows the price with GST, and the courier charge.'],
    ['How often are the prices updated?', 'The lists are rebuilt from our current rate sheet several times a day. The date of the last update is at the top of each list.'],
    ['Can I get a quotation for many items together?', 'Yes. Send the list with quantities on WhatsApp +91 98991 93589 or use the Enquiry button, and we will email one quotation.']]
};
function faqBlock(list) {
  return {
    html: `<section style="background:#fff;border:1px solid #d5d9d9;border-radius:12px;padding:16px 18px;margin:18px 0"><h2 style="font-size:18px;color:#0B2A4A;margin-bottom:8px">Frequently Asked Questions</h2>${list.map(([q, a]) => `<details style="border-bottom:1px solid #eef1f3;padding:9px 0"><summary style="font-weight:600;cursor:pointer">${esc(q)}</summary><p style="margin-top:6px">${esc(a)}</p></details>`).join('')}</section>`,
    ld: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}</script>`
  };
}

/* Har category page aur home ki "shuruaati list" (SEED) hamesha Sheet se — purane/hataye gaye products kabhi na dikhein */
function syncSeeds(all) {
  const nz = x => String(x || '').replace(/\s+/g, ' ').trim().toUpperCase(), RE = /^(\s*var SEED\s*=\s*)\[.*\];[ \t]*$/m;
  let n = 0;
  fs.readdirSync('.').filter(f => /\.html$/.test(f)).forEach(f => {
    const h = fs.readFileSync(f, 'utf8'); if (!RE.test(h)) return;
    let list = all;
    if (f !== 'index.html') {
      const m = h.match(/^\s*var CATS\s*=\s*(\[.*?\]);/m); if (!m) return;
      let cs; try { cs = JSON.parse(m[1]).map(nz); } catch (e) { return; }
      list = all.filter(p => cs.includes(nz(p.c)));
    }
    const js = JSON.stringify(list.map(p => f === 'index.html' ? { c: p.c, n: p.k, p: p.p } : { c: p.c, n: p.k, p: p.p, img: p.imgOrig || p.img || '', model: p.model || '' })).replace(/</g, '\\u003c');
    let o = h.replace(RE, (x, a) => a + js + ';');
    o = o.replace(/\b\d{3,4}\+ water treatment products/g, all.length + ' water treatment products');
    /* jo catalogue PDF site par hai hi nahi, uska link mat dikhao */
    o = o.replace(/"[^"]+"\s*:\s*"([\w.-]+\.pdf)"\s*,?\s*/g, (x, pdf) => fs.existsSync(path.join('catalogues', pdf)) ? x : '');
    const pz = list.filter(p => p.p > 0 && !/extra price|renewal|media|salt|test kit|modem|accessor|sim card|release valve|converter|extra|sensor/i.test(p.k)).map(p => p.p);
    if (f !== 'index.html' && f !== 'more-products.html' && pz.length) {
      const rg = pz.length > 1 ? `Current range: ₹${Math.round(Math.min(...pz)).toLocaleString('en-IN')} to ₹${Math.round(Math.max(...pz)).toLocaleString('en-IN')} + GST.` : `Current price: ₹${Math.round(pz[0]).toLocaleString('en-IN')} + GST.`;
      o = o.replace(/((?:best price|a quotation|for the best price and correct model)\.(?: Prices exclude GST\.)?)(?: Current (?:range|price): [^.<"]*GST\.)?(?=<\/p>|")/g, (x, a) => a + ' ' + rg);
    }
    if (f !== 'index.html' && list.length) {
      o = o.replace(/✓ \d+ Models/g, '✓ ' + list.length + ' Models');
      /* Google ko bheji list (ItemList) bhi Sheet se */
      o = o.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (x, a, j, z) => {
        if (j.indexOf('"ItemList"') < 0) return x;
        let d; try { d = JSON.parse(j); } catch (e) { return x; }
        const fix = q => { if (q && q['@type'] === 'ItemList') { q.numberOfItems = list.length; q.itemListElement = list.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: prettyName(p.k, p.make, p.c) + (p.model && p.k.indexOf(p.model) < 0 ? ' ' + p.model : '') })); } };
        (Array.isArray(d) ? d : d['@graph'] || [d]).forEach(fix);
        return a + JSON.stringify(d).replace(/</g, '\\u003c') + z;
      });
    }
    if (o !== h) { fs.writeFileSync(f, o); n++; }
  });
  console.log('page lists synced with Sheet ✓ (' + n + ' pages)');
}

function writeChemPrices(rows) {
  let list = [];
  try { list = JSON.parse(fs.readFileSync('chemicals/chemicals.json', 'utf8')); } catch (e) { return; }
  const byCode = {};
  rows.forEach(p => { const k = String(p.model || '').toUpperCase().trim(); if (k) (byCode[k] = byCode[k] || []).push(p); });
  let done = 0;
  list.forEach(ch => {
    const f = String(ch.page || '').replace(/^\//, '');
    if (!f || !fs.existsSync(f)) return;
    let html = fs.readFileSync(f, 'utf8');
    (byCode[String(ch.code).toUpperCase()] || []).forEach(p => { CHEM_MAP[p.slug] = '/' + f; });
    const packs = (byCode[String(ch.code).toUpperCase()] || []).filter(p => p.p > 0);
    const kg = n => { const m = String(n).match(/(\d+(?:\.\d+)?)\s*(kg|ltr|l|litre)\b/i); return m ? m[1] + ' ' + m[2].toLowerCase() : n; };
    const perKg = p => { const m = String(kg(p.n)).match(/^([\d.]+) kg$/); return m && +m[1] > 0 ? '<br><small>' + rupee(Math.round(p.p / +m[1] * 100) / 100) + ' per kg</small>' : ''; };
    packs.sort((a, b) => (parseFloat(kg(a.n)) || 0) - (parseFloat(kg(b.n)) || 0));
    packs.forEach(p => CHEM_FEED.push({ p: p, link: SITE + '/' + f }));
    let box = '', ld = '';
    if (packs.length) {
      const sell = p => p.ship != null;
      const rowsH = packs.map(p => {
        const gst = p.gst != null ? p.gst : 18, disp = p.disp != null ? p.disp : null;
        const btn = sell(p)
          ? `<button class="zc-add" data-k="${esc(p.k)}" data-n="${esc(p.n)}" data-p="${p.p}" data-ship="${p.ship}" data-gst="${gst}" data-disp="${disp == null ? '' : disp}" data-img="${esc(p.img || '')}" onclick="if(window.wtpeAddFromBtn)wtpeAddFromBtn(this)">🛒 Add to Cart</button>`
          : `<a class="zc-add" href="https://wa.me/919899193589?text=${encodeURIComponent('Hello WTPESTORE, I would like to order ' + p.n + '.')}" target="_blank" rel="noopener">💬 Order</a>`;
        return `<tr><td><b>${esc(kg(p.n))}</b></td><td>${rupee(p.p)} <small>+ ${gst}% GST</small>${perKg(p)}</td><td>${disp != null ? 'Dispatch in ' + disp + ' day' + (disp == 1 ? '' : 's') : ''}</td><td>${btn}</td></tr>`;
      }).join('');
      box = `<div class="zc-price"><div class="zc-h">Price &amp; pack size</div><table>${rowsH}</table><div class="zc-n">Prices exclude GST. GST invoice with every order · pan-India dispatch from Faridabad.</div></div>
<style>.zc-price{margin:16px 0;border:1px solid #d5d9d9;border-radius:10px;padding:12px 14px;background:#fff}.zc-h{font-weight:700;color:#0B2A4A;margin-bottom:6px}.zc-price table{width:100%;border-collapse:collapse}.zc-price td{padding:8px 6px;border-top:1px solid #eee;font-size:14px;vertical-align:middle}.zc-price small{color:#565959}.zc-add{background:#ff9900;color:#111;border:0;border-radius:20px;padding:7px 12px;font-weight:700;cursor:pointer;text-decoration:none;white-space:nowrap;display:inline-block}.zc-n{font-size:12px;color:#565959;margin-top:6px}@media(max-width:560px){.zc-price td{display:block;border:0;padding:3px 0}.zc-price tr{display:block;border-top:1px solid #eee;padding:6px 0}}</style>`;
      const prices = packs.map(p => p.p);
      ld = `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Product', name: 'ZeroScale ' + ch.name + ' ' + ch.code, sku: ch.code, mpn: ch.code,
        brand: { '@type': 'Brand', name: 'ZeroScale' }, description: ch.desc, image: SITE + '/chemicals/' + f.replace(/\.html$/, '.jpg'),
        offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: packs.length,
          availability: 'https://schema.org/InStock', seller: { '@type': 'Organization', name: 'Aqua Filtration System (WTPESTORE)' } }
      }).replace(/</g, '\\u003c')}</script>`;
    }
    const block = '<!--WTPE_CHEM_START-->' + box + (box && html.indexOf('/cart.js') < 0 ? '<script src="/cart.js" defer></script>' : '') + '<!--WTPE_CHEM_END-->';
    const lblock = '<!--WTPE_CHEMLD_START-->' + ld + '<!--WTPE_CHEMLD_END-->';
    if (html.indexOf('<!--WTPE_CHEM_START-->') < 0) html = html.replace(/(<div class="cta">)/, block + '$1');
    else html = html.replace(/<!--WTPE_CHEM_START-->[\s\S]*?<!--WTPE_CHEM_END-->/, block);
    if (html.indexOf('<!--WTPE_CHEMLD_START-->') < 0) html = html.replace('</head>', lblock + '</head>');
    else html = html.replace(/<!--WTPE_CHEMLD_START-->[\s\S]*?<!--WTPE_CHEMLD_END-->/, lblock);
    html = html.replace(/"postalCode": "121001"/g, '"postalCode": "121003"');
    if (html !== fs.readFileSync(f, 'utf8')) { fs.writeFileSync(f, html); }
    if (packs.length) done++;
  });
  console.log('chemical price boxes ✓ (' + done + ' pages)');
}

(async () => {
  const PALL = await load();
  try { await require('./tools/client-logos.js')(); } catch (e) { console.log('client logos skip: ' + e.message); }
  SX_HEADER = SX_HEADER.replace('{{PRODUCTS}}', PALL.length.toLocaleString('en-IN'));   /* header me products ki ginti Sheet se */
  try { await mirrorImages(PALL); } catch (e) { console.log('image mirror skip: ' + e.message); }
  /* ZeroScale chemicals ka apna page pehle se hai (ro-antiscalant.html ...) —
     unka /products/ page NAHI banta; price + Add to Cart unhi pages par jaata hai */
  const isChem = p => /ZEROSCALE CHEMICAL/i.test(p.c);
  try { writeChemPrices(PALL.filter(isChem)); } catch (e) { console.log('chemical prices skip: ' + e.message); }
  const CHEM = PALL.filter(p => isChem(p) && CHEM_MAP[p.slug]).map(p => Object.assign({}, p, { link: CHEM_MAP[p.slug] }));   /* products.html + price list me bhi dikhein */
  try { syncSeeds(PALL); } catch (e) { console.log('seed sync skip: ' + e.message); }
  const P = PALL.filter(p => !isChem(p));
  console.log('Products loaded:', P.length);

  /* page-change dates from the previous build (read BEFORE products/ is wiped) */
  const LASTMOD_PREV = readLastmodState();

  /* every product remembers the slug of its ORIGINAL Sheet name -
     that is what old /?p= links and index.html use */
  P.forEach(p => { p.slugOrig = p.slug; });

  /* ---- duplicate naam pakdo (inka static page nahi banega) ---- */
  const dupGroups = markDuplicateNames(P);

  /* names may have been corrected / disambiguated above - the URL must
     follow the FINAL name, otherwise two products land on one page */
  P.forEach(p => { p.slug = slug(p.n); });

  /* last line of defence: one URL = one product. If two products still
     end up on the same slug (80-char cut), only the first gets the page. */
  {
    const seen = new Map(); let clash = 0;
    P.forEach(p => {
      if (!isQualityProduct(p)) return;
      if (seen.has(p.slug)) { p.dupName = true; clash++; }
      else seen.set(p.slug, p);
    });
    if (clash) console.log('slug clashes excluded: ' + clash);
  }
  /* display naam saaf karo - slug pehle hi tay ho chuka hai, isliye URL/ID same rahenge */
  { let pn = 0;
    P.forEach(p => { const nn = prettyName(p.n, p.make, p.c); if (nn && nn !== p.n) { p.n = nn; pn++; } });
    if (pn) console.log('pretty names: ' + pn); }
  const dupCount = dupGroups.reduce((a, g) => a + g.length, 0);
  if (dupCount) {
    let rep = 'SHEET ME YE NAAM SUDHARNE HAIN\n';
    rep += '='.repeat(60) + '\n\n';
    rep += `${dupCount} products ka naam doosre products se bilkul milta hai.\n`;
    rep += `Isliye inka alag page NAHI banaya gaya — ye category page par dikhte hain.\n\n`;
    rep += `Naam unique karte hi page apne aap ban jayega. Kuch aur karne ki zaroorat nahi.\n\n`;
    rep += `TIP: naam aisa rakhein jaise customer Google par khojta hai —\n`;
    rep += `     "5/10 micron" ki jagah "PP Spun Cartridge Filter 10 inch 5 Micron"\n\n`;
    rep += '='.repeat(60) + '\n';
    dupGroups
      .sort((a, b) => b.length - a.length)
      .forEach(g => {
        rep += `\n"${g[0].n}"  — ${g.length} products ka yahi naam hai:\n`;
        g.forEach(p => { rep += `    ${p.c}  |  ${p.p > 0 ? rupee(p.p) : 'price nahi'}\n`; });
      });
    fs.writeFileSync('seo-rename-list.txt', rep);
    console.log('⚠ ' + dupCount + ' products ke naam duplicate hain — seo-rename-list.txt dekhein');
  } else {
    try { fs.unlinkSync('seo-rename-list.txt'); } catch (e) { }
  }

  /* ---- individual SEO product pages (naye) ---- */
  const QP = P.filter(isQualityProduct);
  const skipped = P.length - QP.length;
  const madeCount = buildProductPages(QP);
  await prepFeedImages(QP);
  writeMerchantFeed(QP);
  try { writeOpenAIFeed(QP); } catch (e) { console.log('ChatGPT feed skip: ' + e.message); }
  console.log('Product pages built:', madeCount, '(skipped as thin/junk:', skipped, ')');
  writeOldSharedSlugPages(P);
  writeRetiredSlugPages();
  writeStaticMapIntoIndex(P);

  const PX = P.concat(CHEM);
  const cats = {};
  PX.forEach(p => { (cats[p.c] = cats[p.c] || []).push(p); });
  const catNames = Object.keys(cats).sort((a, b) => cats[b].length - cats[a].length);
  console.log('Categories:', catNames.length);

  /* ---- products.html (sab kuch ek jagah, Google ke liye) ---- */
  const toc = `<div class="toc"><b style="font-size:13px;color:#565959">Jump to category:</b><br>` +
    catNames.map(c => `<a href="#${slug(c)}">${esc(titleCaseCat(c))} (${cats[c].length})</a>`).join('') + `</div>`;

  const body = `<nav class="bc"><a href="/">Home</a> › All Products</nav>
<h1>All Water Treatment Products &amp; Spares — Price List</h1>
<p class="lede">Complete list of <b>${PX.length} water treatment products</b> across <b>${catNames.length} categories</b> — RO plants, water softeners, RO membranes, dosing pumps, FRP vessels, flow meters, instruments, cartridge filters and spares. Genuine branded products with GST invoice, supplied by <b>Aqua Filtration System, Faridabad</b> across Delhi NCR and India. Prices are exclusive of GST and updated regularly.</p>
<p style="margin:8px 0"><b>Price lists ${new Date().getFullYear()}:</b> ${PRICE_LISTS.map(x => `<a href="/${x.file}">${esc(x.h)}</a>`).join(' · ')} · <a href="/price-list.html"><b>All category price lists →</b></a></p>
${toc}
${catNames.map(c => `<section><h2 id="${slug(c)}">${esc(titleCaseCat(c))} <span style="font-size:13px;color:#777;font-weight:500">(${cats[c].length} products)</span></h2>
<div class="pgrid">${cats[c].map(card).join('\n')}</div></section>`).join('\n')}`;

  const ld = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "ItemList",
    "name": "WTPESTORE Water Treatment Products",
    "numberOfItems": Math.min(200, P.filter(p => STATIC_SLUGS.has(p.slug)).length),
    /* List page par sirf link ki list (Google "summary" format). Product + price ka
       poora schema har product ke APNE page par hai — yahan doharane se Search Console
       me "Merchant listings: invalid items" aata tha (image nahi thi). */
    "itemListElement": P.filter(p => STATIC_SLUGS.has(p.slug)).slice(0, 200).map((p, i) => ({
      "@type": "ListItem", "position": i + 1, "url": SITE + "/products/" + p.slug + ".html"
    }))
  })}</script>`;

  fs.writeFileSync('products.html', shell(
    `All Products & Price List (${PX.length} items) | WTPESTORE`,
    `Complete price list of ${PX.length} water treatment products — RO plants, softeners, membranes, dosing pumps, FRP vessels, flow meters & spares. Genuine brands, GST invoice, Faridabad. Call 9910646957.`,
    SITE + '/products.html', body + faqBlock(SITE_FAQ.products).html, ld + faqBlock(SITE_FAQ.products).ld));
  console.log('products.html ✓');
  try { setTimeout(applyCommonHeader, 0); } catch (e) { }
  try { buildPriceLists(PX); } catch (e) { console.log('price lists failed (ignored): ' + e.message); }

  /* ---- sitemap.xml ---- */
  let sm = '';
  try { sm = fs.readFileSync('sitemap.xml', 'utf8'); } catch (e) { }
  /* blog filenames — used to purge stale ROOT-level copies from an old sitemap */
  const BLOG_FILES = new Set(BLOG_PAGES.filter(u => u.startsWith('/blog/')).map(u => u.split('/').pop()));
  const staticUrls = (sm.match(/<loc>[^<]*<\/loc>/g) || []).map(x => x.replace(/<\/?loc>/g, ''))
    .filter(u => !/\?p=/.test(u) && !/\/products\//.test(u))
    /* robots.txt me blocked pages sitemap me nahi */
    .filter(u => !/\/(payment|quotation|proforma-invoice|admin[\w-]*)\.html$/.test(u))
    /* sirf aage bhejne wale (redirect) pages sitemap me nahi */
    .filter(u => { const f = u.replace(SITE + '/', ''); try { return !(/^[\w-]+\.html$/.test(f) && /http-equiv="refresh"/.test(fs.readFileSync(f, 'utf8').slice(0, 1500))); } catch (e) { return true; } })
    /* drop /slug.html when the real page is /blog/slug.html  */
    .filter(u => {
      const path = u.replace(SITE, '');
      const file = path.split('/').pop();
      const atRoot = /^\/[^/]+\.html$/.test(path);
      if (atRoot && BLOG_FILES.has(file)) {
        console.log('  purged stale root URL: ' + path);
        return false;
      }
      return true;
    });
  const all = new Set(staticUrls);
  all.add(SITE + '/products.html');
  CHEM_PAGES.forEach(u => all.add(SITE + u));
  /* category + landing pages jo pehle sitemap me chhoot gaye the */
  ['/pumps.html','/alfa-uv-systems.html','/contact-us.html','/plant-calculators.html','/water-treatment-solutions.html','/about-wtpestore.html',
   '/water-treatment-plant-faridabad.html','/water-treatment-plant-gurgaon.html','/water-treatment-plant-noida.html','/water-treatment-plant-delhi.html','/water-treatment-plant-ghaziabad.html',
   '/water-treatment-for-hotels.html','/water-treatment-for-hospitals.html','/water-treatment-for-pharma.html','/water-treatment-for-food-dairy.html','/water-treatment-for-housing-societies.html','/export-spare-parts.html','/ro-plant-price-list.html','/water-softener-price-list.html','/flow-meter-price-list.html','/cartridge-filter-price-list.html','/dosing-pump-price-list.html','/stp-plant-price-list.html','/ro-antiscalant-chemicals-price-list.html','/multiport-valve-price-list.html','/ro-spare-parts-price-list.html'
  ].forEach(u => all.add(SITE + u));
  BLOG_PAGES.forEach(u => all.add(SITE + u));
  PL_AUTO_URLS.forEach(u => all.add(SITE + u));
  const today = new Date().toISOString().slice(0, 10);

  /* lastmod: keep the previous date unless the page content changed */
  const lastmodNext = {};
  const lastmodFor = (u, file) => {
    const h = file ? contentHash(file) : null;
    const prev = LASTMOD_PREV[u];
    const d = (prev && h && prev.h === h) ? prev.d : today;
    lastmodNext[u] = { h: h, d: d };
    return d;
  };

  const seenUrl = new Set();
  let dropped = 0;
  const urls = [];
  [...all].forEach(u => {
    const file = urlToFile(u);
    if (!file || seenUrl.has(u)) { dropped++; return; }   /* no 404s, no folders, no repeats */
    seenUrl.add(u);
    urls.push(`<url><loc>${u}</loc><lastmod>${lastmodFor(u, file)}</lastmod><priority>${u.endsWith('.co.in/') ? '1.0' : '0.8'}</priority></url>`);
  });
  QP.forEach(p => {
    const u = SITE + '/products/' + p.slug + '.html';
    if (seenUrl.has(u)) { dropped++; return; }
    seenUrl.add(u);
    const img = p.img ? `<image:image><image:loc>${esc(p.img)}</image:loc></image:image>` : '';
    urls.push(`<url><loc>${u}</loc><lastmod>${lastmodFor(u, path.join(PRODUCTS_DIR, p.slug + '.html'))}</lastmod><priority>0.6</priority>${img}</url>`);
  });
  if (dropped) console.log('sitemap: skipped ' + dropped + ' url(s) - missing file, folder or repeat');
  fs.writeFileSync(LASTMOD_FILE, JSON.stringify(lastmodNext));
  fs.writeFileSync('sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
  console.log('sitemap.xml ✓ (' + urls.length + ' URLs)');

  /* ---- llms-full.txt: poora catalogue AI ke liye ---- */
  try {
    let L = '# WTPESTORE — full product catalogue\n\n> Online store of Aqua Filtration System, Faridabad, India. Prices in INR, exclusive of GST unless stated. Order online at ' + SITE + ' or WhatsApp +91 98991 93589.\n\nUpdated: ' + today + '\n';
    catNames.forEach(c => {
      L += '\n## ' + titleCaseCat(c) + '\n';
      cats[c].forEach(p => {
        const live = STATIC_SLUGS.has(p.slug) ? SITE + '/products/' + p.slug + '.html' : SITE + '/products.html#' + slug(p.c);
        const bits = [];
        if (p.make) bits.push('Brand: ' + p.make);
        const md = p.model || extractModel(p.n); if (md) bits.push('Model: ' + md);
        bits.push(p.p > 0 ? 'Price: ' + rupee(p.p) + ' + ' + gstOf(p) + '% GST' : 'Price: on request');
        if (p.p > 0 && p.ship != null) bits.push('Courier: ' + rupee(p.ship) + ' + GST');
        if (p.spec) bits.push('Spec: ' + String(p.spec).replace(/\s+/g, ' ').slice(0, 220));
        L += '- [' + p.n.replace(/[\[\]]/g, '') + '](' + live + '): ' + bits.join('; ') + '\n';
      });
    });
    fs.writeFileSync('llms-full.txt', L);
    console.log('llms-full.txt ✓');
  } catch (e) { console.log('llms-full.txt skip: ' + e.message); }

  /* ---- IndexNow: naye / badle pages turant Bing (ChatGPT, Copilot) ko batao ---- */
  try {
    const changed = Object.keys(lastmodNext).filter(u => { const o = LASTMOD_PREV[u]; return !o || o.h !== lastmodNext[u].h; });
    ['/llms.txt', '/llms-full.txt'].forEach(x => changed.push(SITE + x));
    if (changed.length && Object.keys(LASTMOD_PREV).length) {
      const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: 'www.wtpestore.co.in', key: INDEXNOW_KEY, keyLocation: SITE + '/' + INDEXNOW_KEY + '.txt', urlList: changed.slice(0, 10000) }) });
      console.log('IndexNow: ' + changed.length + ' URL bheje -> HTTP ' + r.status);
    } else console.log('IndexNow: koi badla page nahi');
  } catch (e) { console.log('IndexNow skip: ' + e.message); }

  /* ---- robots.txt ----
     A hand-written robots.txt may already exist and be better than
     anything generated here, so NEVER overwrite it. We only:
       - create one if the file is missing
       - add the Sitemap: line if it is absent
  --------------------------------------------------------------- */
  const SITEMAP_LINE = 'Sitemap: ' + SITE + '/sitemap.xml';
  let existingRobots = null;
  try { existingRobots = fs.readFileSync('robots.txt', 'utf8'); } catch (e) { }

  if (existingRobots === null) {
    const robots = [
      '# WTPESTORE - powered by Aqua Filtration System',
      '',
      'User-agent: *',
      'Allow: /',
      '',
      '# Admin and billing pages - should not appear in Google',
      'Disallow: /admin.html',
      'Disallow: /admin-add-product.html',
      'Disallow: /admin-add-blog.html',
      'Disallow: /admin-change-pin.html',
      'Disallow: /admin-settings.html',
      'Disallow: /admin-quick-quote.html',
      'Disallow: /admin-quote-generator.html',
      'Disallow: /admin-product-quote.html',
      'Disallow: /admin-seo-pages.html',
      'Disallow: /admin-leads.html',
      'Disallow: /admin-panel.html',
      'Disallow: /quotation.html',
      'Disallow: /proforma-invoice.html',
      'Disallow: /payment.html',
      '',
      '# Google Sheet / data URLs',
      'Disallow: /pub',
      'Disallow: /pubhtml',
      'Disallow: /groq',
      'Disallow: /*?output=csv',
      '',
      SITEMAP_LINE,
      ''
    ].join('\n');
    fs.writeFileSync('robots.txt', robots);
    console.log('robots.txt ✓ (created)');
  } else if (!/^\s*Sitemap:/mi.test(existingRobots)) {
    fs.writeFileSync('robots.txt', existingRobots.replace(/\s*$/, '') + '\n\n' + SITEMAP_LINE + '\n');
    console.log('robots.txt ✓ (kept yours, added Sitemap line)');
  } else {
    console.log('robots.txt ✓ (kept as-is, not overwritten)');
  }

  /* ---- redirect pages for renamed products ---- */
  const redirKeys = Object.keys(REDIRECTS);
  if (redirKeys.length) {
    let made = 0;
    for (const oldSlug of redirKeys) {
      const newSlug = REDIRECTS[oldSlug];
      if (!STATIC_SLUGS.has(newSlug)) {
        console.log('  ! redirect target missing, skipped: ' + newSlug);
        continue;
      }
      const target = SITE + '/products/' + newSlug + '.html';
      const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
        '<meta name="robots" content="noindex,follow">' +
        '<link rel="canonical" href="' + target + '">' +
        '<meta http-equiv="refresh" content="0; url=' + target + '">' +
        '<title>Moved</title></head><body>' +
        '<p>This page has moved to <a href="' + target + '">' + target + '</a>.</p>' +
        '<script>location.replace(' + JSON.stringify(target) + ');<\/script>' +
        '</body></html>';
      fs.writeFileSync('products/' + oldSlug + '.html', html);
      made++;
    }
    console.log('redirects ✓ (' + made + ')');
  }

  injectStatic(P);
  injectBlogPrices(P);

  /* ---- summary for the action log ---- */
  fs.writeFileSync('seo-build-log.txt',
    `Last build: ${new Date().toISOString()}\nProducts: ${P.length}\nCategories: ${catNames.length}\nProduct pages built: ${madeCount}\nSkipped (thin/junk/duplicate-name): ${skipped}\nDuplicate names to fix in Sheet: ${dupCount}\nSitemap URLs: ${urls.length}\n`);
})().catch(e => { console.error('BUILD FAIL:', e.message); process.exit(1); });
