import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { type WeeklyReport, type Workspace } from '../model';
import { TEST_PROFILE, TEST_WORKSPACE } from '../test-fixtures';
import { emptyMonthlyReport, emptyWeeklyReport } from './reports';
import { fillMonthlyDocument, fillWeeklyDeck, monthlyReportData, weeklyDeckData } from './template-export';

// Fills the real weekly template (public/templates) and reads the result back.
const template = readFileSync(new URL('../../../public/templates/weekly-team-meeting-template.pptx', import.meta.url));
const workspace: Workspace = {
  ...structuredClone(TEST_WORKSPACE),
  plans: {
    weekly: {
      '2026-11-02': [{ id: 'a', action: 'Send revised deliverable', projectId: 'p3', dueDate: '2026-11-04', priority: 'High', status: 'In progress', notes: 'Waiting on data' }],
      '2026-11-09': [{ id: 'b', action: 'Book client workshop', projectId: 'p4', dueDate: '2026-11-12', priority: 'Medium', status: 'Not started', notes: '' }]
    },
    monthly: {}
  }
};
const project = (id: string) => workspace.projects.find(item => item.id === id);
const data = weeklyDeckData(workspace, '2026-11-02', emptyWeeklyReport(), { ...TEST_PROFILE, facilitator: 'Test Facilitator' }, id => project(id)?.name ?? '', id => project(id)?.type ?? 'Internal', '2026-11-24');

async function filledSlide(index: number) {
  const out = await JSZip.loadAsync(await fillWeeklyDeck(await JSZip.loadAsync(template), data));
  return out.file(`ppt/slides/slide${index}.xml`)!.async('string');
}

describe('weekly deck data', () => {
  it('totals the week by project type', () => expect(data.totalsLine).toBe('Total time logged: 14h   |   Internal: 5h   ·   External: 8h   ·   Admin: 1h'));
  it("uses this week's plan for the review and next week's plan for the action plan when no inputs exist", () => {
    expect(data.actions).toEqual([['Send revised deliverable', 'Client project 1', 'Nov 4', 'Delayed', 'Waiting on data']]); // overdue on Nov 24
    expect(data.nextActions).toEqual([['Book client workshop', 'Client project 2', 'Nov 12', 'Medium']]);
  });
  it('lists every category for the bar chart', () => expect(data.categories.map(([name]) => name)).toEqual(workspace.categories));
});

describe('fillWeeklyDeck', () => {
  it('exports the profile owner’s daily attendance as a single row', async () => {
    const report: WeeklyReport = {
      ...emptyWeeklyReport(),
      personalAttendance: { attendedDays: 0, days: ['Present', 'Absent', 'Excused', 'Present', '', ''], comment: 'Client visit' },
      attendance: [{ id: 'other', name: 'Sara', attendedDays: 5, comment: '' }]
    };
    const deckData = weeklyDeckData(workspace, '2026-11-02', report, TEST_PROFILE, id => project(id)?.name ?? '', id => project(id)?.type ?? 'Internal', '2026-11-24');
    expect(deckData.attendanceSummary).toBe('2 / 6');
    expect(deckData.attendance).toHaveLength(1);
    const deck = await JSZip.loadAsync(await fillWeeklyDeck(await JSZip.loadAsync(template), deckData));
    const slide = await deck.file('ppt/slides/slide4.xml')!.async('string');
    expect(slide.match(/<a:tr\b/g)).toHaveLength(2);
    expect(slide).toContain('Personal Standup Attendance');
    const values = [...slide.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(match => match[1]);
    expect(values.slice(values.indexOf('Test User'), values.indexOf('Client visit') + 1).filter(Boolean))
      .toEqual(['Test User', 'Present', 'Absent', 'Excused', 'Present', '2/6', 'Client visit']);
    const monthly = monthlyReportData({
      ...workspace, reports: { ...workspace.reports, weekly: { '2026-11-02': report } }
    }, '2026-11', emptyMonthlyReport(), TEST_PROFILE, id => project(id)?.name ?? '', id => project(id)?.type ?? 'Internal', '2026-11-24');
    expect(monthly.kpis.at(-1)).toBe('2 / 6 days');
  });

  it('fills the cover', async () => {
    const xml = await filledSlide(1);
    expect(xml).toContain('Week: 45  |  Date: Nov 2, 2026');
    expect(xml).toContain('Facilitator: Test Facilitator');
    expect(xml).toContain('Version: 1.0  |  Status: Final');
  });
  it('fills table rows after the header, keeps row numbers, and uses the body colour', async () => {
    const xml = await filledSlide(2);
    const firstRow = xml.match(/<a:tr\b[\s\S]*?<\/a:tr>/g)![1];
    expect(firstRow).toContain('<a:t>1</a:t>');
    expect(firstRow).toContain('Send revised deliverable');
    expect(firstRow).not.toContain('8A8A8A');
  });
  it('fills the totals and highlights', async () => {
    expect(await filledSlide(3)).toContain('Total time logged: 14h');
    const highlights = await filledSlide(6);
    expect(highlights).toContain('<a:t>INT-01</a:t>'); // the project code in the teal box
    expect(highlights).toContain('<a:t>Model v2</a:t>');
  });
  it('puts each project code in the Code column', async () => {
    const firstRow = (await filledSlide(5)).match(/<a:tr\b[\s\S]*?<\/a:tr>/g)![1];
    expect(firstRow.match(/<a:tc\b[\s\S]*?<\/a:tc>/g)![0]).toContain('<a:t>EXT-01</a:t>'); // the project with most hours
  });
  it('fills cells that hold only an empty paragraph, with the run before the paragraph end', async () => {
    const xml = await filledSlide(5);
    const hoursCell = xml.match(/<a:tr\b[\s\S]*?<\/a:tr>/g)![1].match(/<a:tc\b[\s\S]*?<\/a:tc>/g)![3];
    expect(hoursCell).toMatch(/<a:r><a:rPr[^>]*>[\s\S]*?<a:t>(?:\d+h(?: \d+m)?|\d+m)<\/a:t><\/a:r><a:endParaRPr/);
  });
});

// ---- Monthly report (public/templates/monthly-report-template.docx) ----

const monthlyTemplate = readFileSync(new URL('../../../public/templates/monthly-report-template.docx', import.meta.url));
const monthWorkspace: Workspace = {
  ...structuredClone(workspace),
  reports: { ...workspace.reports, weekly: { '2026-11-02': { ...emptyWeeklyReport(), attendance: [{ id: 'a1', name: 'Test User', attendedDays: 5, comment: '' }] } } },
  plans: { weekly: {}, monthly: { '2026-12': [{ id: 'm1', action: 'Deliver phase 2 model', projectId: 'p1', dueDate: '2026-12-15', priority: 'High', status: 'Not started', notes: '' }] } }
};
const monthData = monthlyReportData(monthWorkspace, '2026-11', emptyMonthlyReport(), TEST_PROFILE, id => project(id)?.name ?? '', id => project(id)?.type ?? 'Internal', '2026-11-24');

async function filledMonthly() {
  const zip = await JSZip.loadAsync(monthlyTemplate);
  return fillMonthlyDocument(await zip.file('word/document.xml')!.async('string'), monthData);
}
const cellsOf = (xmlText: string, table: number, row: number) => xmlText.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g)![table].match(/<w:tr\b[\s\S]*?<\/w:tr>/g)![row].match(/<w:tc\b[\s\S]*?<\/w:tc>/g)!.map(cell => [...cell.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map(match => match[1]).join(''));

describe('monthly report', () => {
  it('ships a clean template (no leftover example report)', async () => {
    const xmlText = await (await JSZip.loadAsync(monthlyTemplate)).file('word/document.xml')!.async('string');
    for (const leftover of ['OEPT', 'E360', 'BPMN', '55h', '63.6%']) expect(xmlText).not.toContain(leftover);
  });
  it('fills the title, version line and profile', async () => {
    const xmlText = await filledMonthly();
    expect(xmlText).toContain('November 2026 — Test User');
    expect(xmlText).toContain('Prepared for Test Organization | Version: 1.0 | Status: Final');
    expect(cellsOf(xmlText, 0, 0)).toEqual(['Employee name', 'Test User', 'Reporting month', 'November 2026']);
  });
  it('fills the KPIs, including stand-up attendance from the weekly inputs', async () => {
    expect(cellsOf(await filledMonthly(), 1, 0)).toEqual(['14h', '5h (35.7%)', '8h (57.1%)', '2', '5 / 6 days']);
  });
  it('maps time allocation onto the fixed rows, by week', async () => {
    const xmlText = await filledMonthly();
    expect(cellsOf(xmlText, 3, 2)).toEqual(['Internal project 1', '5h', '0m', '0m', '0m', '0m', '5h', '35.7%']);
    expect(cellsOf(xmlText, 3, 11)[0]).toBe('Client project 1');
    expect(cellsOf(xmlText, 3, 17)).toEqual(['', '', '', '', '', '', '', '']); // no leftover example row
    expect(cellsOf(xmlText, 3, 21)).toEqual(['TOTAL HOURS', '14h', '0m', '0m', '0m', '0m', '14h', '100%']);
  });
  it("uses next month's action plan for the focus section when no priorities are typed", async () => {
    expect(cellsOf(await filledMonthly(), 5, 1)).toEqual(['Internal project 1', 'Deliver phase 2 model', 'Dec 15', '']);
  });
});
