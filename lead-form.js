/* WTPESTORE quick enquiry: mobile number + product. Used on price lists and blog posts.
   Same two destinations as the other enquiry forms (leads Apps Script + FormSubmit email).
   Also counts WhatsApp / call clicks on pages that do not load cart.js. */
(function () {
  function ga(n, p) { try { if (typeof window.gtag === 'function') gtag('event', n, p || {}); } catch (e) {} }
  if (!window.WTPE_CLICKS) {
    window.WTPE_CLICKS = 1;
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
      var h = a.getAttribute('href') || '', k = /^tel:/i.test(h) ? 'call_click' : /wa\.me\/\d|api\.whatsapp\.com\/send\/?\?phone|whatsapp:\/\/send\?phone/i.test(h) ? 'whatsapp_click' : '';
      if (k) ga(k, { page_path: location.pathname });
    }, true);
  }
  function init() {
    if (document.getElementById('qEnq') || document.getElementById('chemEnq')) return;
    var h1 = document.querySelector('h1'); if (!h1) return;
    var list = /price-list\.html$/.test(location.pathname) && !/\/blog\//.test(location.pathname), art = document.querySelector('article');
    if (!list && !art) return;
    var topic = h1.textContent.replace(/\s+/g, ' ').trim().slice(0, 120);
    var st = document.createElement('style');
    st.textContent = '.qeq{background:#fff;border:1px solid #d5d9d9;border-left:4px solid #ff9900;border-radius:12px;padding:16px 18px;margin:20px 0;scroll-margin-top:125px;font-family:inherit}.qeq .t{font-size:18px;font-weight:700;color:#0B2A4A;margin:0 0 2px}.qeq .d{margin:0 0 12px;font-size:14px;color:#51606e}.qeq form{display:grid;grid-template-columns:1.3fr 1fr auto;gap:10px;align-items:end;margin:0}.qeq label{font-size:13px;font-weight:600;color:#0B2A4A;display:block;margin:0}.qeq input{width:100%;box-sizing:border-box;margin:4px 0 0;padding:10px;border:1px solid #c5ccd3;border-radius:8px;font:inherit;font-size:16px;font-weight:400;background:#fff;color:#111}.qeq button{background:#ff9900;color:#111;border:0;border-radius:8px;padding:12px 20px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;min-height:44px}.qeq .r{grid-column:1/-1;font-size:14px;min-height:0;margin:0}.qeq .hp{position:absolute;left:-9999px}.qeq-l{display:inline-block;background:#ff9900;color:#111!important;font-weight:700;font-size:14px;text-decoration:none!important;border-radius:8px;padding:10px 16px;margin:0 0 4px}@media(max-width:640px){.qeq form{grid-template-columns:1fr}}';
    document.head.appendChild(st);
    var s = document.createElement('section'); s.className = 'qeq'; s.id = 'qEnq'; s.setAttribute('aria-label', 'Quick enquiry');
    s.innerHTML = '<p class="t">Get the best price</p><p class="d">Share your mobile number. We will call or WhatsApp you with price, GST and freight.</p><form novalidate>' +
      '<label>Product or requirement<input name="i" list="qEqL" autocomplete="off" placeholder="e.g. water softener for a 4 person home"></label>' +
      '<label>Mobile / WhatsApp *<input name="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="10 digit number"></label>' +
      '<button type="submit">Get price</button><input class="hp" name="w" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="r" role="status"></div></form>';
    var tb = list && document.querySelector('table');
    if (tb) {
      var dl = document.createElement('datalist'); dl.id = 'qEqL';
      [].slice.call(document.querySelectorAll('table tbody tr td:first-child'), 0, 120).forEach(function (td) { var o = document.createElement('option'); o.value = td.textContent.trim(); dl.appendChild(o); });
      s.appendChild(dl);
      var last = document.querySelectorAll('table'), box = last[last.length - 1]; box = box.parentNode.style.overflowX ? box.parentNode : box; box.parentNode.insertBefore(s, box.nextSibling);
      var a = document.createElement('a'); a.className = 'qeq-l'; a.href = '#qEnq'; a.textContent = 'Get the best price';
      var fb = tb.parentNode.style.overflowX ? tb.parentNode : tb; var p = document.createElement('p'); p.appendChild(a); fb.parentNode.insertBefore(p, fb);
    } else if (art) {
      var hs = [].filter.call(art.querySelectorAll('h2'), function (h) { return h.parentNode === art; });
      if (hs.length > 3) art.insertBefore(s, hs[3]); else art.appendChild(s);
    } else { h1.parentNode.appendChild(s); }
    var f = s.querySelector('form'), r = s.querySelector('.r'), b = s.querySelector('button');
    var say = function (c, t) { r.style.color = c; r.textContent = t; };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.elements.w.value) return;
      var ph = f.elements.p.value.trim(), dg = ph.replace(/\D/g, '');
      if (dg.length < 10 || dg.length > 15 || /^(\d)\1+$/.test(dg)) { say('#c0392b', 'Please enter a valid mobile number.'); f.elements.p.focus(); return; }
      var it = f.elements.i.value.trim() || topic, L = location.href.split('#')[0];
      b.disabled = true; say('#555', 'Sending…');
      try { var u = new URLSearchParams(); u.append('Name', 'Customer'); u.append('Phone', ph); u.append('Product', it); u.append('Quantity', ''); u.append('Message', 'Quick enquiry from page: ' + topic); u.append('Page', L); u.append('Link', L);
        fetch('https://script.google.com/macros/s/AKfycbzMzEEmrxHPXNH9wFq4yTet4OzZq54ZkIkR5fSmSxNK13oft6L8D7TibHVkn6lU4aa5/exec', { method: 'POST', mode: 'no-cors', body: u }).catch(function () {}); } catch (x) {}
      fetch('https://formsubmit.co/ajax/aquazone350@gmail.com', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ Phone: ph, Product: it, Page: L, _subject: 'WTPESTORE Enquiry: ' + it }) })
        .then(function (x) { if (!x.ok) throw 0; return x.json(); })
        .then(function () { say('#067d62', 'Thank you. We have received your number and will contact you shortly.'); f.elements.p.value = ''; b.disabled = false;
          if (window.wtpeConv) wtpeConv('lead'); else ga('generate_lead', { method: 'quick_form', page_path: location.pathname }); })
        .catch(function () { b.disabled = false; say('#c0392b', 'Could not send. Please WhatsApp us on +91 98991 93589.'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
