import { prisma } from '@/lib/prisma'
import { hasTiles } from '@/lib/tiling'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: { mapId: string } }) {
  const gameMap = await prisma.gameMap.findUnique({
    where: { id: params.mapId },
    include: { game: { select: { slug: true } } },
  })
  if (!gameMap) return NextResponse.json({ error: 'الخريطة غير موجودة' }, { status: 404 })

  const ready = await hasTiles(gameMap.game.slug, gameMap.slug)
  return NextResponse.json({ ready })
}
