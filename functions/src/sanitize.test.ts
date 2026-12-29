import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanArticles, cleanSignals } from './sanitize';

test('AI-extracted articles with unsafe links are dropped and odd values are normalised', () => {
  const ok = { titleEn: 'T', url: 'https://example.com/a', tag: 'made-up', date: 'yesterday', extra: 'x' };
  const cleaned = cleanArticles(
    [ok, { ...ok, url: 'javascript:alert(1)' }, { ...ok, url: 'not a url' }, { url: ok.url }, null, 'x'],
    '2026-01-02',
  );
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].tag, 'policy');
  assert.equal(cleaned[0].date, '2026-01-02');
  assert.equal(cleaned[0].source, 'News');
  assert.equal('extra' in cleaned[0], false);
  assert.deepEqual(cleanArticles(undefined, '2026-01-02'), []);
});

test('AI-extracted shortage signals need a place and a web source, and cannot set their own status', () => {
  const ok = { district: 'Dhaka', facility: 'IDH', source_url: 'https://example.com', is_shortage: true };
  const cleaned = cleanSignals([{ ...ok, status: 'confirmed' }, { ...ok, district: '' }, { ...ok, source_url: 'data:x' }]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].confidence, 'LOW');
  assert.equal('status' in cleaned[0], false);
  assert.equal(cleanSignals([{ ...ok, is_shortage: 'yes' }])[0].is_shortage, false);
});
