import assert from 'node:assert/strict';
import { test } from 'node:test';

import { build, mode, parseOpet, parsePo, titleTr, track } from './fuel.mjs';

test('il adları', () => {
  assert.equal(titleTr('AFYONKARAHİSAR'), 'Afyonkarahisar');
  assert.equal(titleTr('İSTANBUL AVRUPA'), 'İstanbul (Avrupa)');
  assert.equal(titleTr('ANADOLU_Y_MERKEZ'), 'Anadolu Y Merkez');
  assert.equal(titleTr('ŞEREFLİKOÇHİSAR'), 'Şereflikoçhisar');
});

test('en sık fiyat', () => {
  assert.equal(mode([74.5, 74.66, 74.66, null]), 74.66);
  assert.equal(mode([2, 1]), null); // geçersiz aralık
  assert.equal(mode([80, 70]), 70); // eşitlikte küçük
});

test('PO tablosu', () => {
  const cell = (v) => `<td><span class="with-tax">${v}</span><span class="without-tax">1</span></td>`;
  const row = (id, vals) => `<tr class="price-row district-${id}" data-disctrict-id="${id}">${vals.map(cell).join('')}</tr>`;
  const html = row('03431', ['74.90', '85.90', '76', '58', '46', '46.50']) + row('00600', ['75.10', '86.00', '76', '58', '46', '-']);
  assert.deepEqual(parsePo(html), { 934: { b: 74.9, d: 85.9, l: 46.5 }, 6: { b: 75.1, d: 86 } });
});

test('Opet ilçeleri', () => {
  const p = (code, amount) => ({ productCode: code, amount });
  const r = parseOpet([
    { districtName: 'MAMAK', prices: [p('A100', 75), p('A128', 86)] },
    { districtName: 'ÇANKAYA', prices: [p('A100', 75), p('A121', 87)] },
    { districtName: 'POLATLI', prices: [p('A100', 75.4)] },
  ]);
  assert.deepEqual(r.prov, { b: 75, d: 86 });
  assert.deepEqual(r.districts[0], ['Çankaya', 75, 87]);
});

test('değişim izi', () => {
  assert.deepEqual(track(undefined, 75, 1), { v: 75 });
  assert.deepEqual(track({ v: 75 }, 75, 2), { v: 75 });
  assert.deepEqual(track({ v: 75 }, 76.2, 3), { v: 76.2, p: 75, t: 3 });
  assert.deepEqual(track({ v: 76.2, p: 75, t: 3 }, 76.2, 4), { v: 76.2, p: 75, t: 3 });
  assert.deepEqual(track({ v: 76.2 }, null, 5), { v: 76.2 }); // kaynak boşsa eskisi kalır
});

test('kaynak düşerse önceki veri korunur', () => {
  const first = build(null, { 6: { name: 'Ankara', prov: { b: 75, d: 86 }, districts: [['Mamak', 75, 86]] } }, { 6: { b: 75.1, d: 86, l: 46 } }, 100);
  const second = build(first, null, { 6: { b: 76.1, d: 86, l: 46 } }, 200);
  const a = second.provinces[0];
  assert.deepEqual(a.b.op, { b: { v: 75 }, d: { v: 86 } });
  assert.deepEqual(a.b.po.b, { v: 76.1, p: 75.1, t: 200 });
  assert.deepEqual(a.od, [['Mamak', 75, 86]]);
  assert.equal(second.src.op, 100);
  assert.equal(second.src.po, 200);
});
