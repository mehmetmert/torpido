// Gram has altın (TL) = ons altın (USD, gold-api.com) / 31.1034768 × USD/TRY döviz satış (TCMB).
// Çıktı: data/rates/gold.json  → app'ler (Hesapkit) indirir. Bağımlılık yok (Node 20+ fetch).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../data/rates/gold.json', import.meta.url);
const TROY_OZ_G = 31.1034768;

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'factory-data-bot' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res;
}

const xau = await (await get('https://api.gold-api.com/price/XAU')).json();
const xml = await (await get('https://www.tcmb.gov.tr/kurlar/today.xml')).text();
const usd = Number(xml.match(/CurrencyCode="USD"[\s\S]*?<ForexSelling>([\d.]+)<\/ForexSelling>/)?.[1]);
const ons = Number(xau?.price);
if (!(ons > 500 && ons < 50000) || !(usd > 1 && usd < 1000)) throw new Error(`şüpheli veri: ons=${ons} usd=${usd}`);

const gram = Math.round((ons / TROY_OZ_G) * usd * 100) / 100;
let prev = null;
try {
  prev = JSON.parse(readFileSync(OUT, 'utf8'));
} catch {}
// Ani sıçrama koruması: önceki değerden %15'ten fazla sapma → yayımlama (kaynak hatası olabilir).
if (prev?.gram && Math.abs(gram / prev.gram - 1) > 0.15) throw new Error(`ani değişim: ${prev.gram} → ${gram}`);

const out = { gram, at: Date.now(), xauUsd: ons, usdTry: usd, source: 'gold-api.com XAU × TCMB USD döviz satış' };
mkdirSync(new URL('../data/rates/', import.meta.url), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`gram altın ${gram} TL (ons ${ons} $, USD ${usd})`);
