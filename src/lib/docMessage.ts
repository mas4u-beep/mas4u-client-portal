import type { AnnualDocList } from '../types';

export const FIRM_NAME = 'ד.ש.ב חשבונאות ומיסים';

// Starter lists. They are drafts: the office edits them in "רשימות מסמכים".
export const DEFAULT_ANNUAL_DOC_LISTS: AnnualDocList[] = [
  { id: 'dl-employee', name: 'שכיר', keywords: ['שכיר'], items: [
    'טופס 106 (מכל מעסיק בשנה)',
    'אישורים שנתיים מקרן פנסיה / קופת גמל / קרן השתלמות',
    'אישורי תרומות (סעיף 46)',
    'תעודות לנקודות זיכוי חדשות (לידה, תואר, ועדת השמה ועוד)',
    'אישורי ביטוח לאומי על קצבאות, דמי אבטלה או דמי לידה (אם היו)',
  ] },
  { id: 'dl-self', name: 'עצמאי / עוסק', keywords: ['עצמאי', 'ע"פ', 'ע\'\'פ', 'זעיר', 'מורשה'], items: [
    'סיכום הכנסות והוצאות לשנה (או הנתונים לפי חשבוניות ודוחות מע"מ)',
    'אישורי ניכוי מס במקור שנוכה מהכנסות',
    'אישורי הפקדה לפנסיה / קרן השתלמות',
    'אישורי תרומות (סעיף 46)',
  ] },
  { id: 'dl-company', name: 'בעל חברה', keywords: ['חברה', 'בע"מ', 'בע\'\'מ'], items: [
    'טופס 106 מהחברה (אם משולמת משכורת)',
    'אישורים שנתיים מקרן פנסיה / קרן השתלמות',
    'אישורי תרומות (סעיף 46)',
  ] },
  { id: 'dl-rent', name: 'שכירות', keywords: ['שכירות', 'שכ"ד', 'נכס'], items: [
    'חוזה שכירות וסך שכר הדירה שהתקבל בשנה',
    'אישורי ניכוי מס במקור מהשוכר (אם יש)',
  ] },
  { id: 'dl-securities', name: 'ניירות ערך', keywords: ['ני"ע', 'ני\'\'ע', 'ניירות'], items: [
    'טופס 867 מהבנק או מהברוקר',
    'אישורי ניכוי מס מריבית או דיבידנד',
  ] },
];

const norm = (s: string) => s.replace(/[׳'"”“״׳״]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** First list whose keyword appears in the client's type text, or null. */
export function detectList(typeText: string, lists: AnnualDocList[]): AnnualDocList | null {
  const t = norm(typeText || '');
  if (!t) return null;
  return lists.find((l) => l.keywords.some((k) => k.trim() && t.includes(norm(k)))) || null;
}

export function buildMessage(opts: { name: string; items: string[]; year: number | string; firm?: string; extra?: string }): string {
  const { name, items, year, firm = FIRM_NAME, extra } = opts;
  const lines = [
    `שלום ${name || ''} 🙂`.replace('  ', ' '),
    `אנחנו מתחילים להכין את הדוח השנתי לשנת ${year}.`,
  ];
  if (items.length > 0) {
    lines.push('כדי שנוכל להתקדם, נשמח שתשלח/י לנו:');
    lines.push(...items.map((i) => `• ${i}`));
    lines.push('אפשר לשלוח כאן בוואטסאפ תמונה ברורה או קובץ.');
  }
  if (extra && extra.trim()) lines.push(extra.trim());
  lines.push('תודה רבה,', firm);
  return lines.join('\n');
}

export function toWaUrl(rawPhone: string, text: string): string {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const intl = digits.startsWith('0') ? '972' + digits.slice(1) : digits.startsWith('972') ? digits : '972' + digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

/** Tax year the next batch of messages is about: from September on it is the current year, otherwise last year. */
export function defaultReportYear(now = new Date()): number {
  return now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
}
