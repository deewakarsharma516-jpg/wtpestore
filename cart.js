/* =====================================================================
   WTPESTORE — CART + CHECKOUT (Phase A)
   - Cart sirf tab dikhta hai jab CART_LIVE = true ho,
     ya browser me preview chalu ho (?cartpreview=1 se on, ?cartpreview=0 se off).
   - Add to Cart sirf un products par jinke Sheet me Price + Courier Charge dono hain.
   - Rate/shipping/GST ka asli hisaab server (Apps Script) karta hai — yahan sirf estimate.
   ===================================================================== */
/* ===== WTPESTORE — Admin: product page par "📄 Quotation" button (sirf admin login par) ===== */
(function(){
  function tok(){ try{ return localStorage.getItem('wtpe_admin_token') || localStorage.getItem('wtpe_tok') || ''; }catch(e){ return ''; } }
  function grab(){
    var ld = {}; [].forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function(s){ try{ var j = JSON.parse(s.textContent); if(j['@type']==='Product') ld = j; }catch(e){} });
    var rows = [], rate = 0;
    [].forEach.call(document.querySelectorAll('table.pp-spec tr'), function(tr){
      var td = tr.querySelectorAll('td'); if(td.length < 2) return;
      var k = td[0].textContent.trim(), val = td[1].textContent.trim();
      if(/^price basis/i.test(k)){ var m = val.replace(/,/g,'').match(/(\d+(\.\d+)?)/); if(m) rate = +m[1]; return; }
      rows.push(k + ': ' + val);
    });
    if(!rate && ld.offers && ld.offers.price) rate = Math.round(ld.offers.price / 1.18);
    var h1 = document.querySelector('h1');
    return { name: ld.name || (h1 && h1.textContent.trim()) || document.title, model: ld.model || '', brand: (ld.brand && ld.brand.name) || '',
      img: (function(u){ try{ if(!u) return ''; var x = new URL(u, location.href); return x.hostname === location.hostname ? x.pathname : x.href; }catch(e){ return u || ''; } })(ld.image && (Array.isArray(ld.image) ? ld.image[0] : ld.image)), url: location.href.split('?')[0], rate: rate, qty: 1, unit: 'Nos', spec: rows.join('\n') };
  }
  function add(open, pi){
    var L = []; try{ L = JSON.parse(localStorage.getItem('wtpe_pq') || '[]') || []; }catch(e){}
    var p = grab(); if(!L.some(function(x){ return x.url === p.url; })) L.push(p);
    try{ localStorage.setItem('wtpe_pq', JSON.stringify(L)); }catch(e){}
    if(open){ var w = window.open('/admin-product-quote.html' + (pi ? '?pi=1' : ''), 'wtpe_pq'); try{ if(w) w.focus(); }catch(e){} }
    else alert('✅ Quotation me jud gaya (' + L.length + ' product). Aur products jodiye, phir "📄 Quotation" dabaiye.');
  }
  function init(){
    if(!tok()) return;
    var cta = document.querySelector('.pp-cta'); if(!cta || document.getElementById('wtpePQ')) return;
    var w = document.createElement('div'); w.id = 'wtpePQ'; w.style.cssText = 'margin:10px 0;display:flex;gap:8px;flex-wrap:wrap';
    w.innerHTML = '<button type="button" style="background:#f39c12;color:#fff;border:0;border-radius:8px;padding:10px 16px;font:700 14px Arial;cursor:pointer">📄 Quotation</button>' +
      '<button type="button" style="background:#fff;color:#1f3a68;border:1px solid #1f3a68;border-radius:8px;padding:10px 16px;font:700 14px Arial;cursor:pointer">➕ Quotation me jodo</button>' +
      '<button type="button" style="background:#2e7d32;color:#fff;border:0;border-radius:8px;padding:10px 16px;font:700 14px Arial;cursor:pointer">🧾 Proforma Invoice</button>' +
      '<span style="font:12px Arial;color:#888;align-self:center">(sirf admin ko dikhta hai)</span>';
    var b = w.querySelectorAll('button'); b[0].onclick = function(){ add(true); }; b[1].onclick = function(){ add(false); }; b[2].onclick = function(){ add(true, true); };
    cta.parentNode.insertBefore(w, cta.nextSibling);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* ===== WTPESTORE — India / International view + Dollar price =====
   India: ₹ price + (≈ $) | International: $ price incl. taxes (₹ chhota), delivery/courier nahi,
   "Request Export Quotation" form (cart ki jagah). Sheet me sirf ₹ price. */
(function(){
  var SEL = '.pp-price,.ps-pr,.pr,.st-pr,.pdprice,.qpr,.hpc-p,.fp-p', RATE = 0.01064, KEY = 'wtpe_usd', RK = 'wtpe_region';
  try{ var c = JSON.parse(localStorage.getItem(KEY) || 'null'); if(c && c.r > 0) RATE = c.r; }catch(e){}
  function region(){
    var r = ''; try{ r = localStorage.getItem(RK) || ''; }catch(e){}
    if(r === 'in' || r === 'intl') return r;
    /* Search engine / AI crawlers ko hamesha India (₹ INR) view — page price aur schema ek jaise rahein */
    try{ if(/bot|crawl|spider|slurp|lighthouse|headless|google|bing|chatgpt|oai-search|perplexity|inspectiontool/i.test(navigator.userAgent || '')) return 'in'; }catch(e){}
    var tz = ''; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){}
    if(/^(UTC|Etc\/|GMT)/i.test(tz)) return 'in';
    return (!tz || /^Asia\/(Kolkata|Calcutta)$/.test(tz)) ? 'in' : 'intl';
  }
  var MODE = region();
  window.WTPE_REGION = function(){ return MODE; };
  function usd(n){ return '$' + (n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toFixed(2)); }
  function inr(n){ return '₹' + Math.round(n).toLocaleString('en-IN'); }

  /* ---- styles ---- */
  var css = document.createElement('style');
  css.textContent =
    '.usd-px{display:inline-block;margin-left:6px;font-size:.62em;font-weight:600;color:#5b6b7b;white-space:nowrap}' +
    '.intl-px .inr-sm{display:block;font-size:.55em;font-weight:500;color:#6b7785;margin-top:2px}' +
    'body.wtpe-intl .st-sh,body.wtpe-intl .pp-avail,body.wtpe-intl .pp-price+div,body.wtpe-intl .save-line{display:none!important}' +
    '.intl-note{font:600 12.5px Arial,sans-serif;color:#0b5d1e;background:#eaf6ec;border:1px solid #cfe8d4;border-radius:8px;padding:7px 10px;margin:8px 0}' +
    '#wtpeRegion{display:inline-flex;flex:none;align-items:center;margin-left:auto;align-self:center;'+'z-index:9995;display:flex;background:#fff;border:1px solid #d6dde5;border-radius:20px;box-shadow:0 3px 12px rgba(0,0,0,.15);overflow:hidden;font:600 12px Arial,sans-serif}' +
    '#wtpeRegion button{border:0;background:#fff;color:#1f3a68;padding:7px 11px;cursor:pointer}#wtpeRegion button.on{background:#1f3a68;color:#fff}' +
    '#wtpeRegion.fixed-top{position:fixed;top:8px;right:12px}#wtpeRegion.in-hdr{margin-left:auto}' +
    '#wtpeXq{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10000;display:none;align-items:center;justify-content:center;padding:12px}' +
    '#wtpeXq .bx{background:#fff;border-radius:12px;max-width:460px;width:100%;max-height:92vh;overflow:auto;padding:18px;font-family:Arial,sans-serif}' +
    '#wtpeXq h3{margin:0 0 4px;color:#1f3a68}#wtpeXq p.s{margin:0 0 10px;font-size:13px;color:#555}' +
    '#wtpeXq label{display:block;font-size:12px;color:#444;margin:8px 0 3px}#wtpeXq input,#wtpeXq textarea{width:100%;box-sizing:border-box;padding:9px;border:1px solid #c8d0da;border-radius:7px;font:14px Arial}' +
    '#wtpeXq .r2{display:grid;grid-template-columns:1fr 1fr;gap:8px}#wtpeXq .go{width:100%;margin-top:12px;padding:12px;border:0;border-radius:8px;background:#1f3a68;color:#fff;font:700 15px Arial;cursor:pointer}' +
    '#wtpeXq .x{float:right;border:0;background:none;font-size:22px;cursor:pointer;color:#666}';
  document.head.appendChild(css);

  /* ---- prices ---- */
  function readInr(el){
    if(el.dataset.inrHtml == null) el.dataset.inrHtml = el.innerHTML;
    var tmp = document.createElement('div'); tmp.innerHTML = el.dataset.inrHtml;
    tmp.querySelectorAll('.mrp-old,.usd-px,.off-badge').forEach(function(x){ x.remove(); });
    var t = (tmp.textContent || '').replace(/,/g, ''), m = t.match(/₹\s*(\d+(?:\.\d+)?)/); if(!m) return 0;
    var v = parseFloat(m[1]); if(!(v > 0)) return 0;
    if(!/incl/i.test(t) && /\+\s*GST/i.test(t)) v = v * 1.18;          // +GST price -> incl. GST
    return v;
  }
  function tag(){
    try{
      document.querySelectorAll(SEL).forEach(function(el){
        if(el.closest('#wtpeXq')) return;
        if(MODE === 'intl'){
          var v = readInr(el); if(!v) return;
          var h = usd(v * RATE);
          if(el.dataset.intlHtml !== h){ el.innerHTML = h; el.dataset.intlHtml = h; el.classList.add('intl-px'); }
          if(el.classList.contains('pp-price') && !(el.nextElementSibling && el.nextElementSibling.nextElementSibling && el.nextElementSibling.nextElementSibling.className === 'intl-note')){
            var after = el.nextElementSibling || el;
            var n = document.createElement('div'); n.className = 'intl-note';
            n.textContent = 'Delivery time and shipping charges to your country on request.';
            after.parentNode.insertBefore(n, after.nextSibling);
          }
        } else {
          if(el.dataset.inrHtml != null && el.classList.contains('intl-px')){ el.innerHTML = el.dataset.inrHtml; el.classList.remove('intl-px'); delete el.dataset.intlHtml; }
          var old = el.querySelector('.usd-px'); if(old) old.remove();
          var m = (el.textContent || '').replace(/,/g, '').match(/₹\s*(\d+(?:\.\d+)?)/); if(!m) return;
          var x = parseFloat(m[1]); if(!(x > 0)) return;
          var s = document.createElement('span'); s.className = 'usd-px'; s.textContent = '(≈ ' + usd(x * RATE) + ')';
          s.title = 'Approx. US$ price (1 USD ≈ ₹' + (1 / RATE).toFixed(2) + '). Payment is in INR.';
          el.appendChild(s);
        }
      });
      if(MODE !== 'intl') document.querySelectorAll('.intl-note').forEach(function(n){ n.remove(); });
      document.querySelectorAll('table.pp-spec tr').forEach(function(tr){ var k = tr.querySelector('td'); if(k && /^price basis$/i.test(k.textContent.trim())) tr.style.display = MODE === 'intl' ? 'none' : ''; });
    }catch(e){}
  }

  /* ---- export quotation form ---- */
  function xq(product){
    var w = document.getElementById('wtpeXq');
    if(!w){
      w = document.createElement('div'); w.id = 'wtpeXq';
      w.innerHTML = '<div class="bx"><button class="x" aria-label="Close">×</button><h3>Request Export Quotation</h3>' +
        '<p class="s">Share your details and we will send our best price with delivery time and shipping cost to your country.</p>' +
        '<label>Product</label><input id="xqP">' +
        '<div class="r2"><div><label>Your name *</label><input id="xqN"></div><div><label>Company</label><input id="xqC"></div></div>' +
        '<div class="r2"><div><label>Country *</label><input id="xqCo"></div><div><label>Port / City</label><input id="xqPo"></div></div>' +
        '<div class="r2"><div><label>Quantity</label><input id="xqQ"></div><div><label>WhatsApp (with country code)</label><input id="xqW" placeholder="+971 50 123 4567"></div></div>' +
        '<label>Email *</label><input id="xqE" type="email">' +
        '<label>Message</label><textarea id="xqM" rows="2"></textarea>' +
        '<button class="go">Send Enquiry</button><p class="s" style="margin-top:8px">Or WhatsApp us: <a href="https://wa.me/919899193589" target="_blank" rel="noopener">+91 98991 93589</a></p></div>';
      document.body.appendChild(w);
      w.addEventListener('click', function(e){ if(e.target === w || e.target.className === 'x') w.style.display = 'none'; });
      w.querySelector('.go').onclick = function(){
        var g = function(i){ return (document.getElementById(i).value || '').trim(); };
        if(!g('xqN') || !g('xqCo') || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('xqE'))){ alert('Please enter your name, country and a valid email.'); return; }
        var interest = g('xqP') + (g('xqQ') ? ' | Qty: ' + g('xqQ') : '') + ' | Country: ' + g('xqCo') + (g('xqPo') ? ' | Port/City: ' + g('xqPo') : '') + (g('xqC') ? ' | Company: ' + g('xqC') : '') + (g('xqM') ? ' | ' + g('xqM') : '');
        try{ window.wtpeConv && wtpeConv('lead'); }catch(e){}
        try{
          var u = window.WTPE_ORDER_URL; var o = { phone: g('xqW'), name: g('xqN'), email: g('xqE'), interest: interest, source: 'International Export Enquiry', page: location.href, via: 'intl' };
          var q = 'action=lead'; for(var k in o) q += '&' + k + '=' + encodeURIComponent(o[k] || '');
          if(u) fetch(u + '?' + q, { mode: 'no-cors' }).catch(function(){});
        }catch(e){}
        w.querySelector('.bx').innerHTML = '<button class="x">×</button><h3>Thank you!</h3><p>We have received your enquiry and will reply by email within one working day with our best price, delivery time and shipping cost.</p><p>For a faster response, WhatsApp us on <a href="https://wa.me/919899193589?text=' + encodeURIComponent('Hello WTPESTORE, I sent an export enquiry for ' + g('xqP') + ' (' + g('xqCo') + ').') + '" target="_blank" rel="noopener">+91 98991 93589</a>.</p>';
      };
    }
    var p = document.getElementById('xqP'); if(p) p.value = product || '';
    w.style.display = 'flex';
  }
  window.wtpeExportQuote = xq;

  /* ---- intl: cart ki jagah quotation, WhatsApp English ---- */
  function hook(){
    if(MODE !== 'intl') return;
    if(window.wtpeAddToCart && !window.wtpeAddToCart.__x){ var o1 = window.wtpeAddToCart; window.wtpeAddToCart = function(it){ xq(it && (it.n || it.k) || ''); }; window.wtpeAddToCart.__x = 1; window.wtpeAddToCart.__orig = o1; }
    if(window.waProduct && !window.waProduct.__x){ window.waProduct = function(name){ xq(name || ''); }; window.waProduct.__x = 1; }
    if(window.showLead && !window.showLead.__x){ window.showLead = function(){}; window.showLead.__x = 1; }
    if(window.openEnquiry && !window.openEnquiry.__x){ window.openEnquiry = function(p){ xq(p || ''); }; window.openEnquiry.__x = 1; }
    document.querySelectorAll('.st-add:not(.st-q)').forEach(function(b){ if(b.textContent !== 'Request Quote') b.textContent = 'Request Quote'; });
    document.querySelectorAll('.pp-cta a.wa,.ps-b.ps-wa').forEach(function(a){ if(!a.__x){ a.__x = 1; a.addEventListener('click', function(e){ e.preventDefault(); var h = document.querySelector('h1'); xq(h ? h.textContent.trim() : ''); }); if(/Get Quotation/.test(a.textContent)) a.textContent = 'Request Export Quotation'; } });
  }

  /* ---- India / International switch ---- */
  function sw(){
    var b = document.getElementById('wtpeRegion');
    var host = document.getElementById('subnav') || document.querySelector('header .wrap');
    if(b && host && b.parentNode !== host){ b.remove(); b = null; }
    if(!b){
      b = document.createElement('div'); b.id = 'wtpeRegion';
      b.innerHTML = '<button data-r="in" title="Prices for India">🇮🇳 India</button><button data-r="intl" title="Prices for international buyers">🌍 International</button>';
      if(host){ b.className = 'in-hdr'; host.appendChild(b); } else { b.className = 'fixed-top'; document.body.appendChild(b); }
      b.addEventListener('click', function(e){ var r = e.target.getAttribute('data-r'); if(!r || r === MODE) return; try{ localStorage.setItem(RK, r); }catch(x){} location.reload(); });
    }
    b.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-r') === MODE); });
  }

  var busy = 0;
  function intlPhones(){
    if(MODE !== 'intl') return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, L = [];
    while((n = w.nextNode())){ var p = n.parentNode && n.parentNode.nodeName; if(p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') continue; if(/[6-9]\d{9}|0129-?4340856/.test(n.nodeValue)) L.push(n); }
    L.forEach(function(t){
      var v = t.nodeValue.replace(/0129-?4340856/g, '+91-129-4340856').replace(/[6-9]\d{9}/g, function(m, i, all){
        if(/\d/.test(all.charAt(i - 1)) || /\d/.test(all.charAt(i + 10))) return m;
        if(/\+91[ -]?$/.test(all.slice(Math.max(0, i - 4), i))) return m;
        return '+91 ' + m.slice(0, 5) + ' ' + m.slice(5);
      });
      if(v !== t.nodeValue) t.nodeValue = v;
    });
  }
  function run(){ obs && obs.disconnect(); document.body.classList.toggle('wtpe-intl', MODE === 'intl'); tag(); hook(); sw(); intlPhones(); obs && obs.observe(document.body, { childList: true, subtree: true }); }
  function later(){ if(busy) return; busy = setTimeout(function(){ busy = 0; run(); }, 300); }
  var obs = window.MutationObserver ? new MutationObserver(function(){ later(); }) : null;
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('load', later);

  var fresh = 0; try{ var c2 = JSON.parse(localStorage.getItem(KEY) || 'null'); fresh = c2 && (Date.now() - c2.t < 12 * 3600e3); }catch(e){}
  if(!fresh && window.fetch){
    var use = function(r){ if(r > 0.002 && r < 0.05){ RATE = r; try{ localStorage.setItem(KEY, JSON.stringify({ r: r, t: Date.now() })); }catch(e){} document.querySelectorAll('.intl-px').forEach(function(el){ delete el.dataset.intlHtml; }); later(); } };
    fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/inr.json').then(function(x){ return x.json(); })
      .then(function(j){ use(j && j.inr && j.inr.usd); })
      .catch(function(){ fetch('https://open.er-api.com/v6/latest/INR').then(function(x){ return x.json(); }).then(function(j){ use(j && j.rates && j.rates.USD); }).catch(function(){}); });
  }
})();

/* ===== WTPESTORE — Google Ads conversion tracking (AW-764610085) =====
   Purchase = payment successful | Lead = enquiry form | Contact = WhatsApp / Call click */
(function(){
  var AW = 'AW-764610085';
  var L = { purchase: 'psmBCOyowrEdEKWMzOwC', lead: '_jH8CO-owrEdEKWMzOwC', contact: '1WdmCPKowrEdEKWMzOwC' };
  window.dataLayer = window.dataLayer || [];
  if(typeof window.gtag !== 'function'){ window.gtag = function(){ dataLayer.push(arguments); }; }
  if(!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')){
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW; document.head.appendChild(s);
    gtag('js', new Date());
  }
  gtag('config', AW);
  var last = {};
  window.wtpeConv = function(type, value, id){
    try{
      var now = Date.now(); if(type !== 'purchase' && last[type] && now - last[type] < 3000) return; last[type] = now;
      var p = { send_to: AW + '/' + L[type] };
      if(type === 'purchase'){ p.value = Number(value) || 1; p.currency = 'INR'; p.transaction_id = String(id || ''); }
      gtag('event', 'conversion', p);
      gtag('event', type === 'purchase' ? 'purchase' : 'generate_lead', type === 'purchase' ? { value: Number(value) || 0, currency: 'INR', transaction_id: String(id || '') } : { method: type });
    }catch(e){}
  };
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if(!a) return;
    var h = a.getAttribute('href') || '';
    if(/^tel:/i.test(h) || /wa\.me|api\.whatsapp\.com|whatsapp:\/\//i.test(h)) wtpeConv('contact');
    if(!window.WTPE_CLICKS){ var k = /^tel:/i.test(h) ? 'call_click' : /wa\.me\/\d|api\.whatsapp\.com\/send\/?\?phone/i.test(h) ? 'whatsapp_click' : ''; if(k) try{ gtag('event', k, { page_path: location.pathname }); }catch(e){} }
  }, true);
})();

(function(){
  var CART_LIVE = true;    // LIVE: cart sabke liye chalu (band karna ho to false)
  var ORDER_URL = 'https://script.google.com/macros/s/AKfycbzzi3a8MZGV5_f-nt-hYA29OCn50ir3KD8WX66mNJTn4dhzOKYr1zkAv5w9aYlXD2dG/exec';
  var WA_NUM = '919899193589';
  var KEY = 'wtpe_cart';
  var MAX_ITEMS = 20, MAX_QTY = 99;

  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } }
  try{
    var q = new URLSearchParams(location.search).get('cartpreview');
    if(q === '1') ls('wtpe_cart_preview', '1');
    if(q === '0') ls('wtpe_cart_preview', null);
  }catch(e){}
  function enabled(){ return CART_LIVE || ls('wtpe_cart_preview') === '1'; }
  window.WTPE_CART_ON = enabled;
  window.WTPE_ORDER_URL = ORDER_URL;

  function num(v){ var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : NaN; }
  function rupee(n){ return '₹' + Number(n || 0).toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 2}); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  function load(){ try{ var a = JSON.parse(ls(KEY) || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
  function save(c){ ls(KEY, JSON.stringify(c)); badge(); }

  /* Ek product cart me lene layak hai? (price > 0 aur courier charge number) */
  function sellable(p){ return p && num(p.p) > 0 && !isNaN(num(p.ship)) && String(p.ship).trim() !== ''; }
  window.WTPE_SELLABLE = function(p){ return enabled() && sellable(p); };

  /* Hisaab — server bhi bilkul yahi formula use karta hai (paise me) */
  var PAY = { online: false, pct: 2.36 };   // server se "payInfo" aata hai
  function totals(c){
    var sub = 0, gst = 0, ship = 0, gmax = 0, disp = 0;
    c.forEach(function(it){
      var line = Math.round(it.p * 100) * it.q;
      var g = isNaN(num(it.gst)) ? 18 : num(it.gst);
      sub += line; gst += Math.round(line * g / 100);
      ship = Math.max(ship, Math.round(num(it.ship) * 100));
      gmax = Math.max(gmax, g);
      disp = Math.max(disp, isNaN(num(it.disp)) ? 3 : num(it.disp));
    });
    gst += Math.round(ship * gmax / 100);
    var base = sub + ship + gst, payfee = PAY.online ? Math.round(base / (1 - PAY.pct / 100)) - base : 0;  // server bhi yahi formula
    return { sub: sub / 100, ship: ship / 100, gst: gst / 100, payfee: payfee / 100, total: (base + payfee) / 100, disp: disp };
  }

  function add(p){
    if(!enabled() || !sellable(p)) return false;
    /* m = model (ya category): ek hi naam wale alag products ko alag rakhta hai */
    var c = load(), k = p.k || p.n, m = String(p.m || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    for(var i = 0; i < c.length; i++){ if(c[i].k === k && (!m || !c[i].m || c[i].m === m) && c[i].p === num(p.p)){ c[i].q = Math.min(MAX_QTY, c[i].q + 1); save(c); open(); return true; } }
    if(c.length >= MAX_ITEMS){ alert('Maximum ' + MAX_ITEMS + ' products per order. Please WhatsApp us for larger orders.'); return false; }
    c.push({ k: k, m: m, n: p.dn || p.n, p: num(p.p), ship: num(p.ship), gst: isNaN(num(p.gst)) ? 18 : num(p.gst),
             disp: isNaN(num(p.disp)) ? 3 : num(p.disp), img: p.img || '', url: p.url || '', q: 1 });
    save(c); open(); return true;
  }
  window.wtpeAddToCart = add;
  window.wtpeAddFromBtn = function(b){
    var d = b.dataset;
    add({ k: d.k, m: d.m, dn: d.n, p: d.p, ship: d.ship, gst: d.gst, disp: d.disp, img: d.img, url: location.pathname });
  };

  /* ---------- UI ---------- */
  var css = '.wcfab{position:fixed;left:16px;bottom:16px;z-index:898;background:#ff9900;color:#111;border:0;border-radius:30px;padding:11px 16px;font:700 14px Inter,Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;display:none}'+
    '.wcfab b{background:#0b2545;color:#fff;border-radius:12px;padding:1px 8px;margin-left:6px}'+
    '.wcov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483000;display:none}.wcov.open{display:block}'+
    '.wcp{position:fixed;top:0;right:0;height:100%;width:min(440px,100%);background:#fff;z-index:2147483001;display:flex;flex-direction:column;transform:translateX(100%);transition:transform .2s;font:14px/1.5 Inter,Arial,sans-serif;color:#111}'+
    '.wcp.open{transform:none}.wch{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#0b2545;color:#fff}.wch h3{margin:0;font-size:17px}'+
    '.wch button{background:none;border:0;color:#fff;font-size:26px;cursor:pointer;line-height:1}.wcb{flex:1;overflow:auto;padding:12px 16px}'+
    '.wci{display:flex;gap:10px;border-bottom:1px solid #eee;padding:10px 0}.wci img{width:56px;height:56px;object-fit:contain;border:1px solid #eee;border-radius:6px;background:#fafafa}'+
    '.wci .t{flex:1;min-width:0}.wci .t div{font-weight:600;font-size:13px;overflow-wrap:anywhere}.wci .pr{color:#b12704;font-weight:700}'+
    '.wcq{display:flex;align-items:center;gap:6px;margin-top:4px}.wcq button{width:28px;height:28px;border:1px solid #ccc;background:#f6f6f6;border-radius:6px;cursor:pointer;font-size:15px}'+
    '.wcq .rm{width:auto;padding:0 8px;color:#b12704;background:#fff;font-size:12px}'+
    '.wct{background:#f6f8fb;border-radius:8px;padding:10px 12px;margin-top:12px}.wct div{display:flex;justify-content:space-between;padding:2px 0}.wct .g{font-weight:800;font-size:16px;border-top:1px solid #dde3ea;margin-top:4px;padding-top:6px}'+
    '.wcf label{display:block;font-size:12px;font-weight:600;margin:9px 0 3px;color:#333}.wcf input,.wcf textarea,.wcf select{width:100%;box-sizing:border-box;border:1px solid #ccd3db;border-radius:6px;padding:9px;font:14px Inter,Arial,sans-serif}'+
    '.wcf .row{display:flex;gap:8px}.wcf .row>div{flex:1}.wcagree{display:flex;gap:8px;align-items:flex-start;background:#fff7e6;border:1px solid #f3d38a;border-radius:8px;padding:10px;margin-top:12px;font-size:13px}'+
    '.wcagree input{width:auto;margin-top:3px}.wcbtn{display:block;width:100%;background:#ff9900;border:0;border-radius:8px;padding:13px;font:800 15px Inter,Arial,sans-serif;cursor:pointer;margin-top:12px}'+
    '.wcbtn.sec{background:#eef2f7}.wcbtn:disabled{opacity:.6;cursor:wait}.wcerr{color:#b12704;font-weight:600;margin-top:8px}.wcok{text-align:center;padding:10px 0}.wcok h4{font-size:19px;margin:6px 0;color:#067d62}'+
    '.wtpe-atc{display:none}.wtpe-atc.on{display:inline-flex}.wcnote{font-size:12px;color:#565959;margin-top:6px}';

  var fab, ov, panel, view = 'cart', inScreen = false;
  function build(){
    if(panel) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    fab = document.createElement('button'); fab.className = 'wcfab'; fab.type = 'button'; fab.onclick = open;
    ov = document.createElement('div'); ov.className = 'wcov'; ov.onclick = close;
    panel = document.createElement('div'); panel.className = 'wcp'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Cart');
    document.body.appendChild(fab); document.body.appendChild(ov); document.body.appendChild(panel);
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });
  }
  function badge(){
    if(!panel) return;
    var c = load(), n = 0; c.forEach(function(i){ n += i.q; });
    fab.innerHTML = '🛒 Cart<b>' + n + '</b>';
    fab.style.display = (enabled() && n > 0) ? 'block' : 'none';
    /* home page par Share/WhatsApp/Call buttons ke upar rakho, warna neeche kone me */
    fab.style.bottom = document.querySelector('.wtp-share-fab,.float-cta') ? '216px' : '16px';
  }
  function open(){ if(!enabled()) return; build(); view = 'cart'; render(); ov.classList.add('open'); panel.classList.add('open'); }
  function close(){ if(!panel) return; ov.classList.remove('open'); panel.classList.remove('open'); }
  window.wtpeOpenCart = open;

  function head(t){ return '<div class="wch"><h3>' + t + '</h3><button type="button" aria-label="Close" data-a="close">×</button></div>'; }
  function totalsHTML(t){
    return '<div class="wct"><div><span>Products</span><span>' + rupee(t.sub) + '</span></div>' +
      '<div><span>Shipping</span><span>' + rupee(t.ship) + '</span></div>' +
      '<div><span>GST</span><span>' + rupee(t.gst) + '</span></div>' +
      (t.payfee > 0 ? '<div><span>Online payment charges (' + PAY.pct + '%)</span><span>' + rupee(t.payfee) + '</span></div>' : '') +
      '<div class="g"><span>Total</span><span>' + rupee(t.total) + '</span></div></div>';
  }

  function render(){
    inScreen = false;
    var c = load(), h = '';
    if(view === 'cart'){
      h += head('🛒 Your Cart') + '<div class="wcb">';
      if(!c.length){ h += '<p>Your cart is empty.</p></div>'; panel.innerHTML = h; return; }
      c.forEach(function(it, i){
        h += '<div class="wci">' + (it.img ? '<img src="' + esc(it.img) + '" alt="">' : '') +
          '<div class="t"><div>' + esc(it.n) + '</div>' + (it.m && String(it.n).toLowerCase().indexOf(it.m.toLowerCase()) < 0 ? '<small style="display:block;color:#565959">' + esc(it.m) + '</small>' : '') + '<span class="pr">' + rupee(it.p) + '</span> <small>+ GST</small>' +
          '<div class="wcq"><button type="button" data-a="dec" data-i="' + i + '">−</button><b>' + it.q + '</b>' +
          '<button type="button" data-a="inc" data-i="' + i + '">+</button><button type="button" class="rm" data-a="rm" data-i="' + i + '">Remove</button></div></div></div>';
      });
      var t = totals(c);
      h += totalsHTML(t) + '<p class="wcnote">Dispatch within ' + t.disp + ' working days · GST invoice included</p>' +
        '<button type="button" class="wcbtn" data-a="checkout">Checkout →</button></div>';
    } else if(view === 'form'){
      var s = {}; try{ s = JSON.parse(ls('wtpe_ship') || '{}'); }catch(e){}
      var f = function(id, lab, type, extra){ return '<label for="wc_' + id + '">' + lab + '</label><input id="wc_' + id + '" type="' + (type || 'text') + '" value="' + esc(s[id] || '') + '" ' + (extra || '') + '>'; };
      h += head('Delivery details') + '<div class="wcb wcf">' +
        f('name', 'Full name *', 'text', 'autocomplete="name" maxlength="80"') +
        '<div class="row"><div>' + f('phone', 'Mobile *', 'tel', 'inputmode="numeric" maxlength="10" autocomplete="tel-national"') + '</div><div>' + f('email', 'Email *', 'email', 'autocomplete="email" maxlength="100"') + '</div></div>' +
        '<label for="wc_addr">Full address *</label><textarea id="wc_addr" rows="3" maxlength="300" autocomplete="street-address">' + esc(s.addr || '') + '</textarea>' +
        '<div class="row"><div>' + f('city', 'City *', 'text', 'maxlength="60"') + '</div><div>' + f('pin', 'Pincode *', 'text', 'inputmode="numeric" maxlength="6"') + '</div></div>' +
        f('state', 'State *', 'text', 'maxlength="40"') +
        '<div class="row"><div>' + f('gstin', 'GSTIN (optional)', 'text', 'maxlength="15" style="text-transform:uppercase"') + '</div><div>' + f('biz', 'Business name (for GST)', 'text', 'maxlength="100"') + '</div></div>' +
        totalsHTML(totals(c)) +
        '<label class="wcagree"><input type="checkbox" id="wc_agree"><span>I understand that orders <b>cannot be cancelled or refunded</b> after placing. Damaged or wrong items are replaced only if reported within 48 hours with an unboxing video. <a href="/cancellation-refund-policy.html" target="_blank">Read policy</a></span></label>' +
        '<div class="wcerr" id="wc_err"></div>' +
        '<button type="button" class="wcbtn" id="wc_place" data-a="place">' + placeLabel(c) + '</button>' +
        '<button type="button" class="wcbtn sec" data-a="back">← Back to cart</button></div>';
    }
    panel.innerHTML = h;
  }

  function val(id){ var e = document.getElementById('wc_' + id); return e ? String(e.value || '').trim() : ''; }
  function validate(){
    var d = { name: val('name'), phone: val('phone').replace(/\D/g, '').slice(-10), email: val('email'), addr: val('addr'),
              city: val('city'), pin: val('pin').replace(/\D/g, ''), state: val('state'), gstin: val('gstin').toUpperCase(), biz: val('biz') };
    ls('wtpe_ship', JSON.stringify(d));
    if(d.name.length < 2) return 'Please enter your name.';
    if(!/^[6-9]\d{9}$/.test(d.phone)) return 'Please enter a valid 10-digit mobile number.';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return 'Please enter a valid email address.';
    if(d.addr.length < 10) return 'Please enter your full address.';
    if(d.city.length < 2) return 'Please enter your city.';
    if(!/^[1-9]\d{5}$/.test(d.pin)) return 'Please enter a valid 6-digit pincode.';
    if(d.state.length < 2) return 'Please enter your state.';
    if(d.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(d.gstin)) return 'GSTIN looks invalid (15 characters).';
    if(!document.getElementById('wc_agree').checked) return 'Please tick the policy box to continue.';
    return d;
  }

  function jsonp(url, cb){
    var fn = 'wco_' + Math.floor(Math.random() * 1e9), sc = document.createElement('script'), done = false;
    function fin(r){ if(done) return; done = true; try{ delete window[fn]; sc.remove(); }catch(e){} cb(r); }
    window[fn] = fin; sc.src = url + '&callback=' + fn; sc.onerror = function(){ fin({ ok: false, error: 'network' }); };
    document.body.appendChild(sc); setTimeout(function(){ fin({ ok: false, error: 'timeout' }); }, 25000);
  }

  function place(){
    var d = validate(), err = document.getElementById('wc_err');
    if(typeof d === 'string'){ err.textContent = d; return; }
    err.textContent = '';
    var c = load(), btn = document.getElementById('wc_place'), est = totals(c);
    btn.disabled = true; btn.textContent = 'Placing your order…';
    var items = c.map(function(i){ return { n: i.k, q: i.q, m: i.m || '', p: i.p }; });
    var u = ORDER_URL + '?action=createOrder&items=' + encodeURIComponent(JSON.stringify(items));
    Object.keys(d).forEach(function(k){ u += '&' + k + '=' + encodeURIComponent(d[k]); });
    u += '&agree=1&page=' + encodeURIComponent(location.pathname);
    jsonp(u, function(r){
      if(!r || !r.ok){
        btn.disabled = false; btn.textContent = placeLabel(c);
        var m = { network: 'Could not connect. Please check your internet and try again.', timeout: 'The server did not respond. Please try again.',
                  busy: 'We are receiving many orders right now. Please try again in 2 minutes.', quote: 'Some items are now available on quotation only: ', notfound: 'Some items are no longer available: ' };
        err.textContent = (m[r && r.error] || ('Order could not be placed: ' + ((r && r.error) || 'unknown'))) + ((r && r.items) ? r.items.join(', ') : '');
        return;
      }
      save([]);
      try{ /* "My Orders" ke liye is device par order yaad rakho */
        var mo = JSON.parse(ls('wtpe_orders') || '[]'); if(!Array.isArray(mo)) mo = [];
        var cnt = 0; c.forEach(function(i){ cnt += i.q; });
        mo.push({ id: r.orderId, date: new Date().toLocaleDateString('en-IN'), total: r.total, items: cnt, disp: r.disp, phone: d.phone });
        ls('wtpe_orders', JSON.stringify(mo.slice(-30)));
      }catch(e){}
      if(r.rzp){ LAST = { r: r, d: d }; remember(r.orderId, { rzp: r.rzp });
        /* Price Sheet me badal gaya ho to pehle customer ko naya total dikhao, phir hi pay */
        if(Math.abs(Number(r.total) - Number(est.total)) >= 0.5){
          return screen('Price updated', '🔄', 'Some prices or charges have changed since this page was loaded. Please check the updated total below before paying.', r,
            '<button type="button" class="wcbtn" data-a="payagain">Pay ' + rupee(r.total) + '</button>' + waBtn('Hello WTPESTORE, I have a question about order ' + r.orderId));
        }
        return pay(r, d); }
      if(r.payError) return screen('Payment could not start', '⚠️', 'Your order is saved, but online payment could not start right now. Please message us on WhatsApp with your Order ID and we will send you a payment link.', r,
        waBtn('Hello WTPESTORE, online payment did not start for order ' + r.orderId + '. Total ' + rupee(r.total) + '. Please send a payment link.'));
      var wa = 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent('Hello WTPESTORE, I have placed order ' + r.orderId + '. Total ' + rupee(r.total) + '. Please share payment details.');
      panel.innerHTML = head('Order received ✅') + '<div class="wcb"><div class="wcok"><div style="font-size:40px">✅</div><h4>Order ID: ' + esc(r.orderId) + '</h4>' +
        '<p>Thank you! Your order has been placed.</p></div>' + totalsHTML(r) +
        '<p class="wcnote">Our team will contact you shortly for payment and dispatch. For a faster response, message us on WhatsApp.</p>' +
        '<a class="wcbtn" style="text-align:center;text-decoration:none;color:#111" href="' + wa + '" target="_blank" rel="noopener">💬 Confirm on WhatsApp</a></div>';
    });
  }

  function placeLabel(c){ return PAY.online ? ('Place Order & Pay ' + rupee(totals(c).total)) : 'Place Order'; }

  /* ---------- Razorpay ---------- */
  var LAST = null;
  function remember(id, extra){
    try{ var mo = JSON.parse(ls('wtpe_orders') || '[]'); mo.forEach(function(o){ if(o.id === id){ for(var k in extra) o[k] = extra[k]; } }); ls('wtpe_orders', JSON.stringify(mo)); }catch(e){}
  }
  function loadRzp(cb){
    if(window.Razorpay) return cb(true);
    var sc = document.createElement('script'); sc.src = 'https://checkout.razorpay.com/v1/checkout.js';
    sc.onload = function(){ cb(!!window.Razorpay); }; sc.onerror = function(){ cb(false); }; document.head.appendChild(sc);
  }
  function screen(title, icon, msg, r, buttons){
    build(); inScreen = true; ov.classList.add('open'); panel.classList.add('open');
    panel.innerHTML = head(title) + '<div class="wcb"><div class="wcok"><div style="font-size:40px">' + icon + '</div><h4>Order ID: ' + esc(r.orderId) + '</h4><p>' + msg + '</p></div>' +
      (r.sub != null ? totalsHTML(r) : (r.total > 0 ? '<div class="wct"><div class="g"><span>Total</span><span>' + rupee(r.total) + '</span></div></div>' : '')) + buttons + '</div>';
  }
  function waBtn(text){ return '<a class="wcbtn sec" style="text-align:center;text-decoration:none;color:#111" href="https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">💬 WhatsApp us</a>'; }
  function pay(r, d){
    LAST = { r: r, d: d }; window.WTPE_BUSY = true;
    loadRzp(function(ok){
      if(!ok){ return screen('Payment not started', '⚠️', 'Your order is saved, but the payment window could not open. Please check your internet and tap Pay Now.', r,
                   '<button type="button" class="wcbtn" data-a="payagain">Pay Now ' + rupee(r.total) + '</button>' + waBtn('Hello WTPESTORE, I need help paying for order ' + r.orderId)); }
      var rz = new window.Razorpay({
        key: r.rzp.key, amount: r.rzp.amount, currency: 'INR', order_id: r.rzp.order_id,
        name: 'WTPESTORE', description: 'Order ' + r.orderId,
        prefill: { name: (d && d.name) || '', email: (d && d.email) || '', contact: (d && d.phone) || '' },
        notes: { order_id: r.orderId }, theme: { color: '#0b2545' },
        handler: function(resp){
          screen('Confirming payment…', '⏳', 'Please wait, do not close this page.', r, '');
          jsonp(ORDER_URL + '?action=verifyPayment&id=' + encodeURIComponent(r.orderId) + '&rzp_order_id=' + encodeURIComponent(resp.razorpay_order_id) +
                '&rzp_payment_id=' + encodeURIComponent(resp.razorpay_payment_id) + '&rzp_signature=' + encodeURIComponent(resp.razorpay_signature), function(v){
            if(v && v.ok){ remember(r.orderId, { paid: true }); LAST = null; try{ window.wtpeConv && wtpeConv('purchase', r.total, r.orderId); }catch(e){}
              return screen('Payment successful ✅', '✅', 'Thank you! We have received your payment. A confirmation email is on its way. We will share the courier tracking number once your order ships.', r,
                '<button type="button" class="wcbtn sec" data-a="close">Continue shopping</button>'); }
            screen('Payment received — confirming', '⏳', 'Your payment went through. Our system will confirm it within 15 minutes. Payment ID: ' + esc(resp.razorpay_payment_id), r,
              waBtn('Hello WTPESTORE, I paid for order ' + r.orderId + '. Payment ID ' + resp.razorpay_payment_id));
          });
        },
        modal: { ondismiss: function(){
          screen('Payment pending', '🕒', 'Your order is saved but payment is not complete yet. Tap Pay Now to complete it.', r,
            '<button type="button" class="wcbtn" data-a="payagain">Pay Now ' + rupee(r.total) + '</button>' + waBtn('Hello WTPESTORE, I need help paying for order ' + r.orderId));
        } }
      });
      rz.on('payment.failed', function(){ /* Razorpay khud retry dikhata hai; band karne par ondismiss chalega */ });
      rz.open();
    });
  }
  /* My Orders se "Pay Now" */
  window.wtpePayAgain = function(id){
    try{ var mo = JSON.parse(ls('wtpe_orders') || '[]'), o = mo.filter(function(x){ return x.id === id; })[0], s = JSON.parse(ls('wtpe_ship') || '{}');
      if(o && o.rzp){ pay({ orderId: o.id, total: o.total, rzp: o.rzp }, s); return true; } }catch(e){}
    return false;
  };

  function onClick(e){
    var a = e.target.closest && e.target.closest('[data-a]'); if(!a || !panel.contains(a)) return;
    var c = load(), i = +a.getAttribute('data-i'), act = a.getAttribute('data-a');
    if(act === 'close') return close();
    if(act === 'inc'){ c[i].q = Math.min(MAX_QTY, c[i].q + 1); save(c); render(); }
    if(act === 'dec'){ c[i].q--; if(c[i].q < 1) c.splice(i, 1); save(c); render(); }
    if(act === 'rm'){ c.splice(i, 1); save(c); render(); }
    if(act === 'checkout'){ view = 'form'; render(); }
    if(act === 'back'){ view = 'cart'; render(); }
    if(act === 'place') place();
    if(act === 'payagain' && LAST) pay(LAST.r, LAST.d);
  }

  function init(){
    if(!enabled()) return;
    build(); panel.addEventListener('click', onClick); badge();
    /* Reminder email ka "Pay Now" link: ?pay=ORDERID&t=TOKEN */
    try{
      var qs = new URLSearchParams(location.search), pid = qs.get('pay'), ptk = qs.get('t');
      if(pid && ptk){
        try{ history.replaceState(null, '', location.pathname); }catch(e){}
        screen('Loading your order…', '⏳', 'Please wait…', { orderId: pid, total: 0 }, '');
        jsonp(ORDER_URL + '?action=payOrder&id=' + encodeURIComponent(pid) + '&t=' + encodeURIComponent(ptk), function(r){
          if(r && r.ok){ var d = { name: r.prefill.name, email: r.prefill.email, phone: r.prefill.phone }; LAST = { r: r, d: d }; return pay(r, d); }
          if(r && r.error === 'done') return screen('Already paid ✅', '✅', 'This order is already ' + esc(r.status || 'paid') + '. Thank you!', { orderId: pid, total: 0 }, '<button type="button" class="wcbtn sec" data-a="close">Continue shopping</button>');
          screen('Link not valid', '⚠️', 'This payment link is not valid or has expired. Please message us on WhatsApp with your Order ID.', { orderId: pid, total: 0 }, waBtn('Hello WTPESTORE, I need help paying for order ' + pid));
        });
      }
    }catch(e){}
    jsonp(ORDER_URL + '?action=payInfo', function(r){ if(r && r.ok){ PAY.online = !!r.online; if(r.feePct) PAY.pct = r.feePct; if(panel.classList.contains('open') && !inScreen) render(); } });
    var bs = document.querySelectorAll('.wtpe-atc'); for(var i = 0; i < bs.length; i++){ bs[i].classList.add('on'); bs[i].style.display = ''; }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
