/* WTPESTORE — category pages: Add to Cart + click khole poora product page
   (cart.js ke baad load hota hai; Sheet se Courier/GST/Dispatch padhta hai) */
(function(){
  if (typeof window.card !== 'function' || typeof window.openP !== 'function') return;
  var SH = {}, ready = false;
  /* ek hi naam ke alag products: naam + model + daam se sahi courier/GST */
  function info(p){ return SH[key(p.n) + '|' + key(p.model) + '|' + num(p.p)] || SH[key(p.n) + '|' + key(p.c) + '|' + num(p.p)] || SH[key(p.n)]; }
  function key(n){ return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function slug(n){ return ('' + (n || '')).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
  function num(v){ var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : NaN; }
  function canBuy(p){
    var e = info(p);
    return !!(e && p.p > 0 && !isNaN(num(e.ship)) && String(e.ship).trim() !== '' &&
      window.wtpeAddToCart && (!window.WTPE_CART_ON || window.WTPE_CART_ON()));
  }

  /* 1) Card: Get Quote ki jagah Add to Cart (jab product bikne layak ho) */
  var origCard = window.card;
  window.card = function(p){
    var h = origCard(p);
    if (ready && canBuy(p)) {
      h = h.replace(/<button class="pc-q" onclick="event\.stopPropagation\(\);quote\(\d+\)">Get Quote<\/button>/,
        '<button class="pc-q" style="background:#ff9900;color:#111" onclick="event.stopPropagation();wtpeCatAdd(' + p.id + ')">🛒 Add to Cart</button>');
    }
    return h;
  };
  window.wtpeCatAdd = function(id){
    var p = (window.DATA || [])[id]; if (!p) return;
    var e = info(p) || {};
    window.wtpeAddToCart({ k: p.n, m: p.model || p.c || '', n: p.n, p: p.p, ship: e.ship, gst: e.gst, disp: e.disp, img: p.img || '', url: '/products/' + slug(p.n) + '.html' });
  };

  /* 2) Click: poora product page kholo (agar bana hai), warna purani window */
  var origOpen = window.openP, going = false;
  window.addEventListener('pageshow', function(){ going = false; });
  window.openP = function(id){
    var p = (window.DATA || [])[id]; if (!p || going) return;
    var u = '/products/' + slug(p.n) + '.html';
    going = true;
    fetch(u).then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){
      /* asli product page hi kholo; "moved / choose a model" wale chhote page nahi */
      if (t && t.indexOf('noindex') < 0) { location.href = u; } else { going = false; origOpen(id); }
    }).catch(function(){ going = false; origOpen(id); });
  };

  /* 3) Sheet se courier / GST / dispatch padho, phir list dobara banao */
  if (!window.SHEET || typeof window.csvP !== 'function') return;
  fetch(window.SHEET).then(function(r){ return r.text(); }).then(function(t){
    var rows = csvP(t).filter(function(r){ return r.length >= 2 && r.join('').trim(); });
    if (rows.length < 2) return;
    var h = rows[0].map(function(x){ return String(x || '').replace(/^﻿/, '').trim().toLowerCase(); });
    function ix(){ for (var k = 0; k < arguments.length; k++){ var i = h.indexOf(arguments[k]); if (i > -1) return i; } return -1; }
    var ni = ix('product', 'name'), si = ix('courier charge', 'courier', 'shipping', 'shipping charge'),
        mi = ix('model'), ci = ix('category'), pi = ix('price'),
        gi = ix('gst rate', 'gst', 'gst %', 'gst%'), di = ix('dispatch time', 'dispatch', 'dispatch days');
    if (ni < 0 || si < 0) return;
    for (var i = 1; i < rows.length; i++){
      var r = rows[i], n = key(r[ni]); if (!n) continue;
      var o = SH[n] = { ship: String(r[si] || '').trim(), gst: gi > -1 ? String(r[gi] || '').trim() : '', disp: di > -1 ? String(r[di] || '').trim() : '' };
      var pr = pi > -1 ? num(r[pi]) : NaN;
      if (ci > -1) SH[n + '|' + key(r[ci]) + '|' + pr] = o;
      if (mi > -1 && key(r[mi])) SH[n + '|' + key(r[mi]) + '|' + pr] = o;
    }
    ready = true;
    if (typeof window.render === 'function') window.render();
  }).catch(function(){});
})();

/* Enquiry form: email ka khana + lead script ko bhejo (auto quotation PDF) */
(function(){
  function addEmail(){
    var ph = document.getElementById('enqPhone');
    if (!ph || document.getElementById('enqEmail')) return;
    var em = document.createElement('input');
    em.id = 'enqEmail'; em.type = 'email'; em.placeholder = 'Email (for quotation PDF)';
    em.className = ph.className; em.style.cssText = ph.style.cssText; em.style.marginTop = '8px';
    ph.parentNode.insertBefore(em, ph.nextSibling);
  }
  addEmail(); document.addEventListener('DOMContentLoaded', addEmail);
  var orig = window.submitEnquiry;
  if (typeof orig !== 'function') return;
  window.submitEnquiry = function(){
    try {
      var g = function(id){ var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
      var name = g('enqName'), phone = g('enqPhone').replace(/\D/g, '').slice(-10), email = g('enqEmail'), item = g('enqItem');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        var res = document.getElementById('enqResult'); if (res){ res.style.display = 'block'; res.style.color = '#c0392b'; res.textContent = 'Please enter a valid email address, or leave it blank.'; }
        return;
      }
      if (name && /^[6-9]\d{9}$/.test(phone) && window.WTPE_ORDER_URL) {
        var via = ''; try { var s = JSON.parse(localStorage.getItem('wtpe_src') || 'null'); via = s ? s.v + (s.l ? ' → ' + s.l : '') : 'Direct'; } catch(e){}
        var o = { phone: phone, name: name, email: email, interest: item || (document.title || '').split('|')[0], source: 'Category Enquiry', page: location.href, via: via };
        var q = 'action=lead'; for (var k in o) q += '&' + k + '=' + encodeURIComponent(o[k] || '');
        fetch(window.WTPE_ORDER_URL + '?' + q, { mode: 'no-cors' }).catch(function(){});
      }
    } catch(e){}
    var r = orig.apply(this, arguments);
    var em = document.getElementById('enqEmail'); if (em) setTimeout(function(){ em.value = ''; }, 2700);
    return r;
  };
})();

/* ===== Product cards: naam ko seedha product page ka link banao (Google/AI ke liye crawlable) ===== */
(function(){
  var MAP=null;
  function fix(root){ if(!MAP) return; [].forEach.call((root||document).querySelectorAll('a[data-ps]'), function(a){ var u=MAP[a.getAttribute('data-ps')]; if(u){ a.href=u; a.removeAttribute('onclick'); a.onclick=function(e){ e.stopPropagation(); }; } a.removeAttribute('data-ps'); }); }
  try{ fetch('/products/map.json').then(function(r){ return r.ok ? r.json() : {}; }).then(function(m){ MAP=m||{}; fix(); new MutationObserver(function(){ fix(); }).observe(document.body,{childList:true,subtree:true}); }).catch(function(){}); }catch(e){}
})();
