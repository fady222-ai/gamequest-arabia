import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest, { params }: { params: { gameId: string } }) {
  const game = await prisma.game.findUnique({ where: { id: params.gameId } })
  if (!game) return NextResponse.json({ error: 'اللعبة غير موجودة' }, { status: 404 })

  const { nameAr, slug, maxNativeZoom, width, height } = await request.json()

  if (!nameAr || !slug) {
    return NextResponse.json({ error: 'nameAr و slug مطلوبين' }, { status: 400 })
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'الـ slug لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة بس' }, { status: 400 })
  }

  const existing = await prisma.gameMap.findUnique({
    where: { gameId_slug: { gameId: params.gameId, slug } },
  })
  if (existing) {
    return NextResponse.json({ error: 'فيه خريطة بنفس الـ slug ده في اللعبة دي بالفعل' }, { status: 409 })
  }

  const count = await prisma.gameMap.count({ where: { gameId: params.gameId } })

  const gameMap = await prisma.gameMap.create({
    data: {
      gameId: params.gameId,
      nameAr,
      slug,
      order: count,
      maxNativeZoom: Number(maxNativeZoom) || 4,
      width: Number(width) || 2048,
      height: Number(height) || 2048,
    },
  })
  return NextResponse.json({ gameMap }, { status: 201 })
}
