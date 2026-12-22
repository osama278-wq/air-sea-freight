import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_ENTRIES,
  clearHistory,
  loadHistory,
  removeHistoryEntry,
  saveHistoryEntry,
} from './storage';
import { normalizeFreightResponse } from './freight';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

test('saveHistoryEntry caps stored results at 10 and keeps newest first', () => {
  const storage = createMemoryStorage();

  for (let i = 1; i <= 12; i += 1) {
    const res = normalizeFreightResponse({
      ok: true,
      fileName: `po-${i}.pdf`,
      generatedAt: `2026-12-${String(i).padStart(2, '0')}T08:00:00Z`,
      po: { poNumber: `PO-${i}`, items: [] },
    });
    saveHistoryEntry(res, undefined, storage);
  }

  const loaded = loadHistory(storage);
  assert.equal(loaded.length, MAX_HISTORY_ENTRIES);
  assert.equal(loaded[0].data.po.poNumber, 'PO-12');
  assert.equal(loaded[9].data.po.poNumber, 'PO-3');

  const afterRemove = removeHistoryEntry(loaded[0].id, storage);
  assert.equal(afterRemove.length, 9);
  assert.equal(afterRemove[0].data.po.poNumber, 'PO-11');

  const afterClear = clearHistory(storage);
  assert.equal(afterClear.length, 0);
  assert.equal(loadHistory(storage).length, 0);
});

test('storage helpers never throw on corrupted JSON or failing localStorage', () => {
  const brokenStorage = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
  };

  assert.deepEqual(loadHistory(brokenStorage), []);
  const entry = normalizeFreightResponse({ fileName: 'a.pdf' });
  assert.equal(saveHistoryEntry(entry, undefined, brokenStorage).length, 1);

  const corruptStorage = createMemoryStorage();
  corruptStorage.setItem('freightiq_history_v1', '{not valid json');
  assert.deepEqual(loadHistory(corruptStorage), []);
});

test('history keeps the original response instead of nesting it on every save', () => {
  const storage = createMemoryStorage();
  const original = { fileName: 'a.pdf', generatedAt: 'x', po: { poNumber: 'P' } };
  for (let i = 0; i < 4; i += 1) {
    const other = normalizeFreightResponse({ ...original, generatedAt: String(i) });
    saveHistoryEntry(other, undefined, storage);
  }
  assert.deepEqual(loadHistory(storage)[3].data.raw, { ...original, generatedAt: '0' });
});
