/* Page behaviour for /plant-calculators.html. Sizing maths lives in plant-calc.js */
(function () {
  var C = window.WTPCALC, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var last = {}, touched = {}, cur = 'ro';
  function read(id) {
    var o = {};
    $$('[data-k]', $('#c-' + id)).forEach(function (i) { var v = i.type === 'checkbox' ? i.checked : i.value; if (i.type === 'number') v = v === '' ? null : +v; else if (i.dataset.num) v = +v; o[i.dataset.k] = v; });
    return o;
  }
  function fill(id, o) { $$('[data-k]', $('#c-' + id)).forEach(function (i) { if (!(i.dataset.k in o)) return; if (i.type === 'checkbox') i.checked = o[i.dataset.k] === '1'; else i.value = o[i.dataset.k]; }); }
  function run(id) {
    var o = read(id), box = $('#r-' + id), r;
    if (id === 'ro' && o.recovery === null) o.recovery = 0;
    var miss = $$('input[required]', $('#c-' + id)).filter(function (i) { return i.value === ''; });
    r = miss.length ? { error: 'Please enter: ' + miss.map(function (i) { return i.closest('label').firstChild.textContent.trim(); }).join(', ') + '.' } : C[id](o);
    if (r.error) { box.innerHTML = '<p class="err">' + esc(r.error) + '</p>'; last[id] = null; return; }
    last[id] = r;
    box.innerHTML = '<p class="eg">' + (touched[id] ? 'Your result' : 'Example result. Change the values to match your site.') + '</p><h3>' + esc(r.title) + '</h3><dl>' +
      r.rows.map(function (x) { return '<div' + (x[2] ? ' class="key"' : '') + '><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (r.warn.length ? '<ul class="warn">' + r.warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
      '<details><summary>How this was calculated</summary><ul>' + r.how.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></details>' +
      '<p class="acts"><a class="go" href="' + r.link[0] + '">' + esc(r.link[1]) + '</a><button type="button" data-a="copy">Copy link</button><button type="button" data-a="print">Print / PDF</button></p>';
    $('#leadFor').textContent = r.title;
  }
  function link(id) { var o = read(id), q = Object.keys(o).filter(function (k) { return o[k] !== null && o[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(o[k] === true ? 1 : o[k] === false ? 0 : o[k]); }).join('&'); return location.origin + location.pathname + '?calc=' + id + '&' + q; }
  function show(id, focus) {
    cur = id;
    $$('.tab').forEach(function (t) { var on = t.dataset.t === id; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $$('.calc').forEach(function (c) { c.hidden = c.id !== 'c-' + id; });
    $('#leadOk').hidden = true; run(id);
  }
  $$('.tab').forEach(function (t, i, a) {
    t.addEventListener('click', function () { show(t.dataset.t); });
    t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show(a[(i + d + a.length) % a.length].dataset.t, true); } });
  });
  $$('.calc').forEach(function (c) {
    var id = c.id.slice(2);
    c.addEventListener('input', function (e) { if (e.target.dataset.k) { if (!touched[id]) { touched[id] = 1; try { gtag('event', 'calculator_use', { calculator: id }); } catch (x) {} } sync(); run(id); } });
    c.addEventListener('submit', function (e) { e.preventDefault(); });
    c.addEventListener('click', function (e) {
      var a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'print') return window.print();
      var u = link(id), b = e.target, ok = function () { b.textContent = 'Link copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { prompt('Copy this link:', u); }); else prompt('Copy this link:', u);
    });
  });
  function sync() { var k = $('#c-stp [data-k=kld]'), p = $('#c-stp [data-k=people]'), on = k.value !== ''; p.disabled = on; $('#c-stp [data-k=use]').disabled = on; }
  /* quotation request: same Leads script as before */
  function src() { try { var s = JSON.parse(localStorage.getItem('wtpe_src') || 'null'); return s ? s.v + (s.l ? ' → ' + s.l : '') : 'Direct'; } catch (e) { return ''; } }
  $('#lead').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target.elements, m = $('#leadMsg'), raw = f.mb.value.replace(/\D/g, ''), no = raw.slice(-10), intl = /^\s*(\+|00)/.test(f.mb.value) && !/^\s*(\+|00)91/.test(f.mb.value);
    var say = function (t) { m.textContent = t; m.hidden = !t; }; say('');
    if (!last[cur]) return say('Please complete the calculator first.');
    if (intl ? raw.length < 8 : !/^[6-9]\d{9}$/.test(no)) return say('Please enter a valid mobile number.');
    var em = f.em.value.trim(); if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return say('Please enter a valid email address.');
    var p = { action: 'lead', phone: intl ? '+' + raw.replace(/^00/, '') : no, name: f.nm.value, email: em, interest: last[cur].summary.slice(0, 200), source: 'Calculator', page: link(cur), via: src() };
    var q = Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'), b = $('#lead button'); b.disabled = true;
    fetch('https://script.google.com/macros/s/AKfycbzzi3a8MZGV5_f-nt-hYA29OCn50ir3KD8WX66mNJTn4dhzOKYr1zkAv5w9aYlXD2dG/exec?' + q, { mode: 'no-cors' })
      .then(function () { $('#leadOk').hidden = false; try { gtag('event', 'generate_lead', { page: 'calculator' }); } catch (x) {} }, function () { say('Could not send. Please use the WhatsApp button.'); })
      .then(function () { b.disabled = false; });
  });
  $('#wa').addEventListener('click', function () { this.href = 'https://wa.me/919899193589?text=' + encodeURIComponent('Hello WTPESTORE, I used your plant calculator.\n' + (last[cur] ? last[cur].summary + '\n' + link(cur) + '\n' : '') + 'Please send me a quotation.'); });
  var q = new URLSearchParams(location.search), id = q.get('calc') || location.hash.slice(1), o = {};
  if (C[id] && $('#c-' + id)) { q.forEach(function (v, k) { o[k] = v; }); if (q.get('calc')) { fill(id, o); touched[id] = 1; } } else id = 'ro';
  if (window.innerWidth > 820 || q.get('calc')) $$('.adv').forEach(function (d) { d.open = true; });
  sync(); show(id);
})();
