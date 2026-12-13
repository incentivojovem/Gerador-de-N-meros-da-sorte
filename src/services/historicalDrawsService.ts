import { LotteryType } from '../data/lotteryStats';

export interface HistoricalDraw {
  concurso: number;
  data: string;
  dezenas: number[];
}

export interface HistoricalDatabase {
  lotofacil: HistoricalDraw[];
  quina: HistoricalDraw[];
  megasena: HistoricalDraw[];
  loaded: boolean;
  liveSynced: boolean;
  lastUpdatedAt: string | null;
}

const LIVE_CACHE_KEY = 'lotoquant_live_draws_v1';

type CompactRow = [number, string, ...number[]];

function decodeCompactRows(rows: CompactRow[]): HistoricalDraw[] {
  const result: HistoricalDraw[] = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 7) continue;
    const concurso = Number(row[0]);
    const data = String(row[1] || '');
    const dezenas = row.slice(2).map((n) => Number(n)).filter((n) => !isNaN(n));
    if (!isNaN(concurso) && concurso > 0 && dezenas.length >= 5) {
      result.push({ concurso, data, dezenas });
    }
  }
  return result;
}

function mergeDraws(base: HistoricalDraw[], extras: HistoricalDraw[]): HistoricalDraw[] {
  const map = new Map<number, HistoricalDraw>();
  for (const d of base) map.set(d.concurso, d);
  for (const d of extras) map.set(d.concurso, d);
  return Array.from(map.values()).sort((a, b) => b.concurso - a.concurso);
}

function loadLiveCache(): Record<LotteryType, HistoricalDraw[]> {
  try {
    const raw = localStorage.getItem(LIVE_CACHE_KEY);
    if (!raw) return { lotofacil: [], quina: [], megasena: [] };
    const parsed = JSON.parse(raw);
    return {
      lotofacil: Array.isArray(parsed.lotofacil) ? parsed.lotofacil : [],
      quina: Array.isArray(parsed.quina) ? parsed.quina : [],
      megasena: Array.isArray(parsed.megasena) ? parsed.megasena : [],
    };
  } catch {
    return { lotofacil: [], quina: [], megasena: [] };
  }
}

function saveLiveCache(cache: Record<LotteryType, HistoricalDraw[]>) {
  try {
    localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota errors
  }
}

async function fetchLatestFromCaixaMirror(mod: LotteryType): Promise<HistoricalDraw | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://loteriascaixa-api.herokuapp.com/api/${mod}/latest`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.concurso || !Array.isArray(data.dezenas)) return null;
    const dezenas = data.dezenas
      .map((x: unknown) => parseInt(String(x), 10))
      .filter((n: number) => !isNaN(n))
      .sort((a: number, b: number) => a - b);
    return {
      concurso: Number(data.concurso),
      data: String(data.data || ''),
      dezenas,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function loadAllHistoricalDraws(): Promise<HistoricalDatabase> {
  const rawBase = import.meta.env.BASE_URL || './';
  const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const [lfRes, qnRes, msRes] = await Promise.all([
    fetch(`${baseUrl}data/lotofacil.json`),
    fetch(`${baseUrl}data/quina.json`),
    fetch(`${baseUrl}data/megasena.json`),
  ]);

  const [lfRaw, qnRaw, msRaw] = await Promise.all([
    lfRes.ok ? (lfRes.json() as Promise<CompactRow[]>) : Promise.resolve([]),
    qnRes.ok ? (qnRes.json() as Promise<CompactRow[]>) : Promise.resolve([]),
    msRes.ok ? (msRes.json() as Promise<CompactRow[]>) : Promise.resolve([]),
  ]);

  const cache = loadLiveCache();

  let db: HistoricalDatabase = {
    lotofacil: mergeDraws(decodeCompactRows(lfRaw), cache.lotofacil),
    quina: mergeDraws(decodeCompactRows(qnRaw), cache.quina),
    megasena: mergeDraws(decodeCompactRows(msRaw), cache.megasena),
    loaded: true,
    liveSynced: false,
    lastUpdatedAt: new Date().toISOString(),
  };

  // Attempt live background check for newer contests on every system access
  const [lfLatest, qnLatest, msLatest] = await Promise.all([
    fetchLatestFromCaixaMirror('lotofacil'),
    fetchLatestFromCaixaMirror('quina'),
    fetchLatestFromCaixaMirror('megasena'),
  ]);

  let anyLive = false;
  const nextCache = { ...cache };

  if (lfLatest) {
    anyLive = true;
    const maxBundled = db.lotofacil[0]?.concurso ?? 0;
    if (lfLatest.concurso > maxBundled) {
      nextCache.lotofacil = mergeDraws(nextCache.lotofacil, [lfLatest]).slice(0, 50);
    }
    db.lotofacil = mergeDraws(db.lotofacil, [lfLatest]);
  }
  if (qnLatest) {
    anyLive = true;
    const maxBundled = db.quina[0]?.concurso ?? 0;
    if (qnLatest.concurso > maxBundled) {
      nextCache.quina = mergeDraws(nextCache.quina, [qnLatest]).slice(0, 50);
    }
    db.quina = mergeDraws(db.quina, [qnLatest]);
  }
  if (msLatest) {
    anyLive = true;
    const maxBundled = db.megasena[0]?.concurso ?? 0;
    if (msLatest.concurso > maxBundled) {
      nextCache.megasena = mergeDraws(nextCache.megasena, [msLatest]).slice(0, 50);
    }
    db.megasena = mergeDraws(db.megasena, [msLatest]);
  }

  if (anyLive) {
    saveLiveCache(nextCache);
    db = {
      ...db,
      liveSynced: true,
      lastUpdatedAt: new Date().toISOString(),
    };
  }

  return db;
}
