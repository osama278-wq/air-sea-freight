import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PDF_SIZE_BYTES,
  buildClipboardEmailText,
  buildJsonDownloadFilename,
  checkWebhookConfig,
  formatDimensions,
  formatElapsedTime,
  formatFileSize,
  formatIndicativePrice,
  getSafeHttpUrl,
  getWorkingStepIndex,
  isTop3Provider,
  normalizeConfidence,
  normalizeFreightResponse,
  sortOptionsByScore,
  validatePdfFile,
} from './freight';
import { DEMO_FREIGHT_RESPONSE } from '../data/demoResponse';

test('validatePdfFile accepts valid PDF up to 20 MB and rejects invalid files', () => {
  assert.equal(validatePdfFile(null).valid, false);
  assert.equal(
    validatePdfFile({ name: 'po.pdf', size: 1024, type: 'application/pdf' }).valid,
    true
  );
  assert.equal(
    validatePdfFile({ name: 'PO_UPPER.PDF', size: MAX_PDF_SIZE_BYTES, type: '' }).valid,
    true
  );
  assert.equal(
    validatePdfFile({ name: 'sheet.xlsx', size: 5000, type: 'application/vnd.ms-excel' }).valid,
    false
  );
  assert.equal(
    validatePdfFile({ name: 'huge.pdf', size: MAX_PDF_SIZE_BYTES + 1, type: 'application/pdf' }).valid,
    false
  );
  assert.equal(
    validatePdfFile({ name: 'empty.pdf', size: 0, type: 'application/pdf' }).valid,
    false
  );
});

test('getWorkingStepIndex maps exact elapsed time thresholds', () => {
  assert.equal(getWorkingStepIndex(0), 0);
  assert.equal(getWorkingStepIndex(19), 0);
  assert.equal(getWorkingStepIndex(20), 1);
  assert.equal(getWorkingStepIndex(29), 1);
  assert.equal(getWorkingStepIndex(30), 2);
  assert.equal(getWorkingStepIndex(149), 2);
  assert.equal(getWorkingStepIndex(150), 3);
  assert.equal(getWorkingStepIndex(299), 3);
  assert.equal(getWorkingStepIndex(-5), 0);
});

test('normalizeFreightResponse safely handles null, empty, and partial payloads without crashing', () => {
  const fromNull = normalizeFreightResponse(null);
  assert.equal(fromNull.ok, true);
  assert.equal(fromNull.po.items.length, 0);
  assert.equal(fromNull.options.length, 0);
  assert.equal(fromNull.emails.length, 0);
  assert.equal(fromNull.warnings.length, 0);
  assert.equal(fromNull.totals.totalWeightKg, null);

  const partial = normalizeFreightResponse({
    ok: true,
    po: {
      items: [{ description: 'Pump', totalWeightKg: null, dangerousGoods: 'true' }],
    },
    options: [
      { provider: 'Carrier A', score: 70 },
      { provider: 'Carrier B', score: null },
      { provider: 'Carrier C', score: 95 },
    ],
    emails: [{ provider: 'Carrier C', to: '', body: 'Hello' }],
  });

  assert.equal(partial.po.items.length, 1);
  assert.equal(partial.po.items[0].dangerousGoods, true);
  assert.equal(partial.po.items[0].line, 1);
  assert.equal(partial.emails[0].missingRecipient, true);

  const sorted = sortOptionsByScore(partial.options);
  assert.deepEqual(
    sorted.map((o) => o.provider),
    ['Carrier C', 'Carrier A', 'Carrier B']
  );
});

test('demo response normalizes cleanly with 3 top providers and 3 email drafts', () => {
  const normalized = normalizeFreightResponse(DEMO_FREIGHT_RESPONSE);
  assert.equal(normalized.ok, true);
  assert.equal(normalized.origin, 'Ningbo, China');
  assert.equal(normalized.top3.length, 3);
  assert.equal(normalized.emails.length, 3);
  assert.equal(isTop3Provider('kuehne+nagel oman', normalized.top3), true);
  assert.equal(isTop3Provider('Oman Air Cargo (via Forwarder)', normalized.top3), false);
});

test('getSafeHttpUrl allows http/https and rejects javascript/data protocols', () => {
  assert.equal(getSafeHttpUrl('https://www.maersk.com/rates'), 'https://www.maersk.com/rates');
  assert.equal(getSafeHttpUrl('http://example.com'), 'http://example.com/');
  assert.equal(getSafeHttpUrl('www.dhl.com'), 'https://www.dhl.com/');
  assert.equal(getSafeHttpUrl('javascript:alert(1)'), null);
  assert.equal(getSafeHttpUrl('data:text/html,<script>'), null);
  assert.equal(getSafeHttpUrl(''), null);
});

test('formatters and config helper produce clean output', () => {
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatElapsedTime(125), '2:05');
  assert.equal(formatDimensions(120, 80, 95), '120 × 80 × 95 cm');
  assert.equal(formatDimensions(120, null, 95), '—');
  assert.equal(formatIndicativePrice(128, 'USD', 'W/M'), 'USD 128 / W/M');
  assert.equal(formatIndicativePrice(null, 'USD', 'kg'), 'Quote on request');
  assert.equal(normalizeConfidence('High'), 'high');
  assert.equal(normalizeConfidence('medium'), 'medium');
  assert.equal(normalizeConfidence(undefined), 'low');

  const cfg = checkWebhookConfig('', undefined);
  assert.equal(cfg.configured, false);
  assert.deepEqual(cfg.missingVars, ['VITE_N8N_WEBHOOK_URL', 'VITE_FREIGHTIQ_KEY']);

  const demoNorm = normalizeFreightResponse(DEMO_FREIGHT_RESPONSE);
  assert.equal(buildJsonDownloadFilename(demoNorm), 'PO-MCT-2026-4418-freightiq.json');

  const clip = buildClipboardEmailText(demoNorm.emails[1]);
  assert.ok(clip.includes('To: [Add recipient]'));
  assert.ok(clip.includes('Subject: RFQ:'));
});
