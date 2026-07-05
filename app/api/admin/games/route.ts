import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const games = await prisma.game.findMany({
    include: { maps: { orderBy: { order: 'asc' } } },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ games })
}

export async function POST(request: NextRequest) {
  const { name, nameAr, slug } = await request.json()

  if (!name || !nameAr || !slug) {
    return NextResponse.json({ error: 'name, nameAr, slug كلهم مطلوبين' }, { status: 400 })
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'الـ slug لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة بس' }, { status: 400 })
  }

  const existing = await prisma.game.findUnique({ where: { slug } })
  if (existing) {
    return NextResponse.json({ error: 'فيه لعبة بنفس الـ slug ده بالفعل' }, { status: 409 })
  }

  const game = await prisma.game.create({
    data: { name, nameAr, slug, isActive: true },
  })
  return NextResponse.json({ game }, { status: 201 })
}
