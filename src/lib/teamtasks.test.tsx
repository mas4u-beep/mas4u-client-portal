import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { TeamTasks } from '../components/TeamTasks.tsx';

const mk = (over: any = {}) => ({
  users: [{ id: 'u1', name: 'דנה כהן', email: 'd@x.co' }, { id: 'u2', name: 'בוס בוס', email: 'b@x.co' }],
  notifications: [],
  employees: [{ id: 'e1', name: 'דנה כהן', email: 'd@x.co' }],
  teamTasks: [
    { id: 'a', employeeId: 'e1', task: 'ראשונה', priority: 'low', isDone: false, status: 'open', order: 1, assignedByName: 'בוס בוס', createdAt: '2026-01-01' },
    { id: 'b', employeeId: 'e1', task: 'שנייה', priority: 'high', isDone: false, status: 'open', order: 0, assignedByName: 'בוס בוס', createdAt: '2026-01-02',
      questions: [{ id: 'q1', from: 'דנה כהן', text: 'איזו שנה?', at: '2026-01-03' }] },
    { id: 'c', employeeId: 'e1', task: 'שלישית', priority: 'low', isDone: false, status: 'open', order: 2, assignedByName: 'בוס בוס', createdAt: '2026-01-04' },
    { id: 'd', employeeId: 'e1', task: 'רביעית', priority: 'low', isDone: false, status: 'open', order: 0, assignedByName: 'בוס בוס', createdAt: '2026-01-05' },
  ],
  ...over,
});
const html = (db: any, user: any) =>
  renderToString(<TeamTasks db={db} setDb={() => {}} saveDB={() => {}} currentUser={user} />).replace(/<!-- -->/g, '');

test('manual order wins over priority', () => {
  const h = html(mk(), { id: 'u1', name: 'דנה כהן', email: 'd@x.co' });
  assert.ok(h.indexOf('רביעית') < h.indexOf('שלישית'));
});

test('employee sees ask button and pending question; boss sees an answer box', () => {
  const emp = html(mk(), { id: 'u1', name: 'דנה כהן', email: 'd@x.co' });
  assert.match(emp, /איזו שנה\?/);
  assert.match(emp, /ממתין לתשובה/);
  const boss = html(mk(), { id: 'u2', name: 'בוס בוס', email: 'b@x.co' });
  assert.match(boss, /aria-label="תשובה לשאלה"/);
});

test('my tasks are grouped by urgency and the team section is collapsed', () => {
  const y = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const db = mk({
    employees: [{ id: 'e1', name: 'דנה כהן', email: 'd@x.co' }, { id: 'e2', name: 'יוסי', email: 'y@x.co' }],
    teamTasks: [
      { id: '1', employeeId: 'e1', task: 'משימה באיחור', priority: 'low', status: 'open', dueDate: y(-2), createdAt: '2026-01-01' },
      { id: '2', employeeId: 'e1', task: 'משימה להיום', priority: 'low', status: 'open', dueDate: y(0), createdAt: '2026-01-01' },
      { id: '3', employeeId: 'e1', task: 'משימה לשבוע', priority: 'low', status: 'open', dueDate: y(4), createdAt: '2026-01-01' },
      { id: '4', employeeId: 'e1', task: 'משימה רחוקה', priority: 'low', status: 'open', dueDate: y(30), createdAt: '2026-01-01' },
      { id: '5', employeeId: 'e2', task: 'משימה של יוסי', priority: 'low', status: 'open', createdAt: '2026-01-01' },
    ],
  });
  const h = html(db, { id: 'u1', name: 'דנה כהן', email: 'd@x.co' });
  const pos = ['באיחור', 'להיום', 'השבוע', 'בהמשך'].map((g) => h.indexOf('>' + g));
  assert.ok(pos.every((p, i) => p > -1 && (i === 0 || p > pos[i - 1])), 'groups present in urgency order');
  assert.ok(!h.includes('משימה של יוסי'), 'team tasks hidden until expanded');
});
