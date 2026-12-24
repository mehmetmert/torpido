import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSessions, parseCalendar, sessionOf } from './yds-exams.mjs';

const COL = (kind, ad, title, when) =>
  `<div class="takvimSinavKolon ${kind}" style="display:none" data-sinavad="${ad}" data-yil="2027" data-aciklama="" data-sirasi="1" data-tarih="2027-01-01">
   <h6><a href="/SinavGrubu/Index/7">${ad}</a></h6><hr /><p> Yabanc&#x131; Dil </p><hr /><p> ${title} </p><hr /><p>Tarih:</p><p class="ltr">${when}</p></div>`;

test('sessionOf: kimlik ve etiketler; İngilizce olmayan e-YDS atılır', () => {
  assert.deepEqual(sessionOf('YDS', '2027-YDS/1'), { id: '2027-yds-1', group: 'yds', label: { tr: 'YDS 2027/1', en: 'YDS 2027/1' } });
  assert.equal(sessionOf('e-YDS', 'e-YDS 2027/8 Almanca/Fransızca'), null);
  assert.deepEqual(sessionOf('e-YDS', 'e-YDS 2027/11 Farsça/İngilizce').label, { tr: 'e-YDS 2027/11 Farsça/İngilizce', en: 'e-YDS 2027/11 (English)' });
  assert.deepEqual(sessionOf('e-YÖKDİL', 'e-YÖKDİL 2027/2 İngilizce-Sağlık Bilimleri').label, { tr: 'e-YÖKDİL 2027/2 Sağlık Bilimleri', en: 'e-YÖKDİL 2027/2 Health Sciences' });
  assert.equal(sessionOf('KPSS', '2027-KPSS'), null);
});

test('parseCalendar: kolonları birleştirir, geçersiz pencereyi atar', () => {
  const html =
    COL('basvurutarihi', 'YDS', '2027-YDS/1', '03.02.2027 | 11.02.2027') +
    COL('gecbasvurutarihi', 'YDS', '2027-YDS/1', '18.02.2027 10:00<br>18.02.2027 23:59') +
    COL('sinavtarihi', 'YDS', '2027-YDS/1', '28.03.2027') +
    COL('sonuctarihi', 'YDS', '2027-YDS/1', '21.04.2027') +
    COL('basvurutarihi', 'e-YDS ', 'e-YDS 2027/1 &#x130;ngilizce', '04.01.2027 | 07.01.2027') +
    COL('sinavtarihi', 'e-YDS ', 'e-YDS 2027/1 &#x130;ngilizce', '16.01.2027') +
    COL('sinavtarihi', 'Y&#xD6;KD&#x130;L', '2027-Y&#xD6;KD&#x130;L/1', '28.02.2027') +
    COL('sonuctarihi', 'Y&#xD6;KD&#x130;L', '2027-Y&#xD6;KD&#x130;L/1', '01.01.2027') + // sınavdan önce → atılır
    COL('basvurutarihi', 'e-YDS', 'e-YDS 2027/9 &#x130;ngilizce', '04.08.2027 | 12.08.2027'); // sınav tarihi yok → atılır
  const r = parseCalendar(html);
  assert.equal(r.length, 3);
  assert.deepEqual(r[0], { id: '2027-eyds-1', group: 'eyds', label: { tr: 'e-YDS 2027/1 İngilizce', en: 'e-YDS 2027/1 (English)' }, date: '2027-01-16', apply: { from: '2027-01-04', to: '2027-01-07' } });
  assert.deepEqual(r[1], { id: '2027-yokdil-1', group: 'yokdil', label: { tr: 'YÖKDİL 2027/1', en: 'YÖKDİL 2027/1' }, date: '2027-02-28' });
  assert.deepEqual(r[2].late, { from: '2027-02-18', to: '2027-02-18' });
  assert.equal(r[2].result, '2027-04-21');
});

test('mergeSessions: yeni kazanır, düşen eski korunur', () => {
  const a = { id: 'a', date: '2026-01-01' };
  const b = { id: 'b', date: '2027-01-01', v: 1 };
  assert.deepEqual(mergeSessions([a, { id: 'b', date: '2027-01-01', v: 0 }], [b]), [a, b]);
});

test('YDT: only the YKS 3rd session (YDT), labelled YDT', () => {
  assert.deepEqual(sessionOf('YKS', '2027-YKS 3. Oturum (YDT)'), { id: '2027-ydt', group: 'ydt', label: { tr: 'YDT 2027', en: 'YDT 2027' } });
  assert.equal(sessionOf('YKS', '2027-YKS 1. Oturum (TYT)'), null);
  assert.equal(sessionOf('YKS', '2027-YKS 2. Oturum (AYT)'), null);
});
