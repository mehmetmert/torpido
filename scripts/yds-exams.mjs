// YDS Kampı sınav takvimi (D-038): ÖSYM'nin resmî takvim sayfasından (/Sayfa/SinavTakvimi) YDS, e-YDS (İngilizce),
// YÖKDİL, e-YÖKDİL (İngilizce) ve YDT oturumlarını data/yds-camp/exams.json'a yazar (schema 1; app'in parseExamData biçimi).
// Sayfa her oturum için başvuru / geç başvuru / sınav / sonuç kolonlarını data-* öznitelikli <div>'lerle veriyor.
// Liste boş/az gelirse dosyaya dokunulmaz; eski dosyadaki, sayfadan düşmüş oturumlar korunur (yıl değişimi).
import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { decode } from './yds-news.mjs';

const URL = 'https://www.osym.gov.tr/Sayfa/SinavTakvimi';
const OUT = 'data/yds-camp/exams.json';

const GROUP = { YDS: 'yds', 'e-YDS': 'eyds', YÖKDİL: 'yokdil', 'e-YÖKDİL': 'eyokdil' };
const FIELD_EN = { 'Sosyal Bilimler': 'Social Sciences', 'Sağlık Bilimleri': 'Health Sciences', 'Fen Bilimleri': 'Science' };

const iso = (d) => `${d[3]}-${d[2]}-${d[1]}`;
const dates = (s) => [...s.matchAll(/(\d{2})\.(\d{2})\.(\d{4})/g)].map(iso);

/** Oturum adından kimlik + etiket. İngilizce içermeyen e-sınavlar (Almanca vb.) null. */
export function sessionOf(ad, title) {
  // YDT: ÖSYM takviminde YKS'nin 3. oturumu; yalnız o satır alınır, uygulamada "YDT <yıl>" olarak görünür (YKS gösterilmez).
  if (ad === 'YKS') {
    const y = /\(YDT\)/.test(title) && title.match(/(\d{4})/);
    return y ? { id: `${y[1]}-ydt`, group: 'ydt', label: { tr: `YDT ${y[1]}`, en: `YDT ${y[1]}` } } : null;
  }
  const group = GROUP[ad];
  if (!group) return null;
  if (group.startsWith('e') && !/İngilizce/i.test(title)) return null;
  const m = title.match(/(\d{4})\D+?(\d{1,2})\b/);
  if (!m) return null;
  const [, year, no] = m;
  const id = `${year}-${group}-${Number(no)}`;
  const base = { yds: 'YDS', eyds: 'e-YDS', yokdil: 'YÖKDİL', eyokdil: 'e-YÖKDİL' }[group];
  const name = `${base} ${year}/${Number(no)}`;
  if (group === 'eyokdil') {
    const field = Object.keys(FIELD_EN).find((f) => title.includes(f));
    return { id, group, label: { tr: field ? `${name} ${field}` : name, en: field ? `${name} ${FIELD_EN[field]}` : name } };
  }
  if (group === 'eyds') {
    const lang = title.replace(/^.*?\d{4}\/\d{1,2}\s*/, '').trim() || 'İngilizce';
    return { id, group, label: { tr: `${name} ${lang}`, en: `${name} (English)` } };
  }
  return { id, group, label: { tr: name, en: name } };
}

/** Takvim sayfasından YDS ailesi oturumları (tarihe göre sıralı). */
export function parseCalendar(html) {
  const map = new Map();
  const re = /<div class="takvimSinavKolon ([a-z]+)"([^>]*)>([\s\S]*?)<\/div>/g;
  for (const [, kind, attrs, body] of html.matchAll(re)) {
    const ad = decode(attrs.match(/data-sinavad="([^"]*)"/)?.[1] ?? '');
    const ps = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1].replace(/<br\s*\/?>/gi, ' | ')));
    if (ps.length < 2) continue;
    const info = sessionOf(ad, ps[1]);
    if (!info) continue;
    const ds = dates(ps.slice(2).join(' '));
    const fallback = attrs.match(/data-tarih="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const first = ds[0] ?? fallback;
    if (!first) continue;
    const s = map.get(info.id) ?? { ...info };
    if (kind === 'sinavtarihi') s.date = first;
    else if (kind === 'basvurutarihi') s.apply = { from: first, to: ds[1] ?? first };
    else if (kind === 'gecbasvurutarihi') s.late = { from: first, to: ds[1] ?? first };
    else if (kind === 'sonuctarihi') s.result = first;
    map.set(info.id, s);
  }
  const out = [];
  for (const s of map.values()) {
    if (!s.date) continue;
    if (s.apply && s.apply.to > s.date) delete s.apply;
    if (s.late && s.late.to > s.date) delete s.late;
    if (s.result && s.result < s.date) delete s.result;
    out.push({ id: s.id, group: s.group, label: s.label, date: s.date, ...(s.apply ? { apply: s.apply } : {}), ...(s.late ? { late: s.late } : {}), ...(s.result ? { result: s.result } : {}) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/** Yeni liste esas; sayfadan düşen eski oturumlar korunur. */
export function mergeSessions(prev, next) {
  const ids = new Set(next.map((s) => s.id));
  return [...prev.filter((s) => !ids.has(s.id)), ...next].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

async function main() {
  const res = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; data-bot)' }, signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`${URL} → HTTP ${res.status}`);
  const found = parseCalendar(await res.text());
  console.log(`takvim: ${found.length} oturum`);
  if (found.length < 6) throw new Error('takvimde çok az YDS/YÖKDİL oturumu — sayfa yapısı değişmiş olabilir');
  let prev = null;
  try {
    prev = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {}
  const sessions = mergeSessions(prev?.sessions ?? [], found);
  if (prev && JSON.stringify(prev.sessions) === JSON.stringify(sessions)) {
    console.log('değişiklik yok');
    return;
  }
  await mkdir('data/yds-camp', { recursive: true });
  const asOf = new Date().toISOString().slice(0, 10);
  await writeFile(OUT, JSON.stringify({ schema: 1, asOf, source: URL, sessions }, null, 1) + '\n');
  console.log(`${OUT}: ${sessions.length} oturum`);
}

if (process.argv[1]?.endsWith('yds-exams.mjs')) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
