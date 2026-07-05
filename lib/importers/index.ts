import type { ImportAdapter } from './types'
import { fandomAdapter } from './fandom'
import { mediawikiAdapter } from './mediawiki'
import { manualAdapter } from './manual'

/**
 * كل الأدوات المسجّلة في المشروع. عايز تضيف مصدر جديد (مثلاً موقع
 * معيّن عنده API خاص بيه)؟ ابنِ ملف زي fandom.ts، صدّر ImportAdapter،
 * وسجّله هنا — API routes وواجهة الإدارة هيلتقطوه تلقائيًا.
 */
export const IMPORT_ADAPTERS: Record<string, ImportAdapter> = {
  [fandomAdapter.key]: fandomAdapter,
  [mediawikiAdapter.key]: mediawikiAdapter,
  [manualAdapter.key]: manualAdapter,
}

export function getAdapter(key: string): ImportAdapter {
  const adapter = IMPORT_ADAPTERS[key]
  if (!adapter) throw new Error(`أداة استيراد غير معروفة: ${key}`)
  return adapter
}

export * from './types'
