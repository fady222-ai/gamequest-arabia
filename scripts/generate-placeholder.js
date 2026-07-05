/**
 * يولّد تايلز وهمية (شبكة داكنة) حتى تُضاف خريطة اللعبة الحقيقية
 * الاستخدام: node scripts/generate-placeholder.js --game gta-5 --gamemap main
 */
const path = require('path');
const fs   = require('fs');

let sharp;
try { sharp = require('sharp'); }
catch { console.error('npm install sharp'); process.exit(1); }

const args = {};
process.argv.slice(2).forEach((v,i,a) => { if(v.startsWith('--')) args[v.slice(2)]=a[i+1]; });
const gameSlug = args.game    || 'gta-5';
const mapSlug  = args.gamemap || 'main';
const maxZoom  = parseInt(args.maxzoom || '4');
const tileSize = 256;

function makePlaceholderTile() {
  const size = tileSize;
  const buf = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 3;
      const onGrid = (x % 32 === 0 || y % 32 === 0);
      const v = onGrid ? 28 : 14;
      buf[i] = v; buf[i+1] = v; buf[i+2] = v;
    }
  }
  return buf;
}

async function run() {
  const baseDir = path.join(process.env.TILES_DIR || path.join(process.cwd(), 'public', 'tiles'), gameSlug, mapSlug);
  const tileBuf = makePlaceholderTile();
  const tileImg = await sharp(tileBuf, { raw: { width: tileSize, height: tileSize, channels: 3 } })
    .jpeg({ quality: 60 }).toBuffer();

  console.log(`🔲 توليد placeholder tiles لـ ${gameSlug}/${mapSlug}...`);
  let count = 0;
  for (let z = 0; z <= maxZoom; z++) {
    const n = Math.pow(2, z);
    for (let tx = 0; tx < n; tx++) {
      for (let ty = 0; ty < n; ty++) {
        const dir = path.join(baseDir, String(z), String(tx));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${ty}.jpg`), tileImg);
        count++;
      }
    }
  }
  console.log(`✅ ${count} placeholder tile في public/tiles/${gameSlug}/${mapSlug}/`);
}
run();
