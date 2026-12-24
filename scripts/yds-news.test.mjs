import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode, isBooklet, merge, parseList } from './yds-news.mjs';

const ITEM = (href, title, date) =>
  `<a class="duyuru-list-item" href="${href}" data-search-text="${title} ${date} 8 Aral&#x131;k 2026" title="${title}">
   <div class="duyuru-list-date"><span class="duyuru-list-day">8</span></div></a>`;

test('decode: hex/decimal/named entities', () => {
  assert.equal(decode('S&#x131;nav Sonu&#xE7;lar&#x131; &amp; A&#231;'), 'Sınav Sonuçları & Aç');
});

test('parseList: başlık, tarih, mutlak URL, e-YDS etiketi', () => {
  const html =
    ITEM('/2026-yds2-sinav-sonuclari-aciklandi', '2026-YDS/2: S&#x131;nav Sonu&#xE7;lar&#x131; A&#xE7;&#x131;kland&#x131;', '08.12.2026') +
    ITEM('/e-yds-202612-ingilizce-basvurularin-alinmasi', 'e-YDS 2026/12 (&#x130;ngilizce): Ba&#x15F;vurular', '01.12.2026') +
    '<a class="duyuru-list-item" href="/eksik-tarih" title="x"></a>';
  const r = parseList(html, 'yds');
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], {
    title: '2026-YDS/2: Sınav Sonuçları Açıklandı',
    date: '2026-12-08',
    url: 'https://www.osym.gov.tr/2026-yds2-sinav-sonuclari-aciklandi',
    exam: 'yds',
  });
  assert.equal(r[1].exam, 'eyds');
});

test('merge: tekrarı atar, yeniden eskiye sıralar', () => {
  const a = { title: 'a', date: '2026-01-01', url: 'https://x/a', exam: 'yds' };
  const b = { title: 'b', date: '2026-03-01', url: 'https://x/b', exam: 'yokdil' };
  assert.deepEqual(merge([[a, b], [a]]), [b, a]);
});

test('isBooklet: yalnız kitapçık + cevap anahtarı duyurusu', () => {
  assert.ok(isBooklet('2024-YDS/2 Temel Soru Kitapçıkları ve Cevap Anahtarları Yayımlandı'));
  assert.ok(!isBooklet('2024-YDS/2: Temel Soru Kitapçıklarının Yayımlanması (% 10)'));
  assert.ok(!isBooklet('2026-YDS/2: Sınav Sonuçları Açıklandı'));
});
