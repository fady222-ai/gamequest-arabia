import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// PATCH /api/admin/import/[id]
// body: { action: 'place', lat, lng, type, titleAr, descriptionAr }
//     | { action: 'reject' }
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json()
  const imported = await prisma.importedMarker.findUnique({ where: { id: params.id } })
  if (!imported) return NextResponse.json({ error: 'العنصر غير موجود' }, { status: 404 })

  if (body.action === 'reject') {
    await prisma.importedMarker.update({ where: { id: params.id }, data: { status: 'REJECTED' } })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'place') {
    const lat = body.lat ?? imported.lat
    const lng = body.lng ?? imported.lng
    if (lat == null || lng == null) {
      return NextResponse.json({ error: 'محتاج lat و lng' }, { status: 400 })
    }
    if (!body.type) {
      return NextResponse.json({ error: 'محتاج نوع الهدف (type)' }, { status: 400 })
    }

    const marker = await prisma.marker.create({
      data: {
        gameMapId: imported.gameMapId,
        titleAr: body.titleAr || imported.titleAr || imported.titleEn,
        titleEn: imported.titleEn,
        descriptionAr: body.descriptionAr || imported.descriptionAr || null,
        lat, lng,
        type: body.type,
        character: body.character || null,
        difficulty: body.difficulty || null,
      },
    })

    await prisma.importedMarker.update({ where: { id: params.id }, data: { status: 'IMPORTED' } })
    return NextResponse.json({ ok: true, marker })
  }

  return NextResponse.json({ error: 'action غير معروف' }, { status: 400 })
}
