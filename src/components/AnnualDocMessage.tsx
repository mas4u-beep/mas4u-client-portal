import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { MessageCircle, Copy, Plus, Trash2, FileText, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { AnnualDocList } from '@/src/types';
import { getDB, saveDB, logActivity } from '@/src/lib/mockData';
import { detectList, buildMessage, toWaUrl, defaultReportYear } from '@/src/lib/docMessage';

const useLists = () => {
  const [lists, setLists] = useState<AnnualDocList[]>(getDB().annualDocLists || []);
  useEffect(() => {
    const sync = () => setLists(getDB().annualDocLists || []);
    window.addEventListener('mas4u-db-changed', sync);
    return () => window.removeEventListener('mas4u-db-changed', sync);
  }, []);
  const save = (next: AnnualDocList[]) => {
    setLists(next);
    saveDB({ ...getDB(), annualDocLists: next });
  };
  return [lists, save] as const;
};

interface PanelProps {
  clientName: string;
  firstName: string;
  phone: string;
  typeText: string;
  lastSent?: string; // ISO date
  onSent: (isoDate: string) => void;
}

/** In a client's card: pick the documents to ask for, preview the message, open it in WhatsApp. */
export function AnnualDocMessagePanel({ clientName, firstName, phone, typeText, lastSent, onSent }: PanelProps) {
  const [lists] = useLists();
  const detected = useMemo(() => detectList(typeText, lists), [typeText, lists]);
  const [listId, setListId] = useState<string>(detected?.id || '');
  const [year, setYear] = useState<number>(defaultReportYear());
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState('');
  const [override, setOverride] = useState<string | null>(null);

  useEffect(() => { setListId(detected?.id || ''); setUnchecked(new Set()); setOverride(null); }, [detected?.id, clientName]);

  const list = lists.find((l) => l.id === listId) || null;
  const items = (list?.items || []).filter((i) => !unchecked.has(i));
  const generated = buildMessage({ name: firstName || clientName, items, year, extra });
  const text = override ?? generated;
  const url = toWaUrl(phone, text);

  const toggle = (item: string) => {
    const n = new Set(unchecked); n.has(item) ? n.delete(item) : n.add(item); setUnchecked(n); setOverride(null);
  };
  const send = () => {
    if (!url) { toast.error('אין מספר טלפון ללקוח הזה'); return; }
    window.open(url, '_blank', 'noopener');
    onSent(new Date().toISOString());
    logActivity('הודעת מסמכים לדוח שנתי', clientName);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast.success('ההודעה הועתקה'); }
    catch { toast.error('ההעתקה נכשלה'); }
  };
  const sentLabel = lastSent ? new Date(lastSent).toLocaleDateString('he-IL') : '';

  return (
    <div className="rounded-xl border border-green-200 bg-green-50/60 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-sm font-bold text-green-900 inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" />הודעת מסמכים לדוח שנתי</span>
        {sentLabel && <span className="text-xs text-green-900 bg-green-100 rounded-full px-2 py-0.5">נשלחה ב-{sentLabel}</span>}
      </div>

      <div className="flex gap-2 items-center flex-wrap">
        <label className="text-xs text-muted-foreground" htmlFor="docListSel">סוג לקוח</label>
        <select id="docListSel" value={listId} onChange={(e) => { setListId(e.target.value); setUnchecked(new Set()); setOverride(null); }}
          className="h-9 rounded-lg border bg-background px-2 text-sm">
          <option value="">{typeText ? `לא זוהה ("${typeText}") - בחר` : 'בחר סוג'}</option>
          {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <label className="text-xs text-muted-foreground" htmlFor="docYear">שנת מס</label>
        <Input id="docYear" type="number" value={year} onChange={(e) => { setYear(Number(e.target.value) || year); setOverride(null); }} className="h-9 w-24 rounded-lg" dir="ltr" />
      </div>

      {list && (
        <fieldset className="space-y-1">
          <legend className="text-xs font-bold text-muted-foreground mb-1">מה לבקש (אפשר להסיר פריטים)</legend>
          {list.items.map((item) => (
            <label key={item} className="flex items-start gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="mt-1" checked={!unchecked.has(item)} onChange={() => toggle(item)} />
              <span>{item}</span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="space-y-1">
        <label htmlFor="docExtra" className="text-xs font-bold text-muted-foreground">הוסף שורה משלך (לא חובה)</label>
        <Input id="docExtra" value={extra} onChange={(e) => { setExtra(e.target.value); setOverride(null); }} placeholder="למשל: חסר לנו גם אישור מקרן הפנסיה החדשה" className="h-9 rounded-lg" />
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="docText" className="text-xs font-bold text-muted-foreground">ההודעה (אפשר לערוך)</label>
          {override !== null && <button type="button" onClick={() => setOverride(null)} className="text-xs underline text-green-900 inline-flex items-center gap-1"><RotateCcw className="h-3 w-3" />שחזר נוסח</button>}
        </div>
        <textarea id="docText" value={text} onChange={(e) => setOverride(e.target.value)} rows={Math.min(18, text.split("\n").length + 1)}
          className="w-full rounded-lg border bg-background p-2 text-sm leading-relaxed" />
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button className="rounded-full gap-2 bg-green-700 hover:bg-green-800 text-white" onClick={send} disabled={!phone}>
          <MessageCircle className="h-4 w-4" />{phone ? 'פתח בוואטסאפ' : 'אין טלפון'}
        </Button>
        <Button variant="outline" className="rounded-full gap-2" onClick={copy}><Copy className="h-4 w-4" />העתק</Button>
      </div>
      <p className="text-xs text-muted-foreground">הכפתור פותח את ההודעה בוואטסאפ שלך, ואתה לוחץ "שלח". שום דבר לא נשלח אוטומטית.</p>
    </div>
  );
}

/** Editor for the per-client-type document lists. */
export function AnnualDocListsEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [lists, save] = useLists();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const patch = (id: string, p: Partial<AnnualDocList>) => save(lists.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const add = () => save([...lists, { id: `dl-${Date.now()}`, name: 'סוג חדש', keywords: [], items: [] }]);
  const remove = (id: string) => {
    if (confirmDel !== id) { setConfirmDel(id); setTimeout(() => setConfirmDel(null), 5000); return; }
    save(lists.filter((l) => l.id !== id)); setConfirmDel(null);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" className="w-[520px] max-w-full p-0 flex flex-col" dir="rtl">
        <SheetHeader className="p-4 border-b bg-primary/5">
          <SheetTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" />רשימות מסמכים לדוח שנתי</SheetTitle>
          <p className="text-xs text-muted-foreground text-right">לכל סוג לקוח, מה צריך לבקש ממנו. המערכת בוחרת רשימה לפי המילים בעמודה "מהות". הרשימות ההתחלתיות הן טיוטה, ערוך אותן לפי הידע שלכם.</p>
        </SheetHeader>
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {lists.map((l) => (
            <div key={l.id} className="rounded-xl border p-3 space-y-2">
              <div className="flex gap-2 items-center">
                <Input aria-label="שם הסוג" value={l.name} onChange={(e) => patch(l.id, { name: e.target.value })} className="h-9 rounded-lg font-bold" />
                <Button variant="ghost" size="sm" className="text-red-700 shrink-0" onClick={() => remove(l.id)}>
                  <Trash2 className="h-4 w-4 ml-1" />{confirmDel === l.id ? 'בטוח? לחץ שוב' : 'מחק'}
                </Button>
              </div>
              <label className="text-xs text-muted-foreground block">מילים שמזהות את הסוג (מופרדות בפסיק)
                <Input value={l.keywords.join(', ')} onChange={(e) => patch(l.id, { keywords: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} className="h-9 rounded-lg mt-1" />
              </label>
              <label className="text-xs text-muted-foreground block">מה לבקש (שורה לכל פריט)
                <textarea value={l.items.join('\n')} onChange={(e) => patch(l.id, { items: e.target.value.split('\n') })}
                  onBlur={(e) => patch(l.id, { items: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })}
                  rows={Math.max(4, l.items.length + 3)} className="w-full rounded-lg border bg-background p-2 text-sm mt-1" />
              </label>
            </div>
          ))}
          <Button variant="outline" className="rounded-full gap-2" onClick={add}><Plus className="h-4 w-4" />סוג לקוח חדש</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
