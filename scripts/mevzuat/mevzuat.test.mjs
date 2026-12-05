import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { articleHash, changedArticles, manifestEntry, toLawFile } from './build.mjs';
import { byAbbr, LAWS } from './laws.mjs';
import { parseLaw } from './parse.mjs';

const html = readFileSync(new URL('./fixtures/sample.html', import.meta.url), 'utf8');
const r = parseLaw(html);
const get = (k) => r.articles.find((a) => a.key === k);

test('künye', () => {
  assert.deepEqual(r.meta, { number: '9999', accepted: '1/2/2020', rgDate: '3/2/2020', rgNo: '31000' });
});

test('maddeler: anahtar, etiket, sıra', () => {
  assert.deepEqual(
    r.articles.map((a) => a.key),
    ['1', '2', '3', 'ek-1', '3/a', 'gecici-1'],
  );
  assert.equal(get('ek-1').label, 'Ek Madde 1');
  assert.equal(get('gecici-1').label, 'Geçici Madde 1');
  assert.equal(get('3/a').label, 'Madde 3/A');
});

test('kenar başlığı ve satır kırılımı', () => {
  assert.equal(get('1').title, 'Amaç ve kapsam');
  assert.equal(get('2').title, 'Tanımlar');
  assert.equal(get('1').text[0], '(1) Bu Kanunun amacı örnek vermektir.[1]');
  assert.equal(get('1').text[2], 'b) İkinci bent.');
});

test('"MADDE 2. -" biçimi ve tablo satırları', () => {
  assert.deepEqual(get('2').text, ['(1) Bu Kanunda geçen;', 'Terim | Anlam', 'Örnek | Deneme']);
});

test('başlık yolu (kısım › bölüm)', () => {
  assert.deepEqual(get('1').path, ['BİRİNCİ KISIM · Genel Hükümler', 'BİRİNCİ BÖLÜM · Amaç']);
  assert.deepEqual(get('3').path, ['BİRİNCİ KISIM · Genel Hükümler', 'İKİNCİ BÖLÜM · Diğer Hükümler']);
});

test('dipnot bağlanır', () => {
  assert.equal(get('1').notes.length, 1);
  assert.match(get('1').notes[0].text, /^1\/1\/2023 tarihli ve 9996 sayılı/);
});

test('işlenemeyen hükümler madde sayılmaz', () => {
  assert.equal(r.articles.filter((a) => a.key.startsWith('gecici')).length, 1);
  assert.equal(r.appendix[0], '9999 SAYILI KANUNA İŞLENEMEYEN HÜKÜMLER');
  assert.equal(r.appendix.length, 2);
});

test('kanun dosyası + değişiklik tespiti', () => {
  const law = { no: '9999', abbr: ['ork'], title: 'Örnek Kanun', area: 'diger' };
  const a = toLawFile(law, r, { tertip: 5, fetchedAt: 'x' });
  assert.equal(a.id, '1-9999');
  assert.equal(a.toc.length, 2);
  assert.equal(a.articles[0].p, 0);
  assert.deepEqual(a.articles[0].n, [[1, a.articles[0].n[0][1]]]);

  // Aynı girdi → aynı hash; 2. maddede metin değişirse yalnız o madde "değişti"
  assert.equal(toLawFile(law, r, { tertip: 5, fetchedAt: 'y' }).hash, a.hash);
  const r2 = structuredClone(r);
  r2.articles[1].text = ['(1) Değişti.'];
  r2.articles.push({ key: '4', label: 'Madde 4', title: null, path: [], text: ['Yeni'], notes: [] });
  const b = toLawFile(law, r2, { tertip: 5, fetchedAt: 'y' });
  assert.notEqual(b.hash, a.hash);
  assert.deepEqual(changedArticles(a, b), ['2', '4']);

  const e1 = manifestEntry(a, 100, null, null, 'T1');
  assert.equal(e1.updatedAt, 'T1');
  assert.equal(manifestEntry(a, 100, e1, a, 'T2').updatedAt, 'T1');
  const e2 = manifestEntry(b, 120, e1, a, 'T3');
  assert.equal(e2.updatedAt, 'T3');
  assert.deepEqual(e2.changed, ['2', '4']);
});

test('dipnot eklenmesi madde hash\'ini değiştirmez', () => {
  const a = get('1');
  assert.equal(articleHash({ ...a, notes: [] }), articleHash(a));
});

test('kanun listesi: benzersiz no, kısaltmalar katlanmış', () => {
  const nos = LAWS.map((l) => l.no);
  assert.equal(new Set(nos).size, nos.length);
  const all = new Map();
  for (const l of LAWS) {
    for (const a of l.abbr) {
      assert.match(a, /^[a-z0-9]+$/, `${l.no}: ${a}`);
      assert.ok(!all.has(a) || all.get(a) === l.no, `çakışma: ${a}`);
      all.set(a, l.no);
    }
  }
  assert.equal(byAbbr('TCK').no, '5237');
  assert.equal(byAbbr('6098').no, '6098');
  assert.ok(LAWS.filter((l) => l.core).length === 6);
});
