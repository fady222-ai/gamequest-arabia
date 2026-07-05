/**
 * GameQuest Arabia — Tile Generator
 *
 * الاستخدام (لعبة بخريطة واحدة):
 *   node scripts/generate-tiles.js --input map.jpg --game gta-5 --gamemap main
 *
 * الاستخدام (لعبة بخرائط متعددة، مثل Elden Ring):
 *   node scripts/generate-tiles.js --input overworld.jpg --game elden-ring --gamemap overworld
 *   node scripts/generate-tiles.js --input underground.jpg --game elden-ring --gamemap underground
 *
 * المتطلبات: npm install sharp
 * النتيجة  : public/tiles/{game}/{gamemap}/{z}/{x}/{y}.jpg
 */

const path = require('path');
const fs = require('fs');

let sharp;
try { sharp = require('sharp'); }
catch { console.error('❌ حزمة sharp غير مثبتة. شغّل: npm install sharp'); process.exit(1); }

const args = {};
process.argv.slice(2).forEach((v, i, a) => { if (v.startsWith('--')) args[v.slice(2)] = a[i + 1]; });

const inputPath = args.input;
const gameSlug  = args.game    || 'gta-5';
const mapSlug   = args.gamemap || 'main';
const maxZoom   = parseInt(args.maxzoom  || '4');
const tileSize  = parseInt(args.tilesize || '256');
const quality   = parseInt(args.quality  || '85');

if (!inputPath) {
  console.error('❌ يرجى تحديد صورة الخريطة:\n   node scripts/generate-tiles.js --input map.jpg --game gta-5 --gamemap main');
  process.exit(1);
}
if (!fs.existsSync(inputPath)) {
  console.error(`❌ الملف غير موجود: ${inputPath}`);
  process.exit(1);
}

async function generateTiles() {
  const baseDir = path.join(process.env.TILES_DIR || path.join(process.cwd(), 'public', 'tiles'), gameSlug, mapSlug);
  const meta = await sharp(inputPath).metadata();

  console.log(`\n🗺️  GameQuest Arabia — Tile Generator`);
  console.log(`   صورة المدخلات : ${path.basename(inputPath)} (${meta.width}×${meta.height}px)`);
  console.log(`   اللعبة         : ${gameSlug}`);
  console.log(`   الخريطة        : ${mapSlug}`);
  console.log(`   أقصى تكبير     : ${maxZoom} (${2 ** maxZoom}×${2 ** maxZoom} تايلز)`);
  console.log(`   المجلد الهدف   : public/tiles/${gameSlug}/${mapSlug}/\n`);

  let totalTiles = 0;
  const startTime = Date.now();

  for (let z = 0; z <= maxZoom; z++) {
    const tilesPerSide = Math.pow(2, z);
    const imgSize = tileSize * tilesPerSide;
    totalTiles += tilesPerSide * tilesPerSide;

    process.stdout.write(`  Zoom ${z}: ${tilesPerSide}×${tilesPerSide} تايلز (${imgSize}×${imgSize}px) ...`);

    const resizedBuf = await sharp(inputPath)
      .resize(imgSize, imgSize, { fit: 'fill', kernel: 'lanczos3' })
      .toBuffer();

    for (let ty = 0; ty < tilesPerSide; ty++) {
      for (let tx = 0; tx < tilesPerSide; tx++) {
        const tileDir = path.join(baseDir, String(z), String(tx));
        fs.mkdirSync(tileDir, { recursive: true });
        await sharp(resizedBuf)
          .extract({ left: tx * tileSize, top: ty * tileSize, width: tileSize, height: tileSize })
          .jpeg({ quality, mozjpeg: true })
          .toFile(path.join(tileDir, `${ty}.jpg`));
      }
    }
    console.log(' ✅');
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n✅ تم! ${totalTiles} تايل في ${elapsed}s`);
  console.log(`📁 المسار: public/tiles/${gameSlug}/${mapSlug}/`);
  console.log(`\n💡 لا تنسَ إضافة سجل GameMap في prisma/seed.js بنفس maxNativeZoom=${maxZoom}\n`);
}

generateTiles().catch(err => { console.error('\n❌ خطأ:', err.message); process.exit(1); });
