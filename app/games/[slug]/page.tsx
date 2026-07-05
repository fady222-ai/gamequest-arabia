import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import GameMapClient from './GameMapClient'

interface PageProps {
  params: { slug: string }
  searchParams: { map?: string }
}

type MarkerRow = {
  id: string; titleAr: string; titleEn: string | null; descriptionAr: string | null
  lat: number; lng: number; type: string; character: string | null; difficulty: string | null
}
type MapRow = {
  id: string; nameAr: string; slug: string; order: number
  maxNativeZoom: number; tileSize: number; width: number; height: number
  markers: MarkerRow[]
}

export default async function GamePage({ params, searchParams }: PageProps) {
  const game = await prisma.game.findUnique({
    where: { slug: params.slug },
    include: {
      maps: {
        orderBy: { order: 'asc' },
        include: { markers: { orderBy: { createdAt: 'asc' } } },
      },
    },
  }) as (null | { id: string; name: string; nameAr: string; slug: string; maps: MapRow[] })

  if (!game || game.maps.length === 0) notFound()

  // Pick the map from ?map= query param, or default to the first one
  const activeMap: MapRow =
    game.maps.find((m: MapRow) => m.slug === searchParams.map) ?? game.maps[0]

  return (
    <GameMapClient
      game={{
        id: game.id,
        name: game.name,
        nameAr: game.nameAr,
        slug: game.slug,
      }}
      allMaps={game.maps.map((m: MapRow) => ({
        id: m.id,
        nameAr: m.nameAr,
        slug: m.slug,
        order: m.order,
      }))}
      activeMap={{
        id: activeMap.id,
        nameAr: activeMap.nameAr,
        slug: activeMap.slug,
        maxNativeZoom: activeMap.maxNativeZoom,
        tileSize: activeMap.tileSize,
        width: activeMap.width,
        height: activeMap.height,
        markers: activeMap.markers,
      }}
    />
  )
}

export const dynamic = 'force-dynamic'
