/* WTPESTORE - common header ka menu, cart number aur 2 contact buttons */
(function(){
  var d=document,w=window;
  function n(){try{var t=0;JSON.parse(localStorage.getItem('wtpe_cart')||'[]').forEach(function(x){t+=+x.q||0});d.querySelectorAll('[data-sx-n]').forEach(function(b){b.textContent=t;b.hidden=!t})}catch(e){}}
  /* Enquiry: seedha auto-quotation wale system mein jaati hai */
  var API='https://script.google.com/macros/s/AKfycbzzi3a8MZGV5_f-nt-hYA29OCn50ir3KD8WX66mNJTn4dhzOKYr1zkAv5w9aYlXD2dG/exec',dlg;
  function enq(t){
    if(d.body.classList.contains('wtpe-intl')&&w.wtpeExportQuote)return w.wtpeExportQuote(t||'');
    if(!dlg){
      dlg=d.createElement('dialog');dlg.className='sxq';dlg.setAttribute('aria-labelledby','sxqH');
      dlg.innerHTML='<form novalidate><button type="button" class="x" aria-label="Close">&times;</button><h2 id="sxqH">Get a quotation</h2><p>Tell us what you need. We will email you the price with GST.</p><label>Product, size or capacity<textarea name="interest" rows="2" maxlength="200" required></textarea></label><label>Name<input name="name" maxlength="60" autocomplete="name" required></label><label>Mobile number<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" required></label><label>Email<input name="email" type="email" maxlength="100" autocomplete="email" required></label><p class="er" role="alert" hidden></p><button class="go">Send enquiry</button></form><div class="ok" hidden><h2>Thank you</h2><p>We have received your enquiry. Please check your email for the price. You can also call or WhatsApp us on +91 98991 93589.</p><button type="button" class="go">Close</button></div>';
      d.body.appendChild(dlg);
      var F=dlg.querySelector('form'),er=F.querySelector('.er'),go=F.querySelector('.go');
      dlg.querySelector('.x').onclick=dlg.querySelector('.ok .go').onclick=function(){dlg.close()};
      dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
      F.onsubmit=function(e){e.preventDefault();var v={},bad='';['interest','name','phone','email'].forEach(function(k){v[k]=F.elements[k].value.trim()});v.phone=v.phone.replace(/\D/g,'').slice(-10);
        if(v.interest.length<3)bad='Please enter the product or size you need.';else if(!v.name)bad='Please enter your name.';else if(!/^[6-9]\d{9}$/.test(v.phone))bad='Please enter a valid 10-digit mobile number.';else if(!/^\S+@\S+\.[a-z]{2,}$/i.test(v.email))bad='Please enter a valid email address.';
        er.textContent=bad;er.hidden=!bad;if(bad)return;
        go.disabled=true;go.textContent='Sending...';v.action='lead';v.source='Website';v.page=location.pathname;try{var c=JSON.parse(localStorage.getItem('wtpe_src')||'null');v.via=c&&(c.s||c.h)||''}catch(x){}
        fetch(API,{method:'POST',body:new URLSearchParams(v)}).then(function(r){return r.json()}).then(function(j){if(!j.ok)throw 0;F.hidden=true;dlg.querySelector('.ok').hidden=false;if(w.wtpeConv)try{w.wtpeConv('lead')}catch(x){}})
        .catch(function(){er.textContent='Could not send. Please try again, or WhatsApp us on +91 98991 93589.';er.hidden=false}).then(function(){go.disabled=false;go.textContent='Send enquiry'})};
    }
    dlg.querySelector('form').hidden=false;dlg.querySelector('.ok').hidden=true;if(t)dlg.querySelector('textarea').value=t;dlg.showModal();
  }
  w.wtpeEnquiry=enq;
  function go(){
    var m=d.getElementById('sxMenu'),b=d.querySelector('[data-sx-menu]');
    function set(o){if(!m)return;m.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false')}
    if(b)b.addEventListener('click',function(e){e.stopPropagation();set(m.hidden)});
    d.addEventListener('click',function(e){if(m&&!m.hidden&&!m.contains(e.target))set(false)});
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&m&&!m.hidden){set(false);b.focus()}});
    d.querySelectorAll('[data-sx-cart]').forEach(function(c){c.addEventListener('click',function(e){if(w.wtpeOpenCart){e.preventDefault();w.wtpeOpenCart()}})});
    n();setInterval(n,1500);w.addEventListener('storage',n);
    if(!d.querySelector('.sxf')){
      var h1=d.querySelector('h1'),t=h1&&location.pathname!=='/'?h1.textContent.trim().slice(0,90):'',f=d.createElement('div');f.className='sxf';
      f.innerHTML='<a target="_blank" rel="noopener" aria-label="WhatsApp us"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.300-.7-2.700-1.100-4.500-3.900-4.600-4.100-.1-.2-1.100-1.500-1.100-2.800s.7-2 .9-2.200c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.1.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.800 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.1.5.1.6-.1l.9-1.100c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.2.1.700-.1 1.300Z"/></svg><span>WhatsApp</span></a><button type="button" aria-label="Send an enquiry"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Enquiry</span></button>';
      f.firstChild.href='https://wa.me/919899193589?text='+encodeURIComponent('Hello WTPESTORE, I need a quotation'+(t?' for '+t:'')+'.');
      f.lastChild.addEventListener('click',function(){enq(t)});
      d.body.appendChild(f);
    }
    if(d.querySelector('.pp-sticky'))d.body.classList.add('has-sticky');if(d.querySelector('.st-bbar'))d.body.classList.add('has-bbar');
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',go);else go();
})();
