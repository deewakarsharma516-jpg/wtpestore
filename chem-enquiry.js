/* Enquiry form for chemical pages. Same two destinations as the other enquiry forms on the site
   (leads Apps Script + FormSubmit email). Mounts just before .endcta, and adds an "Enquiry" button near the price. */
(function () {
  function init() {
    if (document.getElementById('chemEnq')) return;
    var h1 = document.querySelector('h1'); if (!h1) return;
    var codeEl = document.querySelector('.code');
    var m = codeEl ? codeEl.textContent.match(/ZS-[A-Z]{2}-\d+/) : null;
    var prod = h1.textContent.trim() + (m ? ' (' + m[0] + ')' : '');
    var st = document.createElement('style');
    st.textContent = '.ceq{background:#fff;border:1px solid #d5d9d9;border-radius:12px;padding:18px;margin:26px 0;scroll-margin-top:80px}.ceq h2{margin:0 0 4px}.ceq p{margin:0 0 10px;font-size:14px;color:#51606e}.ceq .g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ceq label{font-size:13px;font-weight:600;color:#0B2A4A;display:block}.ceq input,.ceq textarea{width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #c5ccd3;border-radius:8px;font:inherit;font-size:16px;background:#fff;color:#111}.ceq .w{grid-column:1/-1}.ceq button{background:#ff9900;color:#111;border:0;border-radius:8px;padding:12px 20px;font-weight:700;font-size:15px;cursor:pointer;margin-top:12px}.ceq .r{font-size:14px;margin-top:10px;min-height:20px}@media(max-width:560px){.ceq .g{grid-template-columns:1fr}}';
    document.head.appendChild(st);
    var s = document.createElement('section'); s.className = 'ceq'; s.id = 'chemEnq';
    s.innerHTML = '<h2>Get a quotation</h2><p>Tell us what you need. We will reply with price, dose advice and freight to your location.</p><form novalidate><div class="g">' +
      '<label>Name *<input name="n" autocomplete="name"></label><label>Phone / WhatsApp *<input name="p" type="tel" autocomplete="tel"></label>' +
      '<label>Product<input name="i"></label><label>Quantity required<input name="q" placeholder="e.g. 50 kg per month"></label>' +
      '<label class="w">Plant details (optional)<textarea name="m" rows="2" placeholder="Plant capacity, water TDS / hardness, delivery city"></textarea></label></div>' +
      '<button type="submit">Send enquiry</button><div class="r" role="status"></div></form>';
    var end = document.querySelector('.endcta'), foot = document.querySelector('footer');
    if (end) end.parentNode.insertBefore(s, end); else if (foot) foot.parentNode.insertBefore(s, foot); else document.body.appendChild(s);
    var f = s.querySelector('form'), res = s.querySelector('.r'), btn = s.querySelector('button');
    f.elements.i.value = prod;
    var cta = document.querySelector('.cta');
    if (cta && !cta.closest('.endcta')) { var a = document.createElement('a'); a.className = 'btn'; a.href = '#chemEnq'; a.textContent = '📝 Send enquiry'; a.style.cssText = 'background:#ff9900;color:#111'; cta.appendChild(a); }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (k) { return (f.elements[k].value || '').trim(); };
      if (!v('n') || v('p').replace(/\D/g, '').length < 10) { res.style.color = '#c0392b'; res.textContent = 'Please enter your name and a valid phone number.'; return; }
      btn.disabled = true; res.style.color = '#555'; res.textContent = 'Sending…';
      var L = location.href;
      try { var u = new URLSearchParams(); u.append('Name', v('n')); u.append('Phone', v('p')); u.append('Product', v('i')); u.append('Quantity', v('q')); u.append('Message', v('m')); u.append('Page', L); u.append('Link', L);
        fetch('https://script.google.com/macros/s/AKfycbzMzEEmrxHPXNH9wFq4yTet4OzZq54ZkIkR5fSmSxNK13oft6L8D7TibHVkn6lU4aa5/exec', { method: 'POST', mode: 'no-cors', body: u }).catch(function () {}); } catch (x) {}
      fetch('https://formsubmit.co/ajax/aquazone350@gmail.com', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ Name: v('n'), Phone: v('p'), Product: v('i'), ProductLink: L, Quantity: v('q'), Message: v('m'), Page: L, _subject: 'WTPESTORE Enquiry: ' + v('i') }) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function () { res.style.color = '#067d62'; res.textContent = 'Thank you. We have received your enquiry and will contact you shortly.'; ['n', 'p', 'q', 'm'].forEach(function (k) { f.elements[k].value = ''; }); btn.disabled = false; })
        .catch(function () { btn.disabled = false; res.style.color = '#c0392b'; res.textContent = 'Could not send. Please WhatsApp us on +91 98991 93589.'; });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
