import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const games = await prisma.game.findMany({
      where: { isActive: true },
      include: { maps: { include: { _count: { select: { markers: true } } } } },
    })
    return NextResponse.json(games)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch games' }, { status: 500 })
  }
}
