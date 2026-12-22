import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_COSTS, parseAmount, rankQuotes, type ReceivedQuote } from './quotes';

const quote = (provider: string, extra: Partial<ReceivedQuote>): ReceivedQuote => ({
  id: provider,
  provider,
  mode: 'Sea LCL',
  currency: 'USD',
  costs: { freight: 500, origin: 0, port: 100, customs: 50, delivery: 100 },
  transitDays: 25,
  validUntil: '',
  ...extra,
});

test('rankQuotes compares total cost across currencies', () => {
  const ranked = rankQuotes(
    [
      quote('Dollar', {}),
      quote('Rial', { currency: 'OMR', costs: { freight: 200, origin: 0, port: 40, customs: 20, delivery: 20 } }),
    ],
    '2026-12-22'
  );
  assert.deepEqual(ranked.map((q) => q.provider), ['Rial', 'Dollar']);
  assert.equal(ranked[0].totalOmr.toFixed(3), '280.000');
  assert.equal(ranked[1].totalOmr.toFixed(3), '288.375');
  assert.equal(ranked[1].aboveLowestOmr?.toFixed(3), '8.375');
});

test('rankQuotes never ranks incomplete or expired quotes as cheapest', () => {
  const ranked = rankQuotes(
    [
      quote('Cheap but incomplete', { costs: { ...EMPTY_COSTS, freight: 100 } }),
      quote('Cheap but expired', { costs: { freight: 1, origin: 0, port: 0, customs: 0, delivery: 0 }, validUntil: '2026-12-21' }),
      quote('Valid', { validUntil: '2026-12-22' }),
    ],
    '2026-12-22'
  );
  assert.equal(ranked[0].provider, 'Valid');
  assert.equal(ranked[0].rank, 1);
  assert.deepEqual(ranked.slice(1).map((q) => q.rank), [null, null]);
  assert.equal(ranked[1].missing.length, 4);
});

test('parseAmount separates blank, zero and invalid input', () => {
  assert.equal(parseAmount(' '), null);
  assert.equal(parseAmount('0'), 0);
  assert.equal(parseAmount('1,250.50'), 1250.5);
  assert.equal(parseAmount('-5'), undefined);
  assert.equal(parseAmount('abc'), undefined);
});
