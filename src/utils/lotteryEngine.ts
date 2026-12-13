import {
  LOTOFACIL_META,
  LOTOFACIL_MENOS_SORTEADAS,
  LOTOFACIL_MULTIPLOS,
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_META,
  MEGASENA_MENOS_SORTEADAS,
  MEGASENA_MULTIPLOS,
  MEGASENA_TOP10,
  QUINA_META,
  QUINA_MENOS_SORTEADAS,
  QUINA_MULTIPLOS,
  QUINA_TOP10,
} from '../data/lotteryStats';

export interface LotofacilFilterConfig {
  imparesMin: number;
  imparesMax: number;
  molduraMin: number;
  molduraMax: number;
  somaMin: number;
  somaMax: number;
  repetidasMin: number;
  repetidasMax: number;
  primosMin: number;
  primosMax: number;
  fibonacciMin: number;
  fibonacciMax: number;
  concursoAnterior: number[];
  dezenasFixas: number[];
  dezenasExcluidas: number[];
  modoPeso: 'equilibrado' | 'frequentes' | 'planilha' | 'adaptativo';
}

export interface QuinaFilterConfig {
  imparesMin: number;
  imparesMax: number;
  somaMin: number;
  somaMax: number;
  repetidasMax: number;
  minAcima31: number; // Fuga de datas (01-31)
  minQuadrantes: number; // 1..4 quadrantes do volante 8x10
  evitarLinhasESequencias: boolean;
  priorizarDuplaRecordista: boolean;
  concursoAnterior: number[];
  dezenasFixas: number[];
  dezenasExcluidas: number[];
  modoPeso: 'equilibrado' | 'frequentes' | 'planilha' | 'adaptativo';
}

export interface MegaSenaFilterConfig {
  imparesMin: number;
  imparesMax: number;
  somaMin: number;
  somaMax: number;
  repetidasMax: number;
  minAcima31: number; // Fuga de datas (01-31)
  minQuadrantes: number; // 1..4 quadrantes do volante 6x10
  evitarLinhasESequencias: boolean;
  concursoAnterior: number[];
  dezenasFixas: number[];
  dezenasExcluidas: number[];
  modoPeso: 'equilibrado' | 'frequentes' | 'planilha' | 'adaptativo';
}

export interface CriterionCheck {
  id: string;
  label: string;
  valor: string;
  faixaIdeal: string;
  aprovado: boolean;
}

export interface TicketAnalysis {
  dezenas: number[];
  soma: number;
  pares: number;
  impares: number;
  repetidas: number;
  moldura?: number;
  centro?: number;
  primos?: number;
  fibonacci?: number;
  acimaDe31?: number;
  quadrantesUsados?: number[];
  temSequenciaOuLinha?: boolean;
  contemDuplaRecordista?: boolean;
  contemTrincaRecordista?: boolean;
  criterios: CriterionCheck[];
  criteriosAprovados: number;
  totalCriterios: number;
}

export interface GeneratedGame {
  id: string;
  loteria: LotteryType;
  dezenas: number[];
  estrategia: string;
  criadoEm: string;
  analise: TicketAnalysis;
}

export interface ParsedDraw {
  concurso?: number;
  data?: string;
  dezenas: number[];
}

export interface CustomSpreadsheetStats {
  loteria: LotteryType;
  totalConcursos: number;
  ultimoConcurso: ParsedDraw | null;
  frequencias: Record<number, number>; // count per number
  atrasos: Record<number, number>; // draws since last seen
  somaMedia: number;
  mediaImpares: number;
  draws: ParsedDraw[];
}

export const DEFAULT_LOTOFACIL_FILTERS: LotofacilFilterConfig = {
  imparesMin: 7,
  imparesMax: 9,
  molduraMin: 9,
  molduraMax: 11,
  somaMin: 171,
  somaMax: 220,
  repetidasMin: 8,
  repetidasMax: 10,
  primosMin: 4,
  primosMax: 6,
  fibonacciMin: 3,
  fibonacciMax: 5,
  concursoAnterior: [...LOTOFACIL_META.concursoExemploAnterior],
  dezenasFixas: [],
  dezenasExcluidas: [],
  modoPeso: 'equilibrado',
};

export const DEFAULT_QUINA_FILTERS: QuinaFilterConfig = {
  imparesMin: 2,
  imparesMax: 3,
  somaMin: 140,
  somaMax: 265,
  repetidasMax: 1,
  minAcima31: 2,
  minQuadrantes: 3,
  evitarLinhasESequencias: true,
  priorizarDuplaRecordista: false,
  concursoAnterior: [...QUINA_META.concursoExemploAnterior],
  dezenasFixas: [],
  dezenasExcluidas: [],
  modoPeso: 'equilibrado',
};

export const DEFAULT_MEGASENA_FILTERS: MegaSenaFilterConfig = {
  imparesMin: 2,
  imparesMax: 4,
  somaMin: 130,
  somaMax: 236,
  repetidasMax: 1,
  minAcima31: 2,
  minQuadrantes: 3,
  evitarLinhasESequencias: true,
  concursoAnterior: [...MEGASENA_META.concursoExemploAnterior],
  dezenasFixas: [],
  dezenasExcluidas: [],
  modoPeso: 'equilibrado',
};

const MOLDURA_SET = new Set(LOTOFACIL_META.moldura);
const PRIMOS_SET = new Set(LOTOFACIL_META.primos);
const FIBO_SET = new Set(LOTOFACIL_META.fibonacci);

export function getQuinaQuadrant(n: number): number {
  const idx = n - 1;
  const row = Math.floor(idx / 10); // 0..7
  const col = idx % 10; // 0..9
  if (row < 4 && col < 5) return 1;
  if (row < 4 && col >= 5) return 2;
  if (row >= 4 && col < 5) return 3;
  return 4;
}

export function getMegaSenaQuadrant(n: number): number {
  const idx = n - 1;
  const row = Math.floor(idx / 10); // 0..5
  const col = idx % 10; // 0..9
  if (row < 3 && col < 5) return 1;
  if (row < 3 && col >= 5) return 2;
  if (row >= 3 && col < 5) return 3;
  return 4;
}

export function hasQuinaLineOrSequence(dezenas: number[]): boolean {
  const sorted = [...dezenas].sort((a, b) => a - b);
  // Check 3+ consecutive numbers (e.g. 12, 13, 14)
  let consec = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) {
      consec++;
      if (consec >= 3) return true;
    } else {
      consec = 1;
    }
  }
  // Check 3+ numbers on same row or same column on 8x10 grid
  const rowCounts: Record<number, number> = {};
  const colCounts: Record<number, number> = {};
  for (const n of sorted) {
    const r = Math.floor((n - 1) / 10);
    const c = (n - 1) % 10;
    rowCounts[r] = (rowCounts[r] || 0) + 1;
    colCounts[c] = (colCounts[c] || 0) + 1;
    if (rowCounts[r] >= 3 || colCounts[c] >= 3) return true;
  }
  // Check 3+ collinear diagonal points on 8x10 grid
  const pts = sorted.map((n) => ({ r: Math.floor((n - 1) / 10), c: (n - 1) % 10 }));
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      for (let k = j + 1; k < pts.length; k++) {
        const dr1 = pts[j].r - pts[i].r;
        const dc1 = pts[j].c - pts[i].c;
        const dr2 = pts[k].r - pts[j].r;
        const dc2 = pts[k].c - pts[j].c;
        if (Math.abs(dr1) === Math.abs(dc1) && dr1 === dr2 && dc1 === dc2 && Math.abs(dr1) === 1) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getLotteryExtraBounds(loteria: LotteryType): {
  minDezenas: number;
  maxDezenas: number;
  universo: number;
} {
  if (loteria === 'lotofacil') return { minDezenas: 15, maxDezenas: 20, universo: 25 };
  if (loteria === 'quina') return { minDezenas: 5, maxDezenas: 15, universo: 80 };
  return { minDezenas: 6, maxDezenas: 20, universo: 60 };
}

export function getTicketCombinationsCount(loteria: LotteryType, dezenasCount: number): number {
  const { minDezenas } = getLotteryExtraBounds(loteria);
  const count = Math.max(minDezenas, dezenasCount);
  const table =
    loteria === 'lotofacil'
      ? LOTOFACIL_MULTIPLOS
      : loteria === 'quina'
      ? QUINA_MULTIPLOS
      : MEGASENA_MULTIPLOS;
  const found = table.find((m) => m.dezenas === count);
  if (found) return found.apostasEquivalentes;
  return nCr(count, minDezenas);
}

export function getTicketCostBRL(loteria: LotteryType, dezenasCount: number): number {
  const unit =
    loteria === 'lotofacil'
      ? LOTOFACIL_META.valorApostaSimples
      : loteria === 'quina'
      ? QUINA_META.valorApostaSimples
      : MEGASENA_META.valorApostaSimples;
  return getTicketCombinationsCount(loteria, dezenasCount) * unit;
}

export function analyzeLotofacilTicket(
  dezenas: number[],
  filters: LotofacilFilterConfig = DEFAULT_LOTOFACIL_FILTERS
): TicketAnalysis {
  const sorted = [...dezenas].sort((a, b) => a - b);
  const len = Math.max(1, sorted.length);
  const scale = len / 15;
  const isExtra = len > 15;

  const prevSet = new Set(filters.concursoAnterior);
  const soma = sorted.reduce((acc, n) => acc + n, 0);
  const impares = sorted.filter((n) => n % 2 !== 0).length;
  const pares = sorted.length - impares;
  const moldura = sorted.filter((n) => MOLDURA_SET.has(n)).length;
  const centro = sorted.length - moldura;
  const primos = sorted.filter((n) => PRIMOS_SET.has(n)).length;
  const fibonacci = sorted.filter((n) => FIBO_SET.has(n)).length;
  const repetidas = sorted.filter((n) => prevSet.has(n)).length;

  const imparesMin = isExtra ? Math.max(1, Math.round(filters.imparesMin * scale)) : filters.imparesMin;
  const imparesMax = isExtra ? Math.min(13, Math.round(filters.imparesMax * scale)) : filters.imparesMax;
  const repMin = isExtra ? Math.min(15, Math.round(filters.repetidasMin * scale)) : filters.repetidasMin;
  const repMax = isExtra ? Math.min(15, Math.round(filters.repetidasMax * scale)) : filters.repetidasMax;
  const moldMin = isExtra ? Math.max(1, Math.round(filters.molduraMin * scale)) : filters.molduraMin;
  const moldMax = isExtra ? Math.min(16, Math.round(filters.molduraMax * scale)) : filters.molduraMax;
  const somaMin = isExtra ? Math.round(filters.somaMin * scale) : filters.somaMin;
  const somaMax = isExtra ? Math.round(filters.somaMax * scale) : filters.somaMax;
  const primosMin = isExtra ? Math.min(9, Math.round(filters.primosMin * scale)) : filters.primosMin;
  const primosMax = isExtra ? Math.min(9, Math.round(filters.primosMax * scale)) : filters.primosMax;
  const fibMin = isExtra ? Math.min(7, Math.round(filters.fibonacciMin * scale)) : filters.fibonacciMin;
  const fibMax = isExtra ? Math.min(7, Math.round(filters.fibonacciMax * scale)) : filters.fibonacciMax;

  const criterios: CriterionCheck[] = [
    {
      id: 'impares',
      label: 'Ímpares / Pares',
      valor: `${impares}I / ${pares}P`,
      faixaIdeal: `${imparesMin}–${imparesMax} ímpares`,
      aprovado: impares >= imparesMin && impares <= imparesMax,
    },
    {
      id: 'repetidas',
      label: 'Repetidas do anterior',
      valor: `${repetidas} dez.`,
      faixaIdeal: `${repMin}–${repMax}`,
      aprovado:
        filters.concursoAnterior.length === 0 ||
        (repetidas >= repMin && repetidas <= repMax),
    },
    {
      id: 'moldura',
      label: 'Moldura / Centro',
      valor: `${moldura}M / ${centro}C`,
      faixaIdeal: `${moldMin}–${moldMax} moldura`,
      aprovado: moldura >= moldMin && moldura <= moldMax,
    },
    {
      id: 'soma',
      label: 'Soma das dezenas',
      valor: `${soma}`,
      faixaIdeal: `${somaMin}–${somaMax}`,
      aprovado: soma >= somaMin && soma <= somaMax,
    },
    {
      id: 'primos',
      label: 'Números Primos',
      valor: `${primos}`,
      faixaIdeal: `${primosMin}–${primosMax}`,
      aprovado: primos >= primosMin && primos <= primosMax,
    },
    {
      id: 'fibonacci',
      label: 'Sequência Fibonacci',
      valor: `${fibonacci}`,
      faixaIdeal: `${fibMin}–${fibMax}`,
      aprovado: fibonacci >= fibMin && fibonacci <= fibMax,
    },
  ];

  return {
    dezenas: sorted,
    soma,
    pares,
    impares,
    repetidas,
    moldura,
    centro,
    primos,
    fibonacci,
    criterios,
    criteriosAprovados: criterios.filter((c) => c.aprovado).length,
    totalCriterios: criterios.length,
  };
}

export function analyzeQuinaTicket(
  dezenas: number[],
  filters: QuinaFilterConfig = DEFAULT_QUINA_FILTERS
): TicketAnalysis {
  const sorted = [...dezenas].sort((a, b) => a - b);
  const len = Math.max(1, sorted.length);
  const scale = len / 5;
  const isExtra = len > 5;

  const prevSet = new Set(filters.concursoAnterior);
  const soma = sorted.reduce((acc, n) => acc + n, 0);
  const impares = sorted.filter((n) => n % 2 !== 0).length;
  const pares = sorted.length - impares;
  const repetidas = sorted.filter((n) => prevSet.has(n)).length;
  const acimaDe31 = sorted.filter((n) => n > 31).length;
  const quadrantesUsados = Array.from(new Set(sorted.map(getQuinaQuadrant))).sort((a, b) => a - b);
  const temSequenciaOuLinha = hasQuinaLineOrSequence(sorted);
  const contemDuplaRecordista = sorted.includes(9) && sorted.includes(24);
  const contemTrincaRecordista = contemDuplaRecordista && sorted.includes(63);

  const imparesMin = isExtra ? Math.max(1, Math.round(filters.imparesMin * scale)) : filters.imparesMin;
  const imparesMax = isExtra ? Math.min(len, Math.round(filters.imparesMax * scale)) : filters.imparesMax;
  const somaMin = isExtra ? Math.round(filters.somaMin * scale) : filters.somaMin;
  const somaMax = isExtra ? Math.round(filters.somaMax * scale) : filters.somaMax;
  const repMax = isExtra ? Math.min(5, Math.max(filters.repetidasMax, Math.round(scale))) : filters.repetidasMax;
  const minAcima31 = isExtra ? Math.min(len, Math.round(filters.minAcima31 * scale)) : filters.minAcima31;
  const minQuad = isExtra ? Math.min(4, Math.max(filters.minQuadrantes, 3)) : filters.minQuadrantes;

  const criterios: CriterionCheck[] = [
    {
      id: 'impares',
      label: 'Ímpares / Pares',
      valor: `${impares}I / ${pares}P`,
      faixaIdeal: `${imparesMin}–${imparesMax} ímpares`,
      aprovado: impares >= imparesMin && impares <= imparesMax,
    },
    {
      id: 'soma',
      label: 'Soma das dezenas',
      valor: `${soma}`,
      faixaIdeal: `${somaMin}–${somaMax}`,
      aprovado: soma >= somaMin && soma <= somaMax,
    },
    {
      id: 'repetidas',
      label: 'Repetidas do anterior',
      valor: `${repetidas}`,
      faixaIdeal: `máx. ${repMax}`,
      aprovado: filters.concursoAnterior.length === 0 || repetidas <= repMax,
    },
    {
      id: 'datas',
      label: 'Fuga de datas (> 31)',
      valor: `${acimaDe31} dez.`,
      faixaIdeal: `≥ ${minAcima31} acima de 31`,
      aprovado: acimaDe31 >= minAcima31,
    },
    {
      id: 'quadrantes',
      label: 'Quadrantes no volante',
      valor: `${quadrantesUsados.length} de 4`,
      faixaIdeal: `≥ ${minQuad} quadrantes`,
      aprovado: quadrantesUsados.length >= minQuad,
    },
    {
      id: 'geometria',
      label: 'Sem sequência/linha',
      valor: temSequenciaOuLinha ? 'Alinhado' : 'Disperso',
      faixaIdeal: len >= 10 ? 'Informativo (volante cheio)' : 'Disperso no volante',
      aprovado: len >= 10 || !filters.evitarLinhasESequencias || !temSequenciaOuLinha,
    },
  ];

  return {
    dezenas: sorted,
    soma,
    pares,
    impares,
    repetidas,
    acimaDe31,
    quadrantesUsados,
    temSequenciaOuLinha,
    contemDuplaRecordista,
    contemTrincaRecordista,
    criterios,
    criteriosAprovados: criterios.filter((c) => c.aprovado).length,
    totalCriterios: criterios.length,
  };
}

export function analyzeMegaSenaTicket(
  dezenas: number[],
  filters: MegaSenaFilterConfig = DEFAULT_MEGASENA_FILTERS
): TicketAnalysis {
  const sorted = [...dezenas].sort((a, b) => a - b);
  const len = Math.max(1, sorted.length);
  const scale = len / 6;
  const isExtra = len > 6;

  const prevSet = new Set(filters.concursoAnterior);
  const soma = sorted.reduce((acc, n) => acc + n, 0);
  const impares = sorted.filter((n) => n % 2 !== 0).length;
  const pares = sorted.length - impares;
  const repetidas = sorted.filter((n) => prevSet.has(n)).length;
  const acimaDe31 = sorted.filter((n) => n > 31).length;
  const quadrantesUsados = Array.from(new Set(sorted.map(getMegaSenaQuadrant))).sort((a, b) => a - b);
  const temSequenciaOuLinha = hasQuinaLineOrSequence(sorted);

  const imparesMin = isExtra ? Math.max(1, Math.round(filters.imparesMin * scale)) : filters.imparesMin;
  const imparesMax = isExtra ? Math.min(len, Math.round(filters.imparesMax * scale)) : filters.imparesMax;
  const somaMin = isExtra ? Math.round(filters.somaMin * scale) : filters.somaMin;
  const somaMax = isExtra ? Math.round(filters.somaMax * scale) : filters.somaMax;
  const repMax = isExtra ? Math.min(6, Math.max(filters.repetidasMax, Math.round(scale))) : filters.repetidasMax;
  const minAcima31 = isExtra ? Math.min(len, Math.round(filters.minAcima31 * scale)) : filters.minAcima31;
  const minQuad = isExtra ? Math.min(4, Math.max(filters.minQuadrantes, 3)) : filters.minQuadrantes;

  const criterios: CriterionCheck[] = [
    {
      id: 'impares',
      label: 'Ímpares / Pares',
      valor: `${impares}I / ${pares}P`,
      faixaIdeal: `${imparesMin}–${imparesMax} ímpares`,
      aprovado: impares >= imparesMin && impares <= imparesMax,
    },
    {
      id: 'soma',
      label: 'Soma das dezenas',
      valor: `${soma}`,
      faixaIdeal: `${somaMin}–${somaMax}`,
      aprovado: soma >= somaMin && soma <= somaMax,
    },
    {
      id: 'repetidas',
      label: 'Repetidas do anterior',
      valor: `${repetidas}`,
      faixaIdeal: `máx. ${repMax}`,
      aprovado: filters.concursoAnterior.length === 0 || repetidas <= repMax,
    },
    {
      id: 'datas',
      label: 'Fuga de datas (> 31)',
      valor: `${acimaDe31} dez.`,
      faixaIdeal: `≥ ${minAcima31} acima de 31`,
      aprovado: acimaDe31 >= minAcima31,
    },
    {
      id: 'quadrantes',
      label: 'Quadrantes no volante',
      valor: `${quadrantesUsados.length} de 4`,
      faixaIdeal: `≥ ${minQuad} quadrantes`,
      aprovado: quadrantesUsados.length >= minQuad,
    },
    {
      id: 'geometria',
      label: 'Sem sequência/linha',
      valor: temSequenciaOuLinha ? 'Alinhado' : 'Disperso',
      faixaIdeal: len >= 11 ? 'Informativo (volante cheio)' : 'Disperso no volante',
      aprovado: len >= 11 || !filters.evitarLinhasESequencias || !temSequenciaOuLinha,
    },
  ];

  return {
    dezenas: sorted,
    soma,
    pares,
    impares,
    repetidas,
    acimaDe31,
    quadrantesUsados,
    temSequenciaOuLinha,
    criterios,
    criteriosAprovados: criterios.filter((c) => c.aprovado).length,
    totalCriterios: criterios.length,
  };
}

function weightedSampleWithoutReplacement(
  candidates: number[],
  weights: Record<number, number>,
  count: number
): number[] {
  const pool = candidates.map((n) => ({ n, w: Math.max(0.1, weights[n] ?? 1) }));
  const chosen: number[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const totalW = pool.reduce((acc, item) => acc + item.w, 0);
    let r = Math.random() * totalW;
    let pickedIdx = pool.length - 1;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].w;
      if (r <= 0) {
        pickedIdx = j;
        break;
      }
    }
    chosen.push(pool[pickedIdx].n);
    pool.splice(pickedIdx, 1);
  }
  return chosen.sort((a, b) => a - b);
}

function buildWeights(
  loteria: LotteryType,
  modoPeso: 'equilibrado' | 'frequentes' | 'planilha' | 'adaptativo',
  planilhaStats?: CustomSpreadsheetStats | null,
  adaptiveWeights?: Record<number, number> | null
): Record<number, number> {
  const maxNum = loteria === 'lotofacil' ? 25 : loteria === 'quina' ? 80 : 60;
  const weights: Record<number, number> = {};
  for (let n = 1; n <= maxNum; n++) weights[n] = 1;

  if (modoPeso === 'adaptativo' && adaptiveWeights) {
    for (let n = 1; n <= maxNum; n++) {
      weights[n] = adaptiveWeights[n] ?? 1.0;
    }
    return weights;
  }

  if (modoPeso === 'planilha' && planilhaStats && planilhaStats.loteria === loteria) {
    const vals = Object.values(planilhaStats.frequencias);
    const maxF = Math.max(1, ...vals);
    for (let n = 1; n <= maxNum; n++) {
      const f = planilhaStats.frequencias[n] ?? 0;
      weights[n] = 0.6 + (f / maxF) * 1.4;
    }
    return weights;
  }

  if (modoPeso === 'frequentes') {
    if (loteria === 'lotofacil') {
      const topSet = new Set(LOTOFACIL_TOP10.map((x) => x.dezena));
      const lowSet = new Set(LOTOFACIL_MENOS_SORTEADAS.map((x) => x.dezena));
      for (let n = 1; n <= 25; n++) {
        if (topSet.has(n)) weights[n] = 1.65;
        else if (lowSet.has(n)) weights[n] = 0.65;
        else weights[n] = 1.0;
      }
    } else if (loteria === 'quina') {
      const topSet = new Set(QUINA_TOP10.map((x) => x.dezena));
      const lowSet = new Set(QUINA_MENOS_SORTEADAS.map((x) => x.dezena));
      for (let n = 1; n <= 80; n++) {
        if (topSet.has(n)) weights[n] = 2.0;
        else if (lowSet.has(n)) weights[n] = 0.55;
        else weights[n] = 1.0;
      }
    } else {
      const topSet = new Set(MEGASENA_TOP10.map((x) => x.dezena));
      const lowSet = new Set(MEGASENA_MENOS_SORTEADAS.map((x) => x.dezena));
      for (let n = 1; n <= 60; n++) {
        if (topSet.has(n)) weights[n] = 1.9;
        else if (lowSet.has(n)) weights[n] = 0.6;
        else weights[n] = 1.0;
      }
    }
  }

  return weights;
}

export interface GenerationResult {
  jogos: GeneratedGame[];
  tentativas: number;
  aviso?: string;
}

export function gerarJogosLotofacil(
  quantidade: number,
  filters: LotofacilFilterConfig,
  planilhaStats?: CustomSpreadsheetStats | null,
  adaptiveWeights?: Record<number, number> | null,
  dezenasPorJogo: number = 15
): GenerationResult {
  const targetSize = Math.max(15, Math.min(20, Math.trunc(dezenasPorJogo)));
  const extraTag = targetSize > 15 ? ` · ${targetSize} dez.` : '';
  const excluded = new Set(filters.dezenasExcluidas);
  const fixed = filters.dezenasFixas
    .filter((n) => !excluded.has(n) && n >= 1 && n <= 25)
    .slice(0, targetSize - 1);
  const fixedSet = new Set(fixed);
  const candidates = Array.from({ length: 25 }, (_, i) => i + 1).filter(
    (n) => !excluded.has(n) && !fixedSet.has(n)
  );

  if (candidates.length + fixed.length < targetSize) {
    return {
      jogos: [],
      tentativas: 0,
      aviso: `Você excluiu dezenas demais para jogos de ${targetSize} dezenas. Mantenha pelo menos ${targetSize} dezenas disponíveis.`,
    };
  }

  const weights = buildWeights('lotofacil', filters.modoPeso, planilhaStats, adaptiveWeights);
  const needed = targetSize - fixed.length;
  const jogos: GeneratedGame[] = [];
  const seenKeys = new Set<string>();
  const maxAttempts = Math.max(4000, quantidade * 1500);
  let attempts = 0;

  while (jogos.length < quantidade && attempts < maxAttempts) {
    attempts++;
    const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
    const full = [...fixed, ...sample].sort((a, b) => a - b);
    const key = full.join('-');
    if (seenKeys.has(key)) continue;

    const analise = analyzeLotofacilTicket(full, filters);
    if (analise.criteriosAprovados === analise.totalCriterios) {
      seenKeys.add(key);
      jogos.push({
        id: `lf-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'lotofacil',
        dezenas: full,
        estrategia:
          fixed.length > 0
            ? `Checklist de Ouro + ${fixed.length} Fixas${extraTag}`
            : `Checklist de Ouro (6 filtros)${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise,
      });
    }
  }

  if (jogos.length < quantidade) {
    const bestPool: { full: number[]; analise: TicketAnalysis }[] = [];
    for (let i = 0; i < 800 && jogos.length < quantidade; i++) {
      const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
      const full = [...fixed, ...sample].sort((a, b) => a - b);
      const key = full.join('-');
      if (seenKeys.has(key)) continue;
      const analise = analyzeLotofacilTicket(full, filters);
      bestPool.push({ full, analise });
    }
    bestPool.sort((a, b) => b.analise.criteriosAprovados - a.analise.criteriosAprovados);
    for (const item of bestPool) {
      if (jogos.length >= quantidade) break;
      const key = item.full.join('-');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      jogos.push({
        id: `lf-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'lotofacil',
        dezenas: item.full,
        estrategia: `Aproximação Máxima dos Filtros${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise: item.analise,
      });
    }
    return {
      jogos,
      tentativas: attempts,
      aviso: 'Algumas restrições (como dezenas fixas/excluídas) limitaram os critérios exatos; entregamos as combinações mais próximas do padrão ideal.',
    };
  }

  return { jogos, tentativas: attempts };
}

export function gerarJogosQuina(
  quantidade: number,
  filters: QuinaFilterConfig,
  planilhaStats?: CustomSpreadsheetStats | null,
  adaptiveWeights?: Record<number, number> | null,
  dezenasPorJogo: number = 5
): GenerationResult {
  const targetSize = Math.max(5, Math.min(15, Math.trunc(dezenasPorJogo)));
  const extraTag = targetSize > 5 ? ` · ${targetSize} dez.` : '';
  const excluded = new Set(filters.dezenasExcluidas);
  const baseFixed = filters.dezenasFixas
    .filter((n) => !excluded.has(n) && n >= 1 && n <= 80)
    .slice(0, targetSize - 1);

  const weights = buildWeights('quina', filters.modoPeso, planilhaStats, adaptiveWeights);
  const jogos: GeneratedGame[] = [];
  const seenKeys = new Set<string>();
  const maxAttempts = Math.max(5000, quantidade * 1500);
  let attempts = 0;

  const availCount = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => !excluded.has(n)).length;
  if (availCount < targetSize) {
    return {
      jogos: [],
      tentativas: 0,
      aviso: `Você excluiu dezenas demais para jogos de ${targetSize} dezenas. Mantenha pelo menos ${targetSize} dezenas disponíveis.`,
    };
  }

  while (jogos.length < quantidade && attempts < maxAttempts) {
    attempts++;
    const currentFixed = [...baseFixed];
    if (
      filters.priorizarDuplaRecordista &&
      currentFixed.length <= targetSize - 2 &&
      !excluded.has(9) &&
      !excluded.has(24) &&
      jogos.length % 2 === 0
    ) {
      if (!currentFixed.includes(9)) currentFixed.push(9);
      if (!currentFixed.includes(24) && currentFixed.length < targetSize) currentFixed.push(24);
    }

    const fixedSet = new Set(currentFixed);
    const candidates = Array.from({ length: 80 }, (_, i) => i + 1).filter(
      (n) => !excluded.has(n) && !fixedSet.has(n)
    );
    const needed = targetSize - currentFixed.length;
    const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
    const full = [...currentFixed, ...sample].sort((a, b) => a - b);
    const key = full.join('-');
    if (seenKeys.has(key)) continue;

    const analise = analyzeQuinaTicket(full, filters);
    if (analise.criteriosAprovados === analise.totalCriterios) {
      seenKeys.add(key);
      jogos.push({
        id: `qn-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'quina',
        dezenas: full,
        estrategia:
          baseFixed.length > 0
            ? `Padrão Quina + ${baseFixed.length} Fixas${extraTag}`
            : filters.priorizarDuplaRecordista && analise.contemDuplaRecordista
            ? `Padrão Quina + Dupla 09-24${extraTag}`
            : `Padrão Quina (6 filtros)${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise,
      });
    }
  }

  if (jogos.length < quantidade) {
    const fixedSet = new Set(baseFixed);
    const candidates = Array.from({ length: 80 }, (_, i) => i + 1).filter(
      (n) => !excluded.has(n) && !fixedSet.has(n)
    );
    const needed = targetSize - baseFixed.length;
    const bestPool: { full: number[]; analise: TicketAnalysis }[] = [];
    for (let i = 0; i < 800; i++) {
      const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
      const full = [...baseFixed, ...sample].sort((a, b) => a - b);
      const analise = analyzeQuinaTicket(full, filters);
      bestPool.push({ full, analise });
    }
    bestPool.sort((a, b) => b.analise.criteriosAprovados - a.analise.criteriosAprovados);
    for (const item of bestPool) {
      if (jogos.length >= quantidade) break;
      const key = item.full.join('-');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      jogos.push({
        id: `qn-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'quina',
        dezenas: item.full,
        estrategia: `Aproximação Máxima dos Filtros${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise: item.analise,
      });
    }
    return {
      jogos,
      tentativas: attempts,
      aviso: 'Algumas restrições combinadas exigiram flexibilização; exibindo os jogos com maior aderência aos filtros.',
    };
  }

  return { jogos, tentativas: attempts };
}

export function gerarJogosMegaSena(
  quantidade: number,
  filters: MegaSenaFilterConfig,
  planilhaStats?: CustomSpreadsheetStats | null,
  adaptiveWeights?: Record<number, number> | null,
  dezenasPorJogo: number = 6
): GenerationResult {
  const targetSize = Math.max(6, Math.min(20, Math.trunc(dezenasPorJogo)));
  const extraTag = targetSize > 6 ? ` · ${targetSize} dez.` : '';
  const excluded = new Set(filters.dezenasExcluidas);
  const baseFixed = filters.dezenasFixas
    .filter((n) => !excluded.has(n) && n >= 1 && n <= 60)
    .slice(0, targetSize - 1);
  const fixedSet = new Set(baseFixed);
  const candidates = Array.from({ length: 60 }, (_, i) => i + 1).filter(
    (n) => !excluded.has(n) && !fixedSet.has(n)
  );

  if (candidates.length + baseFixed.length < targetSize) {
    return {
      jogos: [],
      tentativas: 0,
      aviso: `Você excluiu dezenas demais para jogos de ${targetSize} dezenas. Mantenha pelo menos ${targetSize} dezenas disponíveis.`,
    };
  }

  const weights = buildWeights('megasena', filters.modoPeso, planilhaStats, adaptiveWeights);
  const needed = targetSize - baseFixed.length;
  const jogos: GeneratedGame[] = [];
  const seenKeys = new Set<string>();
  const maxAttempts = Math.max(5000, quantidade * 1500);
  let attempts = 0;

  while (jogos.length < quantidade && attempts < maxAttempts) {
    attempts++;
    const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
    const full = [...baseFixed, ...sample].sort((a, b) => a - b);
    const key = full.join('-');
    if (seenKeys.has(key)) continue;

    const analise = analyzeMegaSenaTicket(full, filters);
    if (analise.criteriosAprovados === analise.totalCriterios) {
      seenKeys.add(key);
      jogos.push({
        id: `ms-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'megasena',
        dezenas: full,
        estrategia:
          baseFixed.length > 0
            ? `Padrão Mega-Sena + ${baseFixed.length} Fixas${extraTag}`
            : `Padrão Mega-Sena (6 filtros)${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise,
      });
    }
  }

  if (jogos.length < quantidade) {
    const bestPool: { full: number[]; analise: TicketAnalysis }[] = [];
    for (let i = 0; i < 800; i++) {
      const sample = weightedSampleWithoutReplacement(candidates, weights, needed);
      const full = [...baseFixed, ...sample].sort((a, b) => a - b);
      const analise = analyzeMegaSenaTicket(full, filters);
      bestPool.push({ full, analise });
    }
    bestPool.sort((a, b) => b.analise.criteriosAprovados - a.analise.criteriosAprovados);
    for (const item of bestPool) {
      if (jogos.length >= quantidade) break;
      const key = item.full.join('-');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      jogos.push({
        id: `ms-${Date.now()}-${jogos.length}-${Math.random().toString(36).slice(2, 6)}`,
        loteria: 'megasena',
        dezenas: item.full,
        estrategia: `Aproximação Máxima dos Filtros${extraTag}`,
        criadoEm: new Date().toISOString(),
        analise: item.analise,
      });
    }
    return {
      jogos,
      tentativas: attempts,
      aviso: 'Algumas restrições combinadas exigiram flexibilização; exibindo os jogos com maior aderência aos filtros.',
    };
  }

  return { jogos, tentativas: attempts };
}

// --- Matrizes Combinatórias Verificadas (Fechamentos Matemáticos) ---

export interface CoveringMatrixDef {
  id: string;
  loteria: LotteryType;
  codigo: string;
  titulo: string;
  dezenasEscolhidas: number;
  dezenasPorBilhete: number;
  garantiaPontos: number;
  condicaoAcertos: number;
  totalJogos: number;
  economiaPercentual: string;
  descricaoGarantia: string;
  buildBlocks: (selected: number[]) => number[][];
}

// Affine Plane S(2,3,9) lines on indices 0..8
const S239_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [1, 5, 6],
  [2, 3, 7],
  [0, 5, 7],
  [1, 3, 8],
  [2, 4, 6],
];

// Verified 19-15-13-15 complement blocks (excluded 4-tuples from 0..18)
const C19_15_13_15_COMPLEMENTS: number[][] = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  [0, 16, 17, 18],
  [1, 2, 16, 17],
  [3, 4, 8, 18],
  [5, 6, 9, 10],
  [7, 11, 12, 13],
  [7, 11, 14, 15],
  [3, 4, 9, 10],
  [3, 5, 6, 8],
  [0, 1, 2, 18],
];

// Verified Quina 10-05-04-05 (21 blocks = 100% Quadra; first 14 blocks = 95.2% Quadra / 100% Terno)
const QUINA_10_05_04_05_FULL: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 1, 5, 6, 7],
  [0, 2, 5, 8, 9],
  [1, 3, 6, 8, 9],
  [2, 4, 6, 7, 8],
  [3, 4, 5, 7, 9],
  [0, 1, 2, 7, 9],
  [0, 1, 4, 5, 8],
  [0, 2, 3, 5, 6],
  [0, 3, 4, 6, 9],
  [1, 2, 3, 7, 8],
  [1, 2, 4, 5, 6],
  [0, 3, 6, 7, 8],
  [1, 4, 7, 8, 9],
  [3, 4, 5, 8, 9],
  [2, 3, 5, 6, 9],
  [0, 1, 2, 3, 5],
  [0, 1, 2, 3, 6],
  [0, 1, 2, 4, 5],
  [0, 1, 3, 4, 6],
  [0, 5, 6, 7, 8],
];

const QUINA_08_05_04_05: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 1, 5, 6, 7],
  [2, 3, 4, 5, 6],
  [0, 2, 3, 4, 7],
  [1, 2, 3, 4, 7],
];

// Verified Mega-Sena covering matrices
const MEGASENA_09_06_04_06: number[][] = [
  [0, 1, 2, 3, 4, 5],
  [0, 1, 2, 6, 7, 8],
  [0, 1, 3, 4, 5, 6],
];

const MEGASENA_10_06_04_06: number[][] = [
  [0, 1, 2, 3, 4, 5],
  [0, 1, 6, 7, 8, 9],
  [2, 3, 4, 5, 6, 7],
];

const MEGASENA_12_06_04_06: number[][] = [
  [0, 1, 2, 3, 4, 5],
  [0, 6, 7, 8, 9, 10],
  [1, 2, 3, 6, 7, 11],
  [4, 5, 8, 9, 10, 11],
  [0, 4, 5, 6, 7, 11],
  [1, 2, 3, 8, 9, 10],
];

const MEGASENA_10_06_05_06: number[][] = [
  [0, 1, 2, 3, 4, 5],
  [0, 1, 2, 6, 7, 8],
  [0, 3, 4, 6, 7, 9],
  [1, 3, 5, 6, 8, 9],
  [2, 4, 5, 7, 8, 9],
  [0, 1, 2, 3, 7, 9],
  [0, 1, 4, 5, 6, 7],
  [0, 2, 3, 4, 6, 8],
  [1, 2, 4, 5, 6, 9],
  [1, 3, 4, 5, 7, 8],
  [0, 1, 4, 5, 8, 9],
  [0, 2, 3, 5, 6, 7],
  [0, 2, 5, 7, 8, 9],
  [1, 2, 3, 4, 6, 8],
  [1, 2, 6, 7, 8, 9],
];

function complementToBlock(selected: number[], excludedIdx: number[]): number[] {
  const exc = new Set(excludedIdx);
  return selected.filter((_, idx) => !exc.has(idx)).sort((a, b) => a - b);
}

export const COVERING_MATRICES: CoveringMatrixDef[] = [
  {
    id: 'lf-18-15-14-15',
    loteria: 'lotofacil',
    codigo: '18-15-14-15',
    titulo: 'Matriz 18 Dezenas · Garantia de 14 Pontos',
    dezenasEscolhidas: 18,
    dezenasPorBilhete: 15,
    garantiaPontos: 14,
    condicaoAcertos: 15,
    totalJogos: 24,
    economiaPercentual: '97,1% (24 vs. 816 apostas)',
    descricaoGarantia:
      'Construída por dois planos afins S(2,3,9). Se as 15 sorteadas estiverem dentro das 18 escolhidas, garante matematicamente 100% pelo menos 1 cartão com 14 pontos + múltiplos de 11, 12 e 13.',
    buildBlocks: (selected) => {
      const blocksA = S239_LINES.map((exc) => complementToBlock(selected, exc));
      const blocksB = S239_LINES.map((exc) =>
        complementToBlock(
          selected,
          exc.map((i) => i + 9)
        )
      );
      return [...blocksA, ...blocksB];
    },
  },
  {
    id: 'lf-18-15-13-15',
    loteria: 'lotofacil',
    codigo: '18-15-13-15',
    titulo: 'Matriz 18 Dezenas · Econômica 13 Pontos',
    dezenasEscolhidas: 18,
    dezenasPorBilhete: 15,
    garantiaPontos: 13,
    condicaoAcertos: 15,
    totalJogos: 6,
    economiaPercentual: '99,3% (6 vs. 816 apostas)',
    descricaoGarantia:
      'Partição exata em 6 trincas disjuntas. Acertando as 15 sorteadas nas 18, garante matematicamente 100% pelo menos 1 bilhete com 13 pontos gastando apenas R$ 18,00.',
    buildBlocks: (selected) => {
      const blocks: number[][] = [];
      for (let i = 0; i < 6; i++) {
        blocks.push(complementToBlock(selected, [i * 3, i * 3 + 1, i * 3 + 2]));
      }
      return blocks;
    },
  },
  {
    id: 'lf-17-15-14-15',
    loteria: 'lotofacil',
    codigo: '17-15-14-15',
    titulo: 'Matriz 17 Dezenas · Garantia de 14 Pontos',
    dezenasEscolhidas: 17,
    dezenasPorBilhete: 15,
    garantiaPontos: 14,
    condicaoAcertos: 15,
    totalJogos: 8,
    economiaPercentual: '94,1% (8 vs. 136 apostas)',
    descricaoGarantia:
      'Eliminando 8 dezenas do volante, garante matematicamente 100% pelo menos 14 pontos se as 15 sorteadas estiverem no seu grupo de 17.',
    buildBlocks: (selected) => {
      const blocks: number[][] = [];
      for (let i = 0; i < 8; i++) {
        blocks.push(complementToBlock(selected, [i * 2, i * 2 + 1]));
      }
      return blocks;
    },
  },
  {
    id: 'lf-19-15-13-15',
    loteria: 'lotofacil',
    codigo: '19-15-13-15',
    titulo: 'Matriz 19 Dezenas · Garantia de 13 Pontos',
    dezenasEscolhidas: 19,
    dezenasPorBilhete: 15,
    garantiaPontos: 13,
    condicaoAcertos: 15,
    totalJogos: 13,
    economiaPercentual: '99,7% (13 vs. 3.876 apostas)',
    descricaoGarantia:
      'Jogue com quase todo o volante (19 de 25 dezenas). Se as 15 sorteadas estiverem entre as 19, garante 100% pelo menos 1 cartão com 13 pontos (e chances de 14 e 15).',
    buildBlocks: (selected) => C19_15_13_15_COMPLEMENTS.map((exc) => complementToBlock(selected, exc)),
  },
  {
    id: 'qn-10-05-04-05-compacta',
    loteria: 'quina',
    codigo: '10-05-04-05 (14j)',
    titulo: 'Matriz 10 Dezenas · Clássica 14 Jogos',
    dezenasEscolhidas: 10,
    dezenasPorBilhete: 5,
    garantiaPontos: 4,
    condicaoAcertos: 5,
    totalJogos: 14,
    economiaPercentual: '94,4% (14 vs. 252 apostas)',
    descricaoGarantia:
      'A matriz clássica reduzida de 10 dezenas em 14 jogos simples: garante 100% de Terno e 95,2% de cobertura para Quadra caso as 5 sorteadas estejam no grupo.',
    buildBlocks: (selected) =>
      QUINA_10_05_04_05_FULL.slice(0, 14).map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'qn-10-05-04-05-full',
    loteria: 'quina',
    codigo: '10-05-04-05 (21j)',
    titulo: 'Matriz 10 Dezenas · 100% Quadra Garantida',
    dezenasEscolhidas: 10,
    dezenasPorBilhete: 5,
    garantiaPontos: 4,
    condicaoAcertos: 5,
    totalJogos: 21,
    economiaPercentual: '91,7% (21 vs. 252 apostas)',
    descricaoGarantia:
      'Cobertura matemática integral (252 de 252 combinações cobertas). Garante 100% pelo menos uma Quadra se as 5 dezenas sorteadas estiverem nas 10 escolhidas.',
    buildBlocks: (selected) =>
      QUINA_10_05_04_05_FULL.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'qn-08-05-04-05',
    loteria: 'quina',
    codigo: '08-05-04-05',
    titulo: 'Matriz 8 Dezenas · 100% Quadra em 5 Jogos',
    dezenasEscolhidas: 8,
    dezenasPorBilhete: 5,
    garantiaPontos: 4,
    condicaoAcertos: 5,
    totalJogos: 5,
    economiaPercentual: '91,1% (5 vs. 56 apostas)',
    descricaoGarantia:
      'Fechamento ultracompacto de 8 dezenas em 5 apostas simples com garantia matemática de 100% de Quadra se as 5 dezenas saírem nas 8.',
    buildBlocks: (selected) =>
      QUINA_08_05_04_05.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'ms-09-06-04-06',
    loteria: 'megasena',
    codigo: '09-06-04-06',
    titulo: 'Matriz 9 Dezenas · 100% Quadra em 3 Jogos',
    dezenasEscolhidas: 9,
    dezenasPorBilhete: 6,
    garantiaPontos: 4,
    condicaoAcertos: 6,
    totalJogos: 3,
    economiaPercentual: '96,4% (3 vs. 84 apostas)',
    descricaoGarantia:
      'Escolha 9 dezenas e gere apenas 3 apostas simples. Se os 6 números sorteados estiverem nas suas 9 dezenas, garante matematicamente 100% pelo menos uma Quadra.',
    buildBlocks: (selected) =>
      MEGASENA_09_06_04_06.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'ms-10-06-04-06',
    loteria: 'megasena',
    codigo: '10-06-04-06',
    titulo: 'Matriz 10 Dezenas · 100% Quadra em 3 Jogos',
    dezenasEscolhidas: 10,
    dezenasPorBilhete: 6,
    garantiaPontos: 4,
    condicaoAcertos: 6,
    totalJogos: 3,
    economiaPercentual: '98,6% (3 vs. 210 apostas)',
    descricaoGarantia:
      'Fechamento ultracompacto de 10 dezenas em 3 jogos simples (R$ 18,00). Garante matematicamente 100% de Quadra se as 6 sorteadas caírem no seu grupo de 10.',
    buildBlocks: (selected) =>
      MEGASENA_10_06_04_06.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'ms-12-06-04-06',
    loteria: 'megasena',
    codigo: '12-06-04-06',
    titulo: 'Matriz 12 Dezenas · 100% Quadra em 6 Jogos',
    dezenasEscolhidas: 12,
    dezenasPorBilhete: 6,
    garantiaPontos: 4,
    condicaoAcertos: 6,
    totalJogos: 6,
    economiaPercentual: '99,4% (6 vs. 924 apostas)',
    descricaoGarantia:
      'Cobertura combinatória de 12 dezenas em 6 bilhetes simples. Se as 6 dezenas sorteadas estiverem entre as 12 escolhidas, garante 100% pelo menos uma Quadra.',
    buildBlocks: (selected) =>
      MEGASENA_12_06_04_06.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
  {
    id: 'ms-10-06-05-06',
    loteria: 'megasena',
    codigo: '10-06-05-06',
    titulo: 'Matriz 10 Dezenas · 100% Quina em 15 Jogos',
    dezenasEscolhidas: 10,
    dezenasPorBilhete: 6,
    garantiaPontos: 5,
    condicaoAcertos: 6,
    totalJogos: 15,
    economiaPercentual: '92,9% (15 vs. 210 apostas)',
    descricaoGarantia:
      'Matriz para bolões: garante matematicamente 100% pelo menos uma Quina (5 acertos) + múltiplas Quadras se as 6 sorteadas estiverem nas 10 escolhidas.',
    buildBlocks: (selected) =>
      MEGASENA_10_06_05_06.map((idxs) => idxs.map((i) => selected[i]).sort((a, b) => a - b)),
  },
];

// --- Combinatorial Helpers (Bolão Multiplier) ---
export function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  if (r === 0 || r === n) return 1;
  let num = 1;
  let den = 1;
  const k = Math.min(r, n - r);
  for (let i = 1; i <= k; i++) {
    num *= n - k + i;
    den *= i;
  }
  return Math.round(num / den);
}

export interface BolaoMultiplierRow {
  faixa: string;
  quantidadePremios: number;
}

export function calcularMultiplicadorBolao(
  loteria: LotteryType,
  dezenasMarcadas: number,
  acertosNoGrupo: number
): BolaoMultiplierRow[] {
  if (loteria === 'lotofacil') {
    const faixas = [15, 14, 13, 12, 11];
    return faixas
      .map((f) => {
        // Hypergeometric count of 15-subsets inside `dezenasMarcadas` hitting exactly `f` of `acertosNoGrupo`
        const qtd = nCr(acertosNoGrupo, f) * nCr(dezenasMarcadas - acertosNoGrupo, 15 - f);
        return { faixa: `${f} Pontos`, quantidadePremios: qtd };
      })
      .filter((r) => r.quantidadePremios > 0);
  } else if (loteria === 'quina') {
    const faixas = [
      { f: 5, nome: 'Quina (5 acertos)' },
      { f: 4, nome: 'Quadra (4 acertos)' },
      { f: 3, nome: 'Terno (3 acertos)' },
      { f: 2, nome: 'Duque (2 acertos)' },
    ];
    return faixas
      .map(({ f, nome }) => {
        const qtd = nCr(acertosNoGrupo, f) * nCr(dezenasMarcadas - acertosNoGrupo, 5 - f);
        return { faixa: nome, quantidadePremios: qtd };
      })
      .filter((r) => r.quantidadePremios > 0);
  } else {
    const faixas = [
      { f: 6, nome: 'Sena (6 acertos)' },
      { f: 5, nome: 'Quina (5 acertos)' },
      { f: 4, nome: 'Quadra (4 acertos)' },
    ];
    return faixas
      .map(({ f, nome }) => {
        const qtd = nCr(acertosNoGrupo, f) * nCr(dezenasMarcadas - acertosNoGrupo, 6 - f);
        return { faixa: nome, quantidadePremios: qtd };
      })
      .filter((r) => r.quantidadePremios > 0);
  }
}

// --- Spreadsheet CSV/TXT Parser ---
export function parsePlanilhaSorteios(rawText: string, loteria: LotteryType): CustomSpreadsheetStats {
  const maxVal = loteria === 'lotofacil' ? 25 : loteria === 'quina' ? 80 : 60;
  const targetLen = loteria === 'lotofacil' ? 15 : loteria === 'quina' ? 5 : 6;
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const draws: ParsedDraw[] = [];

  for (const line of lines) {
    // Split by ; , tab or multiple spaces
    const tokens = line.split(/[;,\t\s]+/).filter(Boolean);
    if (tokens.length < targetLen) continue;

    // Extract date if present (dd/mm/yyyy or yyyy-mm-dd)
    let data: string | undefined;
    let concurso: number | undefined;
    const nums: number[] = [];

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (/^\d{2}\/\d{2}\/\d{2,4}$/.test(tok) || /^\d{4}-\d{2}-\d{2}$/.test(tok)) {
        data = tok;
        continue;
      }
      if (/^\d+$/.test(tok)) {
        const val = parseInt(tok, 10);
        // First integer > maxVal or first token when remaining >= targetLen is likely contest number
        if (i === 0 && !concurso && (val > maxVal || tokens.length >= targetLen + 1)) {
          concurso = val;
          continue;
        }
        if (val >= 1 && val <= maxVal) {
          nums.push(val);
        }
      }
    }

    // Take unique numbers; if there are more than targetLen (unlikely unless extra cols), take last targetLen or first targetLen
    const uniqueNums = Array.from(new Set(nums));
    if (uniqueNums.length === targetLen) {
      draws.push({
        concurso,
        data,
        dezenas: uniqueNums.sort((a, b) => a - b),
      });
    } else if (uniqueNums.length > targetLen) {
      // Try slicing the last targetLen numbers
      const slice = uniqueNums.slice(uniqueNums.length - targetLen).sort((a, b) => a - b);
      draws.push({ concurso, data, dezenas: slice });
    }
  }

  // Sort draws descending by contest number if available, or assume last row / first row
  // Keep user order if no contest numbers; if contest numbers exist, ensure latest is highest contest
  const orderedDraws = [...draws];
  if (orderedDraws.length >= 2) {
    const firstC = orderedDraws[0].concurso;
    const lastC = orderedDraws[orderedDraws.length - 1].concurso;
    if (firstC !== undefined && lastC !== undefined && firstC < lastC) {
      orderedDraws.reverse(); // index 0 = most recent
    }
  }

  const frequencias: Record<number, number> = {};
  const atrasos: Record<number, number> = {};
  for (let n = 1; n <= maxVal; n++) {
    frequencias[n] = 0;
    atrasos[n] = orderedDraws.length;
  }

  let totalSoma = 0;
  let totalImpares = 0;

  orderedDraws.forEach((draw, idx) => {
    totalSoma += draw.dezenas.reduce((a, b) => a + b, 0);
    totalImpares += draw.dezenas.filter((n) => n % 2 !== 0).length;
    for (const d of draw.dezenas) {
      frequencias[d] = (frequencias[d] || 0) + 1;
      if (atrasos[d] === orderedDraws.length) {
        atrasos[d] = idx; // idx 0 means appeared in latest draw (0 delay)
      }
    }
  });

  return {
    loteria,
    totalConcursos: orderedDraws.length,
    ultimoConcurso: orderedDraws[0] ?? null,
    frequencias,
    atrasos,
    somaMedia: orderedDraws.length > 0 ? totalSoma / orderedDraws.length : 0,
    mediaImpares: orderedDraws.length > 0 ? totalImpares / orderedDraws.length : 0,
    draws: orderedDraws,
  };
}

export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}
