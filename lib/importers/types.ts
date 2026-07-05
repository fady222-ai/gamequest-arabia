/**
 * واجهة موحّدة لأي "مصدر بيانات" — سواء Fandom، ويكي MediaWiki تاني،
 * أو حتى استيراد يدوي من ملف. أي أداة جديدة تُبنى بنفس هذا الشكل
 * وتُسجَّل في REGISTRY في ملف index.ts — من غير ما تلمس أي كود تاني
 * في المشروع (API routes, واجهة الإدارة... كلهم بيتعاملوا مع الواجهة
 * دي فقط، مش مع تفاصيل كل موقع).
 */

export type NormalizedItem = {
  titleEn: string
  descriptionEn?: string
  sourceUrl?: string
  /** إحداثيات نسبية 0–1 (نسبة من عرض/ارتفاع الخريطة) — لو المصدر بيوفرها */
  relX?: number
  relY?: number
  /** تخمين مبدئي لنوع الهدف بناءً على تصنيف المصدر (category / group) */
  suggestedType?: 'STORY' | 'SIDE' | 'HEIST' | 'WEAPON' | 'CAR' | 'TREASURE' | 'EASTER_EGG'
}

export type ImportResult = {
  items: NormalizedItem[]
  sourceUrl?: string
  /** رسالة توضيحية تتعرض للمستخدم بعد الاستيراد (تحذيرات جزئية مثلاً) */
  note?: string
}

export interface ImportAdapter {
  /** اسم فريد يُستخدم كمعرّف الأداة في قاعدة البيانات */
  key: string
  /** اسم يظهر في واجهة الإدارة */
  label: string
  /** وصف قصير لطريقة عمل الأداة */
  description: string
  /** تنفيذ عملية السحب الفعلية */
  run(config: Record<string, any>): Promise<ImportResult>
}

/**
 * أي رسالة خطأ نكتبها إحنا بنفسنا داخل أداة استيراد (زي "الرابط اتحجب،
 * جرب كذا") هي رسالة آمنة ومقصودة نعرضها للمستخدم كاملة — عكس استثناءات
 * غير متوقعة من مكتبات خارجية ممكن تسرّب تفاصيل داخلية. الفرق ده بيتحدد
 * بنوع الخطأ (instanceof) بدل تخمين بطول النص، عشان رسايل مفيدة وطويلة
 * (زي رابط كامل + تعليمات) متتقفلش بالغلط.
 */
export class ImportUserError extends Error {}
