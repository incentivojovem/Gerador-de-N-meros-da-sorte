import { LotteryType } from '../data/lotteryStats';
import {
  analyzeLotofacilTicket,
  analyzeMegaSenaTicket,
  analyzeQuinaTicket,
  GeneratedGame,
} from '../utils/lotteryEngine';
import {
  collection,
  db,
  deleteDoc,
  doc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  sanitizeFirestoreId,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from '../firebase';

export type BetOrigin = 'simulador_real' | 'gerador_comparado' | 'manual';
export type GameOrigin = 'gerador' | 'fechamento' | 'manual';

export interface RealBetRecord {
  id: string;
  loteria: LotteryType;
  concurso: number;
  dataAposta: string;
  jogadas: number[];
  sorteadas: number[];
  acertos: number;
  premio: number;
  origem: BetOrigin;
  observacao: string;
}

export function getCategoryCollectionName(loteria: LotteryType): string {
  if (loteria === 'lotofacil') return 'jogos_lotofacil';
  if (loteria === 'quina') return 'jogos_quina';
  return 'jogos_megasena';
}

export const INITIAL_REAL_BETS: RealBetRecord[] = [
  {
    id: 'real-lf-3852',
    loteria: 'lotofacil',
    concurso: 3852,
    dataAposta: '11/12/2026 18:20:08',
    jogadas: [1, 2, 3, 4, 9, 10, 13, 14, 15, 16, 17, 18, 23, 24, 25],
    sorteadas: [5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 22, 23],
    acertos: 9,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · 12 na moldura / 3 no centro (faltou 08)',
  },
  {
    id: 'real-lf-3851',
    loteria: 'lotofacil',
    concurso: 3851,
    dataAposta: '10/12/2026 19:58:57',
    jogadas: [1, 2, 3, 6, 7, 10, 12, 15, 18, 19, 20, 21, 22, 24, 25],
    sorteadas: [1, 5, 8, 10, 11, 13, 14, 16, 18, 19, 20, 21, 22, 23, 24],
    acertos: 8,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · excluiu 08 e 16 (ambas saíram)',
  },
  {
    id: 'real-lf-3850',
    loteria: 'lotofacil',
    concurso: 3850,
    dataAposta: '09/12/2026 19:55:37',
    jogadas: [1, 2, 4, 5, 7, 10, 11, 12, 14, 17, 18, 20, 21, 23, 24],
    sorteadas: [1, 4, 5, 7, 8, 9, 12, 13, 14, 15, 16, 17, 19, 20, 24],
    acertos: 9,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · excluiu 08 e 16 (ambas saíram)',
  },
  {
    id: 'real-qn-7184',
    loteria: 'quina',
    concurso: 7184,
    dataAposta: '11/12/2026 18:20:08',
    jogadas: [2, 10, 59, 64, 69],
    sorteadas: [3, 27, 36, 42, 79],
    acertos: 0,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · vizinho 02 vs 03 e final 9 (59/69 vs 79)',
  },
  {
    id: 'real-qn-7183',
    loteria: 'quina',
    concurso: 7183,
    dataAposta: '10/12/2026 19:58:57',
    jogadas: [9, 24, 53, 74, 75],
    sorteadas: [24, 35, 40, 50, 71],
    acertos: 1,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · acertou 24 (dupla 09-24)',
  },
  {
    id: 'real-qn-7182',
    loteria: 'quina',
    concurso: 7182,
    dataAposta: '09/12/2026 19:52:06',
    jogadas: [16, 29, 31, 34, 52],
    sorteadas: [2, 6, 16, 18, 29],
    acertos: 2,
    premio: 3.72,
    origem: 'simulador_real',
    observacao: 'Duque premiado R$ 3,72 · dupla Top 10 (16 e 29)',
  },
  {
    id: 'real-ms-3097',
    loteria: 'megasena',
    concurso: 3097,
    dataAposta: '10/12/2026 19:58:57',
    jogadas: [11, 26, 37, 38, 41, 46],
    sorteadas: [8, 12, 33, 37, 39, 60],
    acertos: 1,
    premio: 0,
    origem: 'simulador_real',
    observacao: 'Simulador Caixa · acertou 37 (jogou 26 menos sorteada)',
  },
];

function rebuildAnalysis(loteria: LotteryType, dezenas: number[]) {
  if (loteria === 'lotofacil') return analyzeLotofacilTicket(dezenas);
  if (loteria === 'quina') return analyzeQuinaTicket(dezenas);
  return analyzeMegaSenaTicket(dezenas);
}

async function fetchCategoryGames(
  uid: string,
  collectionPath: string
): Promise<GeneratedGame[]> {
  try {
    const q = query(collection(db, collectionPath), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const items: GeneratedGame[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const loteria = d.loteria as LotteryType;
      const dezenas = Array.isArray(d.dezenas)
        ? d.dezenas.map((n: unknown) => Math.trunc(Number(n))).filter((n: number) => !isNaN(n))
        : [];
      if (dezenas.length < 5) return;
      items.push({
        id: docSnap.id,
        loteria,
        dezenas,
        estrategia: String(d.estrategia || 'Gerador').slice(0, 100),
        criadoEm: String(d.criadoEm || new Date().toISOString()),
        analise: rebuildAnalysis(loteria, dezenas),
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}

export async function fetchUserGeneratedGames(uid: string): Promise<GeneratedGame[]> {
  const [lf, qn, ms, legacy] = await Promise.all([
    fetchCategoryGames(uid, 'jogos_lotofacil'),
    fetchCategoryGames(uid, 'jogos_quina'),
    fetchCategoryGames(uid, 'jogos_megasena'),
    fetchCategoryGames(uid, 'generatedGames'),
  ]);

  const mergedMap = new Map<string, GeneratedGame>();
  for (const g of [...lf, ...qn, ...ms, ...legacy]) {
    const key = `${g.loteria}:${g.dezenas.join('-')}`;
    if (!mergedMap.has(key)) {
      mergedMap.set(key, g);
    }
  }
  return Array.from(mergedMap.values()).sort((a, b) =>
    b.criadoEm.localeCompare(a.criadoEm)
  );
}

export async function saveGeneratedGamesBatch(
  uid: string,
  games: GeneratedGame[],
  origem: GameOrigin
): Promise<void> {
  if (games.length === 0) return;

  // Group strictly by category so each category saves individual game docs in its own collection
  const grouped: Record<LotteryType, GeneratedGame[]> = {
    lotofacil: [],
    quina: [],
    megasena: [],
  };
  for (const g of games) {
    grouped[g.loteria].push(g);
  }

  for (const loteria of ['lotofacil', 'quina', 'megasena'] as LotteryType[]) {
    const list = grouped[loteria];
    if (list.length === 0) continue;
    const path = getCategoryCollectionName(loteria);
    try {
      const batch = writeBatch(db);
      for (const g of list.slice(0, 100)) {
        const docId = sanitizeFirestoreId(g.id);
        const ref = doc(db, path, docId);
        const cleanDezenas = g.dezenas.map((n) => Math.trunc(n)).slice(0, 20);
        batch.set(ref, {
          userId: uid,
          loteria: g.loteria,
          dezenas: cleanDezenas,
          estrategia: (g.estrategia || 'Gerador').slice(0, 100),
          origem,
          soma: Math.trunc(g.analise.soma),
          impares: Math.trunc(g.analise.impares),
          pares: Math.trunc(g.analise.pares),
          criteriosAprovados: Math.trunc(g.analise.criteriosAprovados),
          totalCriterios: Math.max(1, Math.trunc(g.analise.totalCriterios)),
          criadoEm: (g.criadoEm || new Date().toISOString()).slice(0, 40),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function deleteGeneratedGameDoc(
  gameId: string,
  loteria: LotteryType
): Promise<void> {
  const safeId = sanitizeFirestoreId(gameId);
  const categoryPath = getCategoryCollectionName(loteria);
  try {
    await deleteDoc(doc(db, categoryPath, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${categoryPath}/${safeId}`);
  }
}

export async function deleteAllGeneratedGamesForUser(games: GeneratedGame[]): Promise<void> {
  if (games.length === 0) return;
  const grouped: Record<LotteryType, GeneratedGame[]> = {
    lotofacil: [],
    quina: [],
    megasena: [],
  };
  for (const g of games) {
    grouped[g.loteria].push(g);
  }

  for (const loteria of ['lotofacil', 'quina', 'megasena'] as LotteryType[]) {
    const list = grouped[loteria];
    if (list.length === 0) continue;
    const path = getCategoryCollectionName(loteria);
    try {
      const batch = writeBatch(db);
      for (const g of list.slice(0, 100)) {
        batch.delete(doc(db, path, sanitizeFirestoreId(g.id)));
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function fetchUserRealBets(uid: string): Promise<RealBetRecord[]> {
  const path = 'realBets';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const items: RealBetRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      items.push({
        id: docSnap.id,
        loteria: d.loteria as LotteryType,
        concurso: Math.trunc(Number(d.concurso) || 0),
        dataAposta: String(d.dataAposta || ''),
        jogadas: Array.isArray(d.jogadas)
          ? d.jogadas.map((n: unknown) => Math.trunc(Number(n)))
          : [],
        sorteadas: Array.isArray(d.sorteadas)
          ? d.sorteadas.map((n: unknown) => Math.trunc(Number(n)))
          : [],
        acertos: Math.trunc(Number(d.acertos) || 0),
        premio: Number(d.premio) || 0,
        origem: (d.origem as BetOrigin) || 'manual',
        observacao: String(d.observacao || '').slice(0, 200),
      });
    });
    return items.sort((a, b) => b.concurso - a.concurso);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRealBetDoc(uid: string, bet: RealBetRecord): Promise<void> {
  const docId = sanitizeFirestoreId(bet.id);
  const path = `realBets/${docId}`;
  try {
    await setDoc(doc(db, 'realBets', docId), {
      userId: uid,
      loteria: bet.loteria,
      concurso: Math.max(1, Math.trunc(bet.concurso)),
      dataAposta: (bet.dataAposta || new Date().toLocaleString('pt-BR')).slice(0, 40),
      jogadas: bet.jogadas.map((n) => Math.trunc(n)).slice(0, 20),
      sorteadas: bet.sorteadas.map((n) => Math.trunc(n)).slice(0, 15),
      acertos: Math.max(0, Math.min(15, Math.trunc(bet.acertos))),
      premio: Math.max(0, Number(bet.premio) || 0),
      origem: bet.origem,
      observacao: (bet.observacao || '').slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRealBetsBatch(uid: string, bets: RealBetRecord[]): Promise<void> {
  if (bets.length === 0) return;
  const path = 'realBets';
  try {
    const batch = writeBatch(db);
    for (const bet of bets.slice(0, 100)) {
      const docId = sanitizeFirestoreId(bet.id);
      batch.set(doc(db, path, docId), {
        userId: uid,
        loteria: bet.loteria,
        concurso: Math.max(1, Math.trunc(bet.concurso)),
        dataAposta: (bet.dataAposta || new Date().toLocaleString('pt-BR')).slice(0, 40),
        jogadas: bet.jogadas.map((n) => Math.trunc(n)).slice(0, 20),
        sorteadas: bet.sorteadas.map((n) => Math.trunc(n)).slice(0, 15),
        acertos: Math.max(0, Math.min(15, Math.trunc(bet.acertos))),
        premio: Math.max(0, Number(bet.premio) || 0),
        origem: bet.origem,
        observacao: (bet.observacao || '').slice(0, 200),
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRealBetDoc(betId: string): Promise<void> {
  const docId = sanitizeFirestoreId(betId);
  const path = `realBets/${docId}`;
  try {
    await deleteDoc(doc(db, 'realBets', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
