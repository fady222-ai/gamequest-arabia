import { prisma } from '@/lib/prisma'
import GamesClient from './GamesClient'

export const dynamic = 'force-dynamic'

export default async function GamesPage() {
  const games = await prisma.game.findMany({
    include: { maps: { orderBy: { order: 'asc' } } },
    orderBy: { createdAt: 'asc' },
  })
  return <GamesClient initialGames={games as any} />
}
