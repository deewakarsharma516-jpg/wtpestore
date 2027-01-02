/* Clients ke logo unki apni official website se (ek baar, owner ke kehne par). Nateeja: img/m/client-<id>-<n>.<ext> + img/m/client-logos.json — dekh kar chuna jata hai. */
const fs = require('fs'), path = require('path');
const DIR = path.join('img', 'm'), OUT = path.join(DIR, 'client-logos.json');
const L = {
  adani: [/adani/i, 'https://www.adanigas.com/', 'https://www.adani.com/'],
  ester: [/ester/i, 'https://www.ester.in/', 'https://www.esterindustries.com/'],
  jiva: [/jiva/i, 'https://www.jiva.com/', 'https://store.jiva.com/'],
  metropolis: [/metropolis/i, 'https://www.metropolisindia.com/'],
  manavrachna: [/manav/i, 'https://manavrachna.edu.in/', 'https://mriirs.edu.in/'],
  veegee: [/vee\s?gee/i, 'https://www.veegeeindustrial.com/', 'https://www.veegeeindustries.com/', 'https://www.veegee.in/'],
  vamani: [/vamani/i, 'https://www.vamanioverseas.com/', 'https://www.vamani.com/'],
  uflex: [/uflex/i, 'https://www.uflexltd.com/'],
  ajit: [/ajit|aipl/i, 'https://www.ajitindustries.com/', 'https://www.ajitindustries.in/'],
  marathon: [/marathon/i, 'https://www.marathonelectric.com/', 'https://www.marathonelectricindia.com/'],
  uttam: [/uttam/i, 'https://www.uttamstrips.com/', 'https://www.uttamstrips.in/'],
  danisco: [/danisco|iff/i, 'https://www.danisco.com/', 'https://www.iff.com/'],
  vishal: [/vishal|vnl/i, 'https://www.vishalnirmiti.com/', 'https://www.vishalnirmiti.in/'],
  hamdard: [/hamdard|himsr/i, 'https://www.himsr.co.in/', 'https://jamiahamdard.edu/'],
  fortis: [/fortis/i, 'https://www.fortishealthcare.com/'],
  thermax: [/thermax/i, 'https://www.thermaxglobal.com/'],
  flowmore: [/flowmore/i, 'https://www.flowmorepumps.com/', 'https://www.flowmore.in/'],
  nkg: [/nkg/i, 'https://www.nkginfra.com/', 'https://www.nkginfrastructure.com/'],
  metro: [/metro/i, 'https://www.metrohospitals.com/'],
  cantabil: [/cantabil/i, 'https://www.cantabilinternational.com/', 'https://www.cantabilshop.com/'],
  kcl: [/kcl/i, 'https://www.kclltd.com/', 'https://www.kcl.co.in/'],
  gemco: [/gemco/i, 'https://www.gemcoenergy.com/']
};
async function get(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { return await fetch(u, { signal: c.signal, redirect: 'follow' }); } finally { clearTimeout(t); } }
module.exports = async function () {
  if (fs.existsSync(OUT)) return;
  fs.mkdirSync(DIR, { recursive: true });
  const rep = {};
  await Promise.all(Object.keys(L).map(async id => {
    const [re, ...sites] = L[id]; rep[id] = { tried: [], files: [] };
    for (const s of sites) {
      let h = '', base = s;
      try { const r = await get(s); h = await r.text(); base = r.url; const t = (h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''; rep[id].tried.push([s, r.status, t.trim().slice(0, 90)]); if (!r.ok || !re.test(t + h.slice(0, 60000))) continue; } catch (e) { rep[id].tried.push([s, String(e.message || e).slice(0, 60)]); continue; }
      const c = [], add = u => { try { u = new URL(u.replace(/&amp;/g, '&'), base).href; if (/^https?:/.test(u) && !c.includes(u)) c.push(u); } catch (e) { } };
      (h.match(/<img[^>]*>/gi) || []).forEach(t => { const u = (t.match(/\s(?:data-src|data-lazy-src)=["']([^"']+)/i) || t.match(/\ssrc=["']([^"']+)/i) || [])[1]; if (u && !/^data:/.test(u) && /logo/i.test(t)) add(u); });
      (h.match(/"logo"\s*:\s*(?:"[^"]+"|\{[^}]*"url"\s*:\s*"[^"]+")/g) || []).forEach(t => { const u = (t.match(/(https?:[^"]+)"/) || [])[1]; if (u) add(u.replace(/\\\//g, '/')); });
      for (const u of c.slice(0, 5)) {
        try {
          const r = await get(u); if (!r.ok) continue;
          const b = Buffer.from(await r.arrayBuffer()), ct = r.headers.get('content-type') || '';
          const ext = /svg/.test(ct) || /^\s*<(\?xml|svg)/.test(b.slice(0, 200).toString()) ? 'svg' : b[0] === 0x89 ? 'png' : b[0] === 0xff ? 'jpeg' : b.slice(8, 12).toString() === 'WEBP' ? 'webp' : '';
          if (!ext || b.length < 300 || b.length > 900000) continue;
          const f = `client-${id}-${rep[id].files.length + 1}.${ext}`; fs.writeFileSync(path.join(DIR, f), b); rep[id].files.push([f, u, b.length]);
        } catch (e) { }
      }
      if (rep[id].files.length) break;
    }
  }));
  fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
  console.log('client logos: ' + Object.values(rep).filter(x => x.files.length).length + '/' + Object.keys(L).length);
};
