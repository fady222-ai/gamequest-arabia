import sharp from 'sharp'
import path from 'path'
import fs from 'fs/promises'

/**
 * مسار تخزين التايلز — قابل للتوجيه لأي مكان عبر TILES_DIR.
 *
 * ⚠️ نقطة حرجة: Railway بيمسح أي ملف خارج الأدلة الدائمة (Volumes) مع
 * كل Redeploy. القيمة الافتراضية هنا (public/tiles) بتشتغل تمام للتجربة
 * المحلية، لكن في الإنتاج **لازم** تظبط TILES_DIR على مسار Volume متصل
 * (مثلاً /data/tiles) وإلا أي خريطة ترفعها هتضيع مع أول تحديث كود جديد.
 * التفاصيل في RAILWAY_GUIDE.md.
 */
export function getTilesRoot(): string {
  return process.env.TILES_DIR || path.join(process.cwd(), 'public', 'tiles')
}

export function getTilesDir(gameSlug: string, mapSlug: string): string {
  return path.join(getTilesRoot(), gameSlug, mapSlug)
}

export type TilingOptions = {
  gameSlug: string
  mapSlug: string
  maxZoom: number
  tileSize?: number
  quality?: number
}

export type TilingResult = { totalTiles: number; outputDir: string }

/**
 * يقسّم صورة خريطة (كـ Buffer) إلى هرم Tiles (زوايا z/x/y.jpg) —
 * نفس منطق scripts/generate-tiles.js لكن كدالة قابلة للاستدعاء من
 * API route مباشرة (رفع من المتصفح) بدل الاعتماد على CLI فقط.
 */
export async function generateTilesFromBuffer(
  imageBuffer: Buffer,
  { gameSlug, mapSlug, maxZoom, tileSize = 256, quality = 85 }: TilingOptions
): Promise<TilingResult> {
  const outputDir = getTilesDir(gameSlug, mapSlug)

  // بنمسح أي تايلز قديمة لنفس الخريطة قبل توليد نسخة جديدة
  await fs.rm(outputDir, { recursive: true, force: true })

  let totalTiles = 0

  for (let z = 0; z <= maxZoom; z++) {
    const tilesPerSide = Math.pow(2, z)
    const imgSize = tileSize * tilesPerSide
    totalTiles += tilesPerSide * tilesPerSide

    const resizedBuf = await sharp(imageBuffer)
      .resize(imgSize, imgSize, { fit: 'fill', kernel: 'lanczos3' })
      .toBuffer()

    for (let ty = 0; ty < tilesPerSide; ty++) {
      for (let tx = 0; tx < tilesPerSide; tx++) {
        const tileDir = path.join(outputDir, String(z), String(tx))
        await fs.mkdir(tileDir, { recursive: true })
        await sharp(resizedBuf)
          .extract({ left: tx * tileSize, top: ty * tileSize, width: tileSize, height: tileSize })
          .jpeg({ quality, mozjpeg: true })
          .toFile(path.join(tileDir, `${ty}.jpg`))
      }
    }
  }

  return { totalTiles, outputDir }
}

/** هل الخريطة دي عندها تايلز جاهزة بالفعل؟ (بيفحص تايل zoom=0 كمؤشر سريع) */
export async function hasTiles(gameSlug: string, mapSlug: string): Promise<boolean> {
  try {
    await fs.access(path.join(getTilesDir(gameSlug, mapSlug), '0', '0', '0.jpg'))
    return true
  } catch {
    return false
  }
}
