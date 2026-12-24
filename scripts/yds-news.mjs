// YDS Kampı "Duyurular" (D-038): ÖSYM'nin YDS (sınav grubu 7) ve YÖKDİL (12) duyuru listelerini
// data/yds-camp/news.json'a yazar. Yalnız başlık + tarih + ÖSYM bağlantısı; metin kopyalanmaz.
// Liste boş gelirse ya da istek düşerse dosyaya dokunulmaz (app eski listeyi gösterir).
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://www.osym.gov.tr';
const GROUPS = [
  { id: 7, exam: 'yds' },
  { id: 12, exam: 'yokdil' },
];
const OUT = 'data/yds-camp/news.json';
const MAX = 60;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'));
  return m ? m[1] : null;
};

/** Sınav grubu sayfasındaki <a class="duyuru-list-item" ...> öğelerini ayıklar. */
export function parseList(html, exam) {
  const out = [];
  for (const m of html.matchAll(/<a\s[^>]*class="[^"]*duyuru-list-item[^"]*"[^>]*>/gi)) {
    const tag = m[0];
    const href = attr(tag, 'href')?.trim();
    const title = decode(attr(tag, 'title') ?? '');
    const d = decode(attr(tag, 'data-search-text') ?? '').match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (!href || !title || !d) continue;
    const url = href.startsWith('http') ? href : BASE + (href.startsWith('/') ? href : '/' + href);
    if (!url.startsWith('https://')) continue;
    const tagged = exam === 'yds' && /e-?yds/i.test(title + href) ? 'eyds' : exam;
    out.push({ title, date: `${d[3]}-${d[2]}-${d[1]}`, url, exam: tagged });
  }
  return out;
}

export function merge(lists, max = MAX) {
  const seen = new Set();
  return lists
    .flat()
    .filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, max);
}

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; data-bot)' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

// ---- Çıkmış sorular arşivi: ÖSYM'nin yayımladığı temel soru kitapçığı + cevap anahtarı duyuruları (yalnız bağlantı).
const BOOK_OUT = 'data/yds-camp/booklets.json';
const FIRST_YEAR = 2013;
export function isBooklet(title) {
  return /soru\s+kitap/i.test(title) && /cevap\s+anahtar/i.test(title);
}
async function booklets() {
  const year = new Date().getUTCFullYear();
  let prev = [];
  try {
    prev = JSON.parse(await readFile(BOOK_OUT, 'utf8')).items ?? [];
  } catch {}
  const have = new Set(prev.map((i) => i.date.slice(0, 4)));
  const out = prev.filter((i) => Number(i.date.slice(0, 4)) < year - 1); // son iki yıl her seferinde yenilenir
  for (const g of GROUPS) {
    for (let y = year; y >= FIRST_YEAR; y--) {
      if (y < year - 1 && have.has(String(y))) continue;
      try {
        const html = await get(`${BASE}/SinavGrubu/Index/${g.id}${y === year ? '' : `?yil=${y}`}`);
        out.push(...parseList(html, g.exam).filter((i) => isBooklet(i.title)));
      } catch (e) {
        console.warn(`arşiv ${g.exam} ${y}: ${e.message}`);
      }
    }
  }
  const items = merge([out], 1000); // tekrar at + yeniden eskiye
  if (!items.length) throw new Error('arşiv boş');
  await mkdir('data/yds-camp', { recursive: true });
  await writeFile(BOOK_OUT, JSON.stringify({ asOf: new Date().toISOString(), source: BASE, items }, null, 1) + '\n');
  console.log(`${BOOK_OUT}: ${items.length} kitapçık`);
}

async function main() {
  const lists = [];
  for (const g of GROUPS) {
    const items = parseList(await get(`${BASE}/SinavGrubu/Index/${g.id}`), g.exam);
    console.log(`grup ${g.id} (${g.exam}): ${items.length} duyuru`);
    if (!items.length) throw new Error(`grup ${g.id}: liste boş — sayfa yapısı değişmiş olabilir`);
    lists.push(items);
  }
  const items = merge(lists);
  let prev = null;
  try {
    prev = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {}
  if (prev && JSON.stringify(prev.items) === JSON.stringify(items)) {
    console.log('değişiklik yok');
    return;
  }
  await mkdir('data/yds-camp', { recursive: true });
  await writeFile(OUT, JSON.stringify({ asOf: new Date().toISOString(), source: BASE, items }, null, 1) + '\n');
  console.log(`${OUT}: ${items.length} duyuru`);
}

if (process.argv[1]?.endsWith("yds-news.mjs")) {
  (process.argv.includes('--booklets') ? booklets() : main()).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
