/* ek baar: Vishal Nirmiti ka poore size wala logo */
const fs = require('fs');
module.exports = async function () {
  const f = 'img/m/client-vishal-full.png'; if (fs.existsSync(f)) return;
  const r = await fetch("https://static.wixstatic.com/media/047730_21a5df91f8cb4d54a19935f073d09ccb~mv2.png"); if (!r.ok) throw new Error('logo ' + r.status);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
};
