// Akaryakıt pompa fiyatları (Torpido "Yakıt fiyatları", D-038).
// Kaynaklar (herkese açık, robots.txt izinli):
//   - Opet: api.opet.com.tr/api/fuelprices — il + ilçe, benzin 95 ve motorin (LPG yok)
//   - Petrol Ofisi: petrolofisi.com.tr/akaryakit-fiyatlari — il merkezi, benzin 95, motorin, LPG (PO/gaz)
// Çıktı: data/fuel/prices.json → Torpido yalnız bu dosyayı indirir (sunucu/token/kullanıcı verisi yok).
// Her değerde önceki fiyat (p) ve değişim zamanı (t) tutulur → app "zam/indirim" gösterir ve bildirir.
// Bir kaynak çökerse o markanın son iyi verisi korunur; ikisi de çökerse dosya yazılmaz (iş başarısız).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = new URL('../data/fuel/prices.json', import.meta.url);
const UA = 'Mozilla/5.0 (compatible; factory-data-bot)';
/** Opet ürün kodları: benzin 95, motorin (EcoForce standart; yoksa UltraForce). */
const OPET = { b: ['A100'], d: ['A128', 'A121'] };
/** PO tablo sütunları: 0 benzin 95, 1 motorin, 2 gazyağı, 3 kalorifer, 4 fuel oil, 5 otogaz (LPG). */
const PO_COLS = { b: 0, d: 1, l: 5 };
/** İstanbul iki bölge: Opet 34 = Anadolu, 934 = Avrupa. PO ilçe kodu 03431 = Avrupa, 03400 = Anadolu. */
const PO_ISTANBUL = { '03431': '934', '03400': '34' };

export const valid = (n) => typeof n === 'number' && Number.isFinite(n) && n > 5 && n < 1000;
const round2 = (n) => Math.round(n * 100) / 100;

/** "AFYONKARAHİSAR" → "Afyonkarahisar"; "İSTANBUL AVRUPA" → "İstanbul (Avrupa)". */
export function titleTr(s) {
  const w = String(s)
    .trim()
    .toLocaleLowerCase('tr')
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((x) => x.charAt(0).toLocaleUpperCase('tr') + x.slice(1));
  if (w[0] === 'İstanbul' && w.length === 2) return `İstanbul (${w[1]})`;
  return w.join(' ');
}

/** En sık görülen değer (eşitlikte küçük olan): il geneli tek fiyat. */
export function mode(values) {
  const c = new Map();
  for (const v of values.filter(valid)) c.set(v, (c.get(v) ?? 0) + 1);
  let best = null;
  for (const [v, n] of c) if (best == null || n > best[1] || (n === best[1] && v < best[0])) best = [v, n];
  return best ? best[0] : null;
}

/** PO sayfası → { il anahtarı: { b, d, l } } (KDV dahil). */
export function parsePo(html) {
  const out = {};
  const rows = html.split('<tr class="price-row').slice(1);
  for (const row of rows) {
    const id = row.match(/data-disctrict-id="(\d{5})"/)?.[1];
    if (!id) continue;
    const key = PO_ISTANBUL[id] ?? String(Number(id.slice(0, 3)));
    const vals = [...row.matchAll(/<span class="with-tax">\s*([\d.,]+)\s*<\/span>/g)].map((m) => Number(m[1].replace(',', '.')));
    const rec = {};
    for (const [k, i] of Object.entries(PO_COLS)) if (valid(vals[i])) rec[k] = round2(vals[i]);
    if (Object.keys(rec).length) out[key] = rec;
  }
  return out;
}

/** Opet ilçe listesi → { il: { b, d } (ilçelerin en sık fiyatı), ilçeler: [[ad, b, d]] }. */
export function parseOpet(list) {
  const pick = (prices, codes) => {
    for (const c of codes) {
      const p = prices.find((x) => x.productCode === c);
      if (p && valid(p.amount)) return round2(p.amount);
    }
    return null;
  };
  const districts = [];
  for (const d of Array.isArray(list) ? list : []) {
    const prices = Array.isArray(d?.prices) ? d.prices : [];
    const b = pick(prices, OPET.b);
    const dz = pick(prices, OPET.d);
    if (b == null && dz == null) continue;
    districts.push([titleTr(d.districtName), b, dz]);
  }
  districts.sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  const prov = {};
  const b = mode(districts.map((x) => x[1]));
  const d = mode(districts.map((x) => x[2]));
  if (b != null) prov.b = b;
  if (d != null) prov.d = d;
  return { prov, districts };
}

/** Yeni değeri öncekiyle birleştirir: değiştiyse p = eski, t = şimdi; değişmediyse eski p/t korunur. */
export function track(prev, v, now) {
  if (!valid(v)) return prev ?? null;
  if (!prev || !valid(prev.v)) return { v };
  if (prev.v === v) return prev;
  return { v, p: prev.v, t: now };
}

/** Bir markanın il kaydını (b/d/l) öncekiyle birleştir. */
export function trackBrand(prevBrand, cur, now) {
  const out = {};
  for (const k of ['b', 'd', 'l']) {
    const r = track(prevBrand?.[k], cur?.[k], now);
    if (r) out[k] = r;
  }
  return out;
}

async function get(url, ms = 20000) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchOpet() {
  const provinces = await (await get('https://api.opet.com.tr/api/fuelprices/provinces')).json();
  const out = {};
  for (const p of provinces) {
    if (!Number.isInteger(p?.code)) continue;
    try {
      const list = await (await get(`https://api.opet.com.tr/api/fuelprices/prices?ProvinceCode=${p.code}&IncludeAllProducts=true`)).json();
      const r = parseOpet(list);
      if (Object.keys(r.prov).length) out[String(p.code)] = { name: titleTr(p.name), ...r };
    } catch (e) {
      console.warn(`opet ${p.code}: ${e.message}`);
    }
    await sleep(250);
  }
  return out;
}

async function fetchPo() {
  // Sayfa Türkçe karakterleri ISO-8859-9 ile verebiliyor; yalnız sayı ve kod okuyoruz.
  const buf = Buffer.from(await (await get('https://www.petrolofisi.com.tr/akaryakit-fiyatlari')).arrayBuffer());
  return parsePo(buf.toString('latin1'));
}

/** Kaynakları önceki dosyayla birleştirip yeni dosyayı üretir (saf; test edilebilir). */
export function build(prevFile, opet, po, now) {
  const prevBy = new Map((prevFile?.provinces ?? []).map((x) => [x.k, x]));
  const keys = new Set([...Object.keys(opet ?? {}), ...Object.keys(po ?? {}), ...prevBy.keys()]);
  const provinces = [];
  for (const k of keys) {
    const prev = prevBy.get(k);
    const o = opet?.[k];
    const name = o?.name ?? prev?.n ?? (k === '934' ? 'İstanbul (Avrupa)' : null);
    if (!name) continue; // adı bilinmeyen (yalnız PO'da olan ve Opet'te hiç görülmemiş) il → atla
    const brands = {};
    const po2 = po ? trackBrand(prev?.b?.po, po[k], now) : prev?.b?.po;
    const op2 = opet ? trackBrand(prev?.b?.op, o?.prov, now) : prev?.b?.op;
    if (po2 && Object.keys(po2).length) brands.po = po2;
    if (op2 && Object.keys(op2).length) brands.op = op2;
    if (!Object.keys(brands).length) continue;
    provinces.push({ k, n: name, b: brands, ...(o?.districts?.length ? { od: o.districts } : prev?.od ? { od: prev.od } : {}) });
  }
  provinces.sort((a, b) => a.n.localeCompare(b.n, 'tr'));
  return {
    v: 1,
    at: now,
    src: { po: po ? now : (prevFile?.src?.po ?? null), op: opet ? now : (prevFile?.src?.op ?? null) },
    provinces,
  };
}

async function main() {
  let prev = null;
  try {
    prev = JSON.parse(readFileSync(OUT, 'utf8'));
  } catch {}
  const [opet, po] = await Promise.all([
    fetchOpet().catch((e) => (console.warn(`opet: ${e.message}`), null)),
    fetchPo().catch((e) => (console.warn(`po: ${e.message}`), null)),
  ]);
  const opetOk = opet && Object.keys(opet).length >= 70 ? opet : null;
  const poOk = po && Object.keys(po).length >= 70 ? po : null;
  if (!opetOk && !poOk) throw new Error(`iki kaynak da yetersiz: opet=${Object.keys(opet ?? {}).length} po=${Object.keys(po ?? {}).length}`);
  const out = build(prev, opetOk, poOk, Date.now());
  // Değişmeyen veride dosyayı yeniden yazma (gereksiz commit olmasın): yalnız "at" farklıysa atla.
  const same = prev && JSON.stringify({ ...prev, at: 0, src: 0 }) === JSON.stringify({ ...out, at: 0, src: 0 });
  if (same) {
    console.log('fiyatlar değişmedi');
    return;
  }
  mkdirSync(new URL('../data/fuel/', import.meta.url), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out) + '\n');
  const ist = out.provinces.find((x) => x.k === '34');
  console.log(`yakıt: ${out.provinces.length} il (opet ${opetOk ? Object.keys(opetOk).length : '—'}, po ${poOk ? Object.keys(poOk).length : '—'}); İstanbul (Anadolu) ${JSON.stringify(ist?.b)}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
