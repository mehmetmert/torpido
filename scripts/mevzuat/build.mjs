// Fihrist veri üretici (spec legal-index-tr §5). mevzuat.gov.tr'den kanun metinlerini çeker, madde madde
// normalize eder ve site/data/mevzuat/ altına yazar:
//   manifest.json        → kanun listesi, künye, sürüm hash'i, madde sayısı, boyut, güncelleme tarihi, son değişen maddeler
//   laws/<tur>-<no>.json → { künye, başlıklar, maddeler, ek metin }
//
// Kullanım:
//   node site/scripts/mevzuat/build.mjs                 # tüm liste (1 istek/sn)
//   node site/scripts/mevzuat/build.mjs --only 5237,6098
//   node site/scripts/mevzuat/build.mjs --html 5237=path/to/tck.html   # ağsız (test/yerel)
//   --cache <dir>   ham HTML önbelleği (aynı gün tekrar çekmez)   --out <dir>  çıktı klasörü
//
// Ağ: yalnız mevzuat.gov.tr; User-Agent genel bot adı, kişisel bilgi yok. Hata veren kanun atlanır,
// önceki sürümü korunur (manifest'te eski kayıt kalır) → yarım veri yayımlanmaz.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { AREAS, LAWS } from './laws.mjs';
import { parseLaw } from './parse.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SCHEMA = 1;
const UA = 'Mozilla/5.0 (compatible; FihristDataBot/1.0)';
const BASE = 'https://www.mevzuat.gov.tr';

export const sourceUrl = (tur, no, tertip) => `${BASE}/mevzuat?MevzuatNo=${no}&MevzuatTur=${tur}&MevzuatTertip=${tertip}`;
const iframeUrl = (tur, no, tertip) => `${BASE}/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=${tur}&MevzuatNo=${no}&MevzuatTertip=${tertip}`;

const sha = (s) => createHash('sha256').update(s).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bir maddenin içerik hash'i: etiket + başlık + metin (dipnot hariç — dipnot eklenmesi "madde değişti" sayılmaz). */
export function articleHash(a) {
  return sha(JSON.stringify([a.label, a.title ?? '', a.text])).slice(0, 12);
}

/** parseLaw çıktısı → yayımlanan kompakt kanun dosyası. */
export function toLawFile(law, parsed, { tur = 1, tertip, fetchedAt }) {
  const toc = [];
  const tocIndex = new Map();
  const pathId = (path) => {
    const key = path.join(' › ');
    if (!path.length) return -1;
    if (!tocIndex.has(key)) {
      tocIndex.set(key, toc.length);
      toc.push(path);
    }
    return tocIndex.get(key);
  };
  const articles = parsed.articles.map((a) => {
    const o = { k: a.key, l: a.label, h: articleHash(a), x: a.text };
    if (a.title) o.t = a.title;
    const p = pathId(a.path);
    if (p >= 0) o.p = p;
    if (a.notes.length) o.n = a.notes.map((n) => [n.n, n.text]);
    return o;
  });
  const body = { toc, articles, appendix: parsed.appendix ?? [] };
  return {
    schema: SCHEMA,
    id: `${tur}-${law.no}`,
    no: law.no,
    tur,
    title: law.title,
    abbr: law.abbr,
    area: law.area,
    meta: { ...parsed.meta, tertip },
    source: { url: sourceUrl(tur, law.no, tertip), fetchedAt },
    hash: sha(JSON.stringify(body)).slice(0, 16),
    ...body,
  };
}

/** Önceki ve yeni dosyaya göre değişen madde anahtarları (eklenen + metni değişen + kaldırılan). */
export function changedArticles(prev, next) {
  if (!prev) return [];
  const before = new Map(prev.articles.map((a) => [a.k, a.h]));
  const after = new Map(next.articles.map((a) => [a.k, a.h]));
  const out = [];
  for (const [k, h] of after) if (before.get(k) !== h) out.push(k);
  for (const k of before.keys()) if (!after.has(k)) out.push(k);
  return out;
}

/** Manifest kaydı. Hash değişmediyse önceki updatedAt/changed korunur. */
export function manifestEntry(file, size, prevEntry, prevFile, now) {
  const same = prevEntry && prevEntry.hash === file.hash;
  const changed = same ? (prevEntry.changed ?? []) : changedArticles(prevFile, file);
  return {
    id: file.id,
    no: file.no,
    title: file.title,
    abbr: file.abbr,
    area: file.area,
    meta: file.meta,
    articles: file.articles.length,
    size,
    hash: file.hash,
    updatedAt: same ? prevEntry.updatedAt : now,
    changed: changed.slice(0, 200),
  };
}

async function fetchText(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 45000);
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      last = e;
      await sleep(3000 * (i + 1));
    }
  }
  throw last;
}

function args(argv) {
  const o = { only: null, html: {}, cache: null, out: resolve(HERE, '../../data/mevzuat') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--only') o.only = new Set(argv[++i].split(','));
    else if (a === '--html') {
      const [no, p] = argv[++i].split('=');
      o.html[no] = p;
    } else if (a === '--cache') o.cache = resolve(argv[++i]);
    else if (a === '--out') o.out = resolve(argv[++i]);
  }
  return o;
}

const readJson = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);

export async function build(argv = process.argv.slice(2)) {
  const opt = args(argv);
  const lawsDir = join(opt.out, 'laws');
  mkdirSync(lawsDir, { recursive: true });
  if (opt.cache) mkdirSync(opt.cache, { recursive: true });
  const manifestPath = join(opt.out, 'manifest.json');
  const prevManifest = readJson(manifestPath);
  const prevEntries = new Map((prevManifest?.laws ?? []).map((l) => [l.id, l]));
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const entries = new Map(prevEntries);
  const report = { ok: [], unchanged: [], failed: [] };
  let first = true;

  for (const law of LAWS) {
    if (opt.only && !opt.only.has(law.no)) continue;
    const tur = law.tur ?? 1;
    const id = `${tur}-${law.no}`;
    try {
      let html = null;
      let tertip = law.tertip;
      if (opt.html[law.no]) html = readFileSync(opt.html[law.no], 'utf8');
      else {
        const order = [...new Set([law.tertip, 5, 4, 3, 2, 1])];
        for (const t of order) {
          const cachePath = opt.cache && join(opt.cache, `${id}-${t}-${day}.html`);
          let h = cachePath && existsSync(cachePath) ? readFileSync(cachePath, 'utf8') : null;
          if (!h) {
            if (!first) await sleep(1100); // 1 istek/sn
            first = false;
            h = await fetchText(iframeUrl(tur, law.no, t));
            if (cachePath) writeFileSync(cachePath, h);
          }
          if (parseLaw(h).articles.length > 0) {
            html = h;
            tertip = t;
            break;
          }
        }
      }
      if (!html) throw new Error('metin bulunamadı (tertip 5/4/3/2/1)');
      const parsed = parseLaw(html);
      if (parsed.articles.length < 2) throw new Error(`az madde: ${parsed.articles.length}`);
      const file = toLawFile(law, parsed, { tur, tertip, fetchedAt: now });
      const lawPath = join(lawsDir, `${id}.json`);
      const prevFile = readJson(lawPath);
      const prevEntry = prevEntries.get(id);
      const json = JSON.stringify(file);
      if (prevEntry?.hash !== file.hash) writeFileSync(lawPath, json);
      entries.set(id, manifestEntry(file, Buffer.byteLength(json), prevEntry, prevFile, now));
      (prevEntry?.hash === file.hash ? report.unchanged : report.ok).push(`${law.no} (${file.articles.length} md.)`);
    } catch (e) {
      report.failed.push(`${law.no}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // Liste sırası laws.mjs'deki sıra; listeden çıkarılan kanun manifestten de çıkar.
  const order = LAWS.map((l) => `${l.tur ?? 1}-${l.no}`);
  const laws = order.map((id) => entries.get(id)).filter(Boolean);
  const changedAny = laws.some((l) => prevEntries.get(l.id)?.hash !== l.hash) || laws.length !== prevEntries.size;
  const manifest = {
    schema: SCHEMA,
    generatedAt: changedAny || !prevManifest ? now : prevManifest.generatedAt,
    areas: AREAS,
    laws,
  };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));

  // Değişiklik akışı: önceden yayımlanmış bir kanunun hash'i değiştiyse kayıt (son 60 gün).
  const feedPath = join(opt.out, 'feed.json');
  const feed = readJson(feedPath) ?? { schema: SCHEMA, items: [] };
  const fresh = laws
    .filter((l) => prevEntries.has(l.id) && prevEntries.get(l.id).hash !== l.hash)
    .map((l) => ({ at: now, id: l.id, no: l.no, title: l.title, changed: l.changed }));
  if (fresh.length || !existsSync(feedPath)) {
    feed.items = updateFeed(feed.items, fresh, now);
    writeFileSync(feedPath, JSON.stringify(feed, null, 1));
  }
  return report;
}

/** Yeni kayıtları başa ekler, 60 günden eskileri atar. */
export function updateFeed(items, fresh, now) {
  const cutoff = new Date(new Date(now).getTime() - 60 * 864e5).toISOString();
  return [...fresh, ...items].filter((i) => i.at >= cutoff);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().then((r) => {
    console.log(`yeni/değişen: ${r.ok.length} · aynı: ${r.unchanged.length} · hata: ${r.failed.length}`);
    for (const f of r.failed) console.log('  ✖', f);
    if (r.failed.length && !r.ok.length && !r.unchanged.length) process.exit(1);
  });
}
