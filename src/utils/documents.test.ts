import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TOTAL_SIZE_BYTES,
  addFiles,
  appendDocuments,
  getDocumentKind,
  sheetsToText,
  validateFiles,
} from './documents';

const info = (name: string, size = 1000, type = '') => ({ name, size, type });

test('getDocumentKind recognises the three accepted formats', () => {
  assert.equal(getDocumentKind(info('PO.PDF')), 'pdf');
  assert.equal(getDocumentKind(info('list.xlsx')), 'xlsx');
  assert.equal(getDocumentKind(info('order.docx')), 'docx');
  assert.equal(getDocumentKind(info('noext', 1, 'application/pdf')), 'pdf');
  assert.equal(getDocumentKind(info('old.xls')), null);
});

test('addFiles keeps valid files and explains refused ones', () => {
  const four = addFiles([], [info('a.pdf'), info('b.xlsx'), info('c.docx'), info('d.pdf')]);
  assert.deepEqual(four.files.map((f) => f.name), ['a.pdf', 'b.xlsx', 'c.docx']);
  assert.match(four.errors[0], /limit is 3 files/);

  const mixed = addFiles([info('a.pdf')], [info('a.pdf'), info('x.xls'), info('e.pdf', 0), info('b.docx')]);
  assert.deepEqual(mixed.files.map((f) => f.name), ['a.pdf', 'b.docx']);
  assert.equal(mixed.errors.length, 3);
  assert.match(mixed.errors[1], /save it as \.xlsx/);

  const half = MAX_TOTAL_SIZE_BYTES / 2;
  assert.equal(addFiles([info('a.pdf', half)], [info('b.pdf', half)]).files.length, 2);
  assert.equal(addFiles([info('a.pdf', half)], [info('b.pdf', half + 1)]).files.length, 1);
});

test('validateFiles requires at least one file', () => {
  assert.match(validateFiles([]) ?? '', /at least one/);
  assert.equal(validateFiles([info('a.pdf')]), null);
});

test('sheetsToText keeps columns aligned and drops blank rows and sheets', () => {
  const text = sheetsToText([
    { sheet: 'PO', data: [['Item', null, 'Kg'], [null, null, null], ['Valve', new Date('2026-12-14T00:00:00Z'), 12.5]] },
    { sheet: 'Empty', data: [[null]] },
  ]);
  assert.equal(text, '[Sheet: PO]\nItem |  | Kg\nValve | 2026-12-14 | 12.5');
});

test('appendDocuments numbers PDF fields and rejects fake PDFs', async () => {
  const pdf = (name: string) => new File(['%PDF-1.7 test'], name);
  const form = new FormData();
  await appendDocuments(form, [pdf('a.pdf'), pdf('b.pdf')]);
  assert.equal((form.get('po') as File).name, 'a.pdf');
  assert.equal((form.get('po2') as File).name, 'b.pdf');
  assert.equal(form.get('fileCount'), '2');
  assert.equal(form.get('documentText'), '');

  await assert.rejects(
    appendDocuments(new FormData(), [new File(['hello'], 'fake.pdf')]),
    /not a valid PDF/
  );
});
