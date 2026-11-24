import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_WORKSPACE, type Workspace } from '../model';
import { emptyWeeklyReport, profileDefaults } from './reports';
import { fillWeeklyDeck, weeklyDeckData } from './template-export';

// Fills the real weekly template (public/templates) and reads the result back.
const template = readFileSync(new URL('../../../public/templates/weekly-team-meeting-template.pptx', import.meta.url));
const workspace: Workspace = {
  ...structuredClone(EXAMPLE_WORKSPACE),
  plans: {
    weekly: {
      '2026-11-02': [{ id: 'a', action: 'Send revised deliverable', projectId: 'p3', dueDate: '2026-11-04', priority: 'High', status: 'In progress', notes: 'Waiting on data' }],
      '2026-11-09': [{ id: 'b', action: 'Book client workshop', projectId: 'p4', dueDate: '2026-11-12', priority: 'Medium', status: 'Not started', notes: '' }]
    },
    monthly: {}
  }
};
const project = (id: string) => workspace.projects.find(item => item.id === id);
const data = weeklyDeckData(workspace, '2026-11-02', emptyWeeklyReport(), { ...profileDefaults, facilitator: 'Fadila' }, id => project(id)?.name ?? '', id => project(id)?.type ?? 'Internal', '2026-11-24');

async function filledSlide(index: number) {
  const out = await JSZip.loadAsync(await fillWeeklyDeck(await JSZip.loadAsync(template), data));
  return out.file(`ppt/slides/slide${index}.xml`)!.async('string');
}

describe('weekly deck data', () => {
  it('totals the week by project type', () => expect(data.totalsLine).toBe('Total time logged: 14 h   |   Internal: 5 h   ·   External: 8 h   ·   Admin: 1 h'));
  it("uses this week's plan for the review and next week's plan for the action plan when no inputs exist", () => {
    expect(data.actions).toEqual([['Send revised deliverable', 'Example – Client project 1', 'Nov 4', 'Delayed', 'Waiting on data']]); // overdue on Nov 24
    expect(data.nextActions).toEqual([['Book client workshop', 'Example – Client project 2', 'Nov 12', 'Medium']]);
  });
  it('lists every category for the bar chart', () => expect(data.categories.map(([name]) => name)).toEqual(workspace.categories));
});

describe('fillWeeklyDeck', () => {
  it('fills the cover', async () => {
    const xml = await filledSlide(1);
    expect(xml).toContain('Week: 45  |  Date: Nov 2, 2026');
    expect(xml).toContain('Facilitator: Fadila');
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
    expect(await filledSlide(3)).toContain('Total time logged: 14 h');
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
    expect(hoursCell).toMatch(/<a:r><a:rPr[^>]*>[\s\S]*?<a:t>\d+<\/a:t><\/a:r><a:endParaRPr/);
  });
});
