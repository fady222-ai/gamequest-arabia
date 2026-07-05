import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// GET /api/admin/import/queue?gameMapId=X&status=PENDING
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const gameMapId = searchParams.get('gameMapId')
  const status = searchParams.get('status') || 'PENDING'

  if (!gameMapId) {
    return NextResponse.json({ error: 'gameMapId مطلوب' }, { status: 400 })
  }

  const items = await prisma.importedMarker.findMany({
    where: { gameMapId, status: status as any },
    include: { importRun: { select: { label: true, adapter: true } } },
    orderBy: [{ hasCoords: 'desc' }, { createdAt: 'asc' }],
  })

  return NextResponse.json({ items })
}
