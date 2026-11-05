import assert from 'node:assert/strict';
import test from 'node:test';
import { paginatePdfRows, pdfTextLines } from './pdfReportStyles';

test('report pagination preserves every row in order and budgets long wrapped text', () => {
  const rows = ['Short', 'A long pond name '.repeat(12), 'Last row'];
  const pages = paginatePdfRows(rows, 100, value => pdfTextLines(value, 20) * 12);
  assert.deepEqual(pages.flat(), rows);
  assert.equal(pages.length, 3);
  assert.deepEqual(pages[1], [rows[1]]);
  assert.deepEqual(paginatePdfRows([], 100, () => 10), [[]]);
});

test('line budgeting handles explicit newlines and full-width characters', () => {
  assert.equal(pdfTextLines('First\nSecond', 20), 2);
  assert.equal(pdfTextLines('池'.repeat(25), 10), 3);
});
