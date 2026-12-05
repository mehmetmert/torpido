// mevzuat.gov.tr "MevzuatFihristDetayIframe" HTML'ini (Word çıktısı) madde madde yapıya çevirir.
// Bağımlılık yok. Saf fonksiyon: parseLaw(html) → { meta, articles, footnotes, stats }.
// Metin olduğu gibi alınır (FSEK md. 31: resmî metin serbest); biçim/HTML kopyalanmaz.

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü', acirc: 'â', Acirc: 'Â', icirc: 'î', Icirc: 'Î', ucirc: 'û', Ucirc: 'Û', shy: '', bull: '•', middot: '·', deg: '°', sect: '§', times: '×' };

export function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => (n in ENT ? ENT[n] : m));
}

// Kaynaktaki satır kırılımları (Word'ün sardığı satırlar) boşluktur; yalnız <br> gerçek satır sonudur.
const clean = (s) => decode(s.replace(/\s+/g, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t\r\f\v ]+/g, ' ').replace(/ *\n */g, '\n').trim();

/** Paragraf listesi: metin + ortalı mı + tamamı kalın mı. Tablolar satır satır " | " ile. */
function paragraphs(html) {
  const out = [];
  // Tablo hücrelerini paragrafa çevir: her <tr> tek satır.
  html = html.replace(/<tr[\s\S]*?<\/tr>/gi, (tr) => {
    const cells = [...tr.matchAll(/<td[\s\S]*?<\/td>/gi)].map((m) => clean(m[0])).filter(Boolean);
    return cells.length ? `<p class=__row>${cells.join(' | ')}</p>` : '';
  });
  for (const m of html.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)) {
    const attrs = m[1];
    const inner = m[2];
    const text = clean(inner);
    if (!text) continue;
    const centered = /align\s*=\s*["']?center|text-align\s*:\s*center/i.test(attrs);
    const boldText = [...inner.matchAll(/<b\b[^>]*>([\s\S]*?)<\/b>/gi)].map((b) => clean(b[1])).join(' ');
    const norm = (x) => x.replace(/\s+|\[\d+\]/g, '');
    const allBold = !!boldText && norm(boldText) === norm(text);
    out.push({ text, centered, allBold });
  }
  return out;
}

// "Madde 81-", "MADDE 1 –", "Ek Madde 3-", "GEÇİCİ MADDE 2 –", "Madde 5/A-", "Mükerrer Madde 12-"
const ART = /^(?:(Ek|EK|Geçici|GEÇİCİ|Mükerrer|MÜKERRER)\s+)?(?:Madde|MADDE)\s+(\d+(?:\s*\/\s*[A-Za-zÇĞİÖŞÜçğıöşü])?|[A-ZÇĞİÖŞÜ])\s*\.?\s*[-–—]\s*/; // "MADDE 61. -" de olur
const HEAD = /^(BİRİNCİ|İKİNCİ|ÜÇÜNCÜ|DÖRDÜNCÜ|BEŞİNCİ|ALTINCI|YEDİNCİ|SEKİZİNCİ|DOKUZUNCU|ONUNCU|ON\s?[A-ZÇĞİÖŞÜ]+|YİRMİ\s?[A-ZÇĞİÖŞÜ]*|OTUZ\s?[A-ZÇĞİÖŞÜ]*|[A-ZÇĞİÖŞÜ]+)\s+(KİTAP|KISIM|BÖLÜM|AYIRIM|BAP|FASIL|KESİM|ALT\s?BÖLÜM)\b/;

function artKey(kind, no) {
  const n = no.replace(/\s+/g, '').toLowerCase();
  const k = kind ? kind.toLocaleLowerCase('tr').replace('ç', 'c').replace('ğ', 'g').replace('ü', 'u').replace('i̇', 'i') : '';
  if (!k) return n;
  if (k.startsWith('ek')) return `ek-${n}`;
  if (k.startsWith('ge')) return `gecici-${n}`;
  return `mukerrer-${n}`;
}
function artLabel(kind, no) {
  const n = no.replace(/\s+/g, '');
  if (!kind) return `Madde ${n}`;
  const k = kind.toLocaleLowerCase('tr');
  if (k.startsWith('ek')) return `Ek Madde ${n}`;
  if (k.startsWith('ge')) return `Geçici Madde ${n}`;
  return `Mükerrer Madde ${n}`;
}

/** Künye: kanun no, kabul tarihi, RG tarih/sayı (iframe başındaki tablo/metinden). */
function meta(paras) {
  const head = paras.slice(0, 40).map((p) => p.text).join('\n');
  const pick = (re) => head.match(re)?.[1]?.trim() ?? null;
  return {
    number: pick(/Kanun\s+Numaras[ıi]\s*:?\s*\|?\s*(\d+)/i),
    accepted: pick(/Kabul\s+Tarihi\s*:?\s*\|?\s*([\d./]+)/i),
    rgDate: pick(/(?:Resm[iî]|R\.)\s*Gazete[^\n]*?Tarih\s*:?\s*\|?\s*([\d./]+)/i),
    rgNo: pick(/(?:Resm[iî]|R\.)\s*Gazete[^\n]*?Say[ıi]\s*:?\s*\|?\s*(\d+)/i),
  };
}

export function parseLaw(html) {
  const cut = html.search(/<div\s+id\s*=\s*["']?ftn\d/i);
  const body = cut > 0 ? html.slice(0, cut) : html;
  const foot = cut > 0 ? html.slice(cut) : '';

  const footnotes = {};
  for (const m of foot.matchAll(/<div\s+id\s*=\s*["']?ftn(\d+)["']?\s*>([\s\S]*?)<\/div>/gi)) {
    footnotes[m[1]] = clean(m[2]).replace(/^\[\d+\]\s*/, '');
  }

  const paras = paragraphs(body);
  const articles = [];
  let heading = []; // açık başlık yığını (kitap/kısım/bölüm + adı)
  let pendingHead = null; // "İKİNCİ KISIM" görüldü, adı bekleniyor
  let pendingTitle = null; // madde kenar başlığı
  let cur = null;
  const seen = new Map();
  // "… SAYILI KANUNA İŞLENEMEYEN HÜKÜMLER" ve sonrası başka kanunların maddeleridir: madde sayılmaz, ek metin olarak tutulur.
  const appendix = [];
  let inAppendix = false;

  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    if (!inAppendix && /KANUNA\s+İŞLENEMEYEN\s+HÜKÜMLER/i.test(p.text)) inAppendix = true;
    if (inAppendix) {
      appendix.push(p.text);
      continue;
    }
    const m = p.text.match(ART);
    if (m) {
      let key = artKey(m[1], m[2]);
      // Aynı anahtar (ör. değişiklik notlarında tekrar) → benzersizleştir
      const c = seen.get(key) ?? 0;
      seen.set(key, c + 1);
      if (c) key = `${key}~${c + 1}`;
      cur = { key, label: artLabel(m[1], m[2]), title: pendingTitle, path: heading.slice(), text: [p.text.slice(m[0].length).trim()].filter(Boolean) };
      articles.push(cur);
      pendingTitle = null;
      continue;
    }
    const hm = p.text.match(HEAD);
    if (p.centered && hm) {
      pendingHead = p.text.replace(/\s+/g, ' ');
      const level = /KİTAP/.test(hm[2]) ? 0 : /KISIM|BAP/.test(hm[2]) ? 1 : 2;
      heading = heading.filter((h) => h.level < level);
      heading.push({ level, label: pendingHead, name: '' });
      cur = null;
      continue;
    }
    if (p.centered && pendingHead && heading.length && !heading[heading.length - 1].name) {
      heading[heading.length - 1].name = p.text;
      pendingHead = null;
      continue;
    }
    // Madde kenar başlığı: kalın, ortalı değil, kısa, ardından madde gelir
    const next = paras[i + 1];
    if (p.allBold && !p.centered && p.text.length < 160 && next && ART.test(next.text)) {
      pendingTitle = p.text.replace(/\s*\[\d+\]\s*/g, ' ').trim();
      cur = null;
      continue;
    }
    if (cur && !p.centered) cur.text.push(p.text);
  }

  // Dipnot referansları
  for (const a of articles) {
    const refs = new Set();
    for (const t of a.text) for (const r of t.matchAll(/\[(\d+)\]/g)) refs.add(r[1]);
    if (a.title) for (const r of a.title.matchAll(/\[(\d+)\]/g)) refs.add(r[1]);
    a.notes = [...refs].filter((n) => footnotes[n]).map((n) => ({ n: Number(n), text: footnotes[n] }));
    a.path = a.path.map((h) => (h.name ? `${h.label} · ${h.name}` : h.label));
  }

  return { meta: meta(paras), articles, appendix, footnotes, stats: { paragraphs: paras.length, articles: articles.length, footnotes: Object.keys(footnotes).length, appendix: appendix.length } };
}
