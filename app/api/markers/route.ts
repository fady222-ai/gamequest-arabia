import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { verifySession, SESSION_COOKIE } from '@/lib/session'

export const dynamic = 'force-dynamic'

const VALID_TYPES = ['STORY', 'SIDE', 'HEIST', 'WEAPON', 'CAR', 'TREASURE', 'EASTER_EGG']
const VALID_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD']
const MAX_TEXT_LEN = 2000

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const gameMapId = searchParams.get('gameMapId')
  const type = searchParams.get('type')

  if (type && !VALID_TYPES.includes(type)) {
    return NextResponse.json({ error: 'نوع غير صالح' }, { status: 400 })
  }

  try {
    const markers = await prisma.marker.findMany({
      where: {
        ...(gameMapId && { gameMapId }),
        ...(type && { type: type as any }),
      },
      orderBy: { createdAt: 'asc' },
    })
    return NextResponse.json(markers)
  } catch (error) {
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب البيانات' }, { status: 500 })
  }
}

// ⚠️ هذا المسار محمي حاليًا بمفتاح الإدارة (middleware.ts) — بدل ما كان
// مفتوح تمامًا (mass-assignment) بيقبل الـ body كامل من غير تحقق.
export async function POST(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const session = secret ? await verifySession(token, secret) : null
  if (!session) {
    return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 })
  }

  try {
    const body = await request.json()

    // Whitelist صريحة للحقول المسموحة — بدل تمرير body كامل لـ Prisma مباشرة
    const { gameMapId, titleAr, titleEn, descriptionAr, lat, lng, type, character, difficulty, videoUrl } = body

    if (!gameMapId || typeof gameMapId !== 'string') {
      return NextResponse.json({ error: 'gameMapId مطلوب' }, { status: 400 })
    }
    if (!titleAr || typeof titleAr !== 'string' || titleAr.length > 200) {
      return NextResponse.json({ error: 'titleAr مطلوب (حد أقصى 200 حرف)' }, { status: 400 })
    }
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: 'lat/lng لازم يكونوا أرقام صحيحة' }, { status: 400 })
    }
    if (!VALID_TYPES.includes(type)) {
      return NextResponse.json({ error: 'نوع الهدف غير صالح' }, { status: 400 })
    }
    if (difficulty && !VALID_DIFFICULTIES.includes(difficulty)) {
      return NextResponse.json({ error: 'مستوى الصعوبة غير صالح' }, { status: 400 })
    }
    if (descriptionAr && (typeof descriptionAr !== 'string' || descriptionAr.length > MAX_TEXT_LEN)) {
      return NextResponse.json({ error: `الوصف طويل جدًا (حد أقصى ${MAX_TEXT_LEN} حرف)` }, { status: 400 })
    }

    const gameMap = await prisma.gameMap.findUnique({ where: { id: gameMapId } })
    if (!gameMap) {
      return NextResponse.json({ error: 'الخريطة غير موجودة' }, { status: 404 })
    }

    const marker = await prisma.marker.create({
      data: {
        gameMapId,
        titleAr,
        titleEn: titleEn ? String(titleEn).slice(0, 200) : null,
        descriptionAr: descriptionAr ? String(descriptionAr).slice(0, MAX_TEXT_LEN) : null,
        lat, lng,
        type,
        character: character ? String(character).slice(0, 100) : null,
        difficulty: difficulty || null,
        videoUrl: videoUrl ? String(videoUrl).slice(0, 500) : null,
      },
    })
    return NextResponse.json(marker, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء الهدف' }, { status: 500 })
  }
}
