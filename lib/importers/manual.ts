import { ImportUserError } from './types'
import type { ImportAdapter, ImportResult, NormalizedItem } from './types'

/**
 * أداة "الملاذ الأخير" — لأي موقع مفيهوش API خالص. المستخدم بينسخ
 * البيانات يدويًا (من جدول، من صفحة، حتى من ChatGPT/Claude تاني) ويحطها
 * كـ JSON بسيط، والنظام يتولى الباقي (تحويل الإحداثيات، الحفظ، المراجعة).
 *
 * الصيغة المتوقعة: مصفوفة من عناصر بنفس شكل NormalizedItem تقريبًا:
 * [
 *   { "titleEn": "Sniper Rifle", "descriptionEn": "...", "relX": 0.42, "relY": 0.18 },
 *   { "titleEn": "Side Mission: The Chase" }   // بدون إحداثيات = هتتحدد يدويًا
 * ]
 */

export const manualAdapter: ImportAdapter = {
  key: 'manual',
  label: 'استيراد يدوي (JSON)',
  description: 'الصق بيانات بصيغة JSON من أي مصدر — حتى لو مفيهوش API.',

  async run(config): Promise<ImportResult> {
    const raw: string = config.json
    if (!raw || typeof raw !== 'string') throw new ImportUserError('محتاج نص JSON في الحقل json')
    if (raw.length > 500_000) throw new ImportUserError('الملف كبير جدًا (حد أقصى 500KB)')

    let parsed: any
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new ImportUserError('الـ JSON مش صحيح — تأكد من الصيغة')
    }

    const arr: any[] = Array.isArray(parsed) ? parsed : parsed.items
    if (!Array.isArray(arr)) throw new ImportUserError('المتوقع مصفوفة عناصر (array) أو { "items": [...] }')

    const items: NormalizedItem[] = arr.map((raw, i) => {
      if (!raw.titleEn) throw new ImportUserError(`العنصر رقم ${i + 1} ناقصه titleEn`)
      return {
        titleEn: String(raw.titleEn),
        descriptionEn: raw.descriptionEn ? String(raw.descriptionEn) : undefined,
        sourceUrl: raw.sourceUrl ? String(raw.sourceUrl) : undefined,
        relX: typeof raw.relX === 'number' ? clamp01(raw.relX) : undefined,
        relY: typeof raw.relY === 'number' ? clamp01(raw.relY) : undefined,
        suggestedType: raw.suggestedType,
      }
    })

    return { items, note: `${items.length} عنصر جاهز من الاستيراد اليدوي.` }
  },
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n))
}
