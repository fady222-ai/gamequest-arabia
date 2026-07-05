import { prisma } from '@/lib/prisma'
import ImportClient from './ImportClient'

export const dynamic = 'force-dynamic'

export default async function ImportPage() {
  const games = await prisma.game.findMany({
    include: { maps: true },
    orderBy: { createdAt: 'asc' },
  })

  return <ImportClient games={games as any} />
}
