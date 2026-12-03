import test from 'node:test';
import assert from 'node:assert/strict';
import { detectList, buildMessage, toWaUrl, defaultReportYear, DEFAULT_ANNUAL_DOC_LISTS as L } from './docMessage.ts';

test('detects the list from the "מהות" text, ignoring quote styles', () => {
  assert.equal(detectList('שכיר', L)?.id, 'dl-employee');
  assert.equal(detectList('ע"פ מורשה ב25', L)?.id, 'dl-self');
  assert.equal(detectList("ע''פ", L)?.id, 'dl-self');
  assert.equal(detectList('בעל חברה', L)?.id, 'dl-company');
  assert.equal(detectList('ני"ע', L)?.id, 'dl-securities');
  assert.equal(detectList('', L), null);
  assert.equal(detectList('משהו לא מוכר', L), null);
});

test('message lists the chosen documents and the firm', () => {
  const m = buildMessage({ name: 'דנה', items: ['טופס 106', 'אישור פנסיה'], year: 2026 });
  assert.match(m, /שלום דנה/);
  assert.match(m, /לשנת 2026/);
  assert.match(m, /• טופס 106\n• אישור פנסיה/);
  assert.match(m, /ד\.ש\.ב חשבונאות ומיסים$/);
});

test('message without documents does not ask for anything', () => {
  const m = buildMessage({ name: 'דנה', items: [], year: 2026 });
  assert.ok(!m.includes('נשמח שתשלח'));
});

test('whatsapp url: local numbers become international and text is encoded', () => {
  assert.equal(toWaUrl('054-123 4567', 'היי').startsWith('https://wa.me/972541234567?text='), true);
  assert.equal(toWaUrl('972541234567', 'x'), 'https://wa.me/972541234567?text=x');
  assert.equal(toWaUrl('', 'x'), '');
});

test('report year rolls over in September', () => {
  assert.equal(defaultReportYear(new Date('2026-12-03')), 2026);
  assert.equal(defaultReportYear(new Date('2027-02-10')), 2026);
  assert.equal(defaultReportYear(new Date('2026-06-01')), 2025);
});
