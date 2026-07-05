import { prisma } from '@/lib/prisma'
import { getAdapter, IMPORT_ADAPTERS, ImportUserError } from '@/lib/importers'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// GET /api/admin/import — يرجّع قائمة الأدوات المتاحة (للواجهة تعرضها)
export async function GET() {
  const adapters = Object.values(IMPORT_ADAPTERS).map(a => ({
    key: a.key, label: a.label, description: a.description,
  }))
  return NextResponse.json({ adapters })
}

// POST /api/admin/import — يشغّل أداة استيراد على خريطة معيّنة
// body: { gameMapId, adapterKey, label, config, mapWidth, mapHeight }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { gameMapId, adapterKey, label, config } = body

    if (!gameMapId || !adapterKey) {
      return NextResponse.json({ error: 'gameMapId و adapterKey مطلوبين' }, { status: 400 })
    }

    const gameMap = await prisma.gameMap.findUnique({ where: { id: gameMapId } })
    if (!gameMap) {
      return NextResponse.json({ error: 'الخريطة غير موجودة' }, { status: 404 })
    }

    const adapter = getAdapter(adapterKey)

    const run = await prisma.importRun.create({
      data: {
        gameMapId,
        adapter: adapterKey,
        label: label || adapter.label,
        config: config || {},
        status: 'RUNNING',
      },
    })

    try {
      const result = await adapter.run(config || {})

      const importedItems = await prisma.$transaction(
        result.items.map(item =>
          prisma.importedMarker.create({
            data: {
              importRunId: run.id,
              gameMapId,
              titleEn: item.titleEn,
              descriptionEn: item.descriptionEn,
              sourceUrl: item.sourceUrl ?? result.sourceUrl,
              hasCoords: item.relX !== undefined && item.relY !== undefined,
              lat: item.relY !== undefined ? item.relY * gameMap.height : null,
              lng: item.relX !== undefined ? item.relX * gameMap.width : null,
              suggestedType: item.suggestedType as any,
              status: 'PENDING',
            },
          })
        )
      )

      await prisma.importRun.update({
        where: { id: run.id },
        data: { status: 'DONE', itemsFound: importedItems.length, sourceUrl: result.sourceUrl },
      })

      return NextResponse.json({
        runId: run.id,
        itemsFound: importedItems.length,
        note: result.note,
      })
    } catch (err: any) {
      // بنسجّل التفاصيل الكاملة دايمًا في قاعدة البيانات (للمطوّر)
      const internalMessage = String(err?.message || err)
      await prisma.importRun.update({
        where: { id: run.id },
        data: { status: 'FAILED', errorMsg: internalMessage },
      })

      // رسايل الأدوات المقصودة (ImportUserError) بنعرضها كاملة للمستخدم
      // لأنها مكتوبة إحنا بأيدينا وآمنة، مهما كان طولها. أي استثناء تاني
      // (غير متوقع من مكتبة خارجية) بيتقفل برسالة عامة تجنبًا لتسريب تفاصيل داخلية
      const isSafe = err instanceof ImportUserError
      const safeMessage = isSafe ? internalMessage : 'فشلت عملية السحب — راجع سجل العمليات لمزيد من التفاصيل'
      return NextResponse.json({ error: safeMessage }, { status: 502 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: 'حدث خطأ غير متوقع' }, { status: 500 })
  }
}
