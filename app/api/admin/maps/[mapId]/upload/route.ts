import { prisma } from '@/lib/prisma'
import { generateTilesFromBuffer } from '@/lib/tiling'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs' // sharp محتاج Node، مش متاح في Edge

const MAX_UPLOAD_BYTES = 30 * 1024 * 1024 // 30MB — كافي لصور Ultra Quality
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export async function POST(request: NextRequest, { params }: { params: { mapId: string } }) {
  const gameMap = await prisma.gameMap.findUnique({
    where: { id: params.mapId },
    include: { game: { select: { slug: true } } },
  })
  if (!gameMap) return NextResponse.json({ error: 'الخريطة غير موجودة' }, { status: 404 })

  const formData = await request.formData()
  const file = formData.get('image')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'محتاج ملف صورة في الحقل image' }, { status: 400 })
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'نوع الملف غير مدعوم — JPEG أو PNG أو WebP بس' }, { status: 400 })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: `الملف كبير جدًا (الحد الأقصى ${MAX_UPLOAD_BYTES / 1024 / 1024}MB)` }, { status: 413 })
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await generateTilesFromBuffer(buffer, {
      gameSlug: gameMap.game.slug,
      mapSlug: gameMap.slug,
      maxZoom: gameMap.maxNativeZoom,
      tileSize: gameMap.tileSize,
    })

    return NextResponse.json({ ok: true, totalTiles: result.totalTiles })
  } catch (err: any) {
    return NextResponse.json({ error: 'فشل توليد التايلز — تأكد إن الملف صورة صحيحة' }, { status: 500 })
  }
}
