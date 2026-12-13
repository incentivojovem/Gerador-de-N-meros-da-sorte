import React, { useState, useEffect, useMemo } from 'react';
import {
  SlidersHorizontal,
  Layers,
  BarChart3,
  FileSpreadsheet,
  Bookmark,
  Menu,
  X,
  Download,
  Target,
  Cloud,
  LogOut,
  Database,
  RefreshCw,
  PenLine,
  Trophy,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  LOTOFACIL_META,
  LotteryType,
  MEGASENA_META,
  QUINA_META,
} from './data/lotteryStats';
import {
  CustomSpreadsheetStats,
  DEFAULT_LOTOFACIL_FILTERS,
  DEFAULT_MEGASENA_FILTERS,
  DEFAULT_QUINA_FILTERS,
  GeneratedGame,
  LotofacilFilterConfig,
  MegaSenaFilterConfig,
  pad2,
  QuinaFilterConfig,
} from './utils/lotteryEngine';
import {
  AdaptiveProfileSummary,
  analyzeRealBets,
  computeGlobalSystemBenchmark,
  extractHistoricalHitSuggestions,
} from './utils/hitMissEngine';
import {
  HistoricalDatabase,
  loadAllHistoricalDraws,
} from './services/historicalDrawsService';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  deleteAllGeneratedGamesForUser,
  deleteGeneratedGameDoc,
  deleteRealBetDoc,
  fetchUserGeneratedGames,
  fetchUserRealBets,
  GameOrigin,
  INITIAL_REAL_BETS,
  RealBetRecord,
  saveGeneratedGamesBatch,
  saveRealBetDoc,
  saveRealBetsBatch,
} from './services/lotteryStorage';
import { GeradorView } from './components/GeradorView';
import { FechamentosView } from './components/FechamentosView';
import { EstudoView } from './components/EstudoView';
import { PlanilhaConferidorView } from './components/PlanilhaConferidorView';
import { MeusJogosView } from './components/MeusJogosView';
import { AnaliseAcertosView } from './components/AnaliseAcertosView';
import { ManualBuilderView } from './components/ManualBuilderView';
import { SugestoesHistoricasPanel } from './components/SugestoesHistoricasPanel';

type ActiveSection =
  | 'gerador'
  | 'manual'
  | 'fechamentos'
  | 'acertos'
  | 'sugestoes'
  | 'estudo'
  | 'planilha'
  | 'salvos';

const STORAGE_GAMES_KEY = 'lotoquant_saved_games_v1';
const STORAGE_BETS_KEY = 'lotoquant_real_bets_v1';

export default function App() {
  const [loteria, setLoteria] = useState<LotteryType>('lotofacil');
  const [section, setSection] = useState<ActiveSection>('gerador');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [lfFilters, setLfFilters] = useState<LotofacilFilterConfig>(DEFAULT_LOTOFACIL_FILTERS);
  const [qnFilters, setQnFilters] = useState<QuinaFilterConfig>(DEFAULT_QUINA_FILTERS);
  const [msFilters, setMsFilters] = useState<MegaSenaFilterConfig>(DEFAULT_MEGASENA_FILTERS);
  const [planilhaStats, setPlanilhaStats] = useState<CustomSpreadsheetStats | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firestoreFatalError, setFirestoreFatalError] = useState<Error | null>(null);
  const [historicalDb, setHistoricalDb] = useState<HistoricalDatabase>({
    lotofacil: [],
    quina: [],
    megasena: [],
    loaded: false,
    liveSynced: false,
    lastUpdatedAt: null,
  });
  const [refreshingHistorical, setRefreshingHistorical] = useState(false);
  const [manualPrefill, setManualPrefill] = useState<{
    loteria: LotteryType;
    dezenas: number[];
    label: string;
    nonce: number;
  } | null>(null);

  const [savedGames, setSavedGames] = useState<GeneratedGame[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_GAMES_KEY);
      return raw ? (JSON.parse(raw) as GeneratedGame[]) : [];
    } catch {
      return [];
    }
  });

  const [realBets, setRealBets] = useState<RealBetRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BETS_KEY);
      return raw ? (JSON.parse(raw) as RealBetRecord[]) : INITIAL_REAL_BETS;
    } catch {
      return INITIAL_REAL_BETS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GAMES_KEY, JSON.stringify(savedGames));
    } catch {
      // ignore quota errors
    }
  }, [savedGames]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BETS_KEY, JSON.stringify(realBets));
    } catch {
      // ignore quota errors
    }
  }, [realBets]);

  useEffect(() => {
    let active = true;
    loadAllHistoricalDraws().then((dbResult) => {
      if (active) {
        setHistoricalDb(dbResult);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRefreshHistorical = async () => {
    setRefreshingHistorical(true);
    try {
      const dbResult = await loadAllHistoricalDraws();
      setHistoricalDb(dbResult);
    } finally {
      setRefreshingHistorical(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) return;

      setCloudSyncing(true);
      setAuthError(null);
      try {
        const [cloudGames, cloudBets] = await Promise.all([
          fetchUserGeneratedGames(firebaseUser.uid),
          fetchUserRealBets(firebaseUser.uid),
        ]);

        // Merge local savedGames into cloud if not yet present
        const cloudGameKeys = new Set(cloudGames.map((g) => `${g.loteria}:${g.dezenas.join('-')}`));
        const localOnlyGames = savedGames.filter(
          (g) => !cloudGameKeys.has(`${g.loteria}:${g.dezenas.join('-')}`)
        );
        if (localOnlyGames.length > 0 && firebaseUser.emailVerified) {
          await saveGeneratedGamesBatch(firebaseUser.uid, localOnlyGames, 'gerador');
        }
        const mergedGames = [...localOnlyGames, ...cloudGames].sort((a, b) =>
          b.criadoEm.localeCompare(a.criadoEm)
        );
        setSavedGames(mergedGames);

        // Merge or seed realBets
        const cloudBetIds = new Set(cloudBets.map((b) => b.id));
        const localOnlyBets = realBets.filter((b) => !cloudBetIds.has(b.id));
        if (localOnlyBets.length > 0 && firebaseUser.emailVerified) {
          await saveRealBetsBatch(firebaseUser.uid, localOnlyBets);
        }
        const mergedBets = [...localOnlyBets, ...cloudBets].sort(
          (a, b) => b.concurso - a.concurso
        );
        if (mergedBets.length > 0) {
          setRealBets(mergedBets);
        }
      } catch (err) {
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setCloudSyncing(false);
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (firestoreFatalError) {
    throw firestoreFatalError;
  }

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Não foi possível conectar a conta Google. Tente novamente.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleSaveGames = (newGames: GeneratedGame[], origem: GameOrigin = 'gerador') => {
    const existingKeys = new Set(savedGames.map((g) => `${g.loteria}:${g.dezenas.join('-')}`));
    const toAdd = newGames.filter((g) => !existingKeys.has(`${g.loteria}:${g.dezenas.join('-')}`));
    if (toAdd.length === 0) return;

    setSavedGames((prev) => [...toAdd, ...prev]);

    if (authReady && user?.uid && user.emailVerified) {
      saveGeneratedGamesBatch(user.uid, toAdd, origem).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleRemoveGame = (id: string) => {
    const target = savedGames.find((g) => g.id === id);
    setSavedGames((prev) => prev.filter((g) => g.id !== id));
    if (authReady && user?.uid && user.emailVerified && target) {
      deleteGeneratedGameDoc(id, target.loteria).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleClearSaved = () => {
    const snapshot = [...savedGames];
    setSavedGames([]);
    if (authReady && user?.uid && user.emailVerified && snapshot.length > 0) {
      deleteAllGeneratedGamesForUser(snapshot).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleAddRealBet = (bet: RealBetRecord) => {
    setRealBets((prev) => [bet, ...prev]);
    if (authReady && user?.uid && user.emailVerified) {
      saveRealBetDoc(user.uid, bet).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleDeleteRealBet = (id: string) => {
    setRealBets((prev) => prev.filter((b) => b.id !== id));
    if (authReady && user?.uid && user.emailVerified) {
      deleteRealBetDoc(id).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleRestoreDefaultBets = () => {
    const existingIds = new Set(realBets.map((b) => b.id));
    const missing = INITIAL_REAL_BETS.filter((b) => !existingIds.has(b.id));
    if (missing.length === 0) return;
    setRealBets((prev) => [...missing, ...prev].sort((a, b) => b.concurso - a.concurso));
    if (authReady && user?.uid && user.emailVerified) {
      saveRealBetsBatch(user.uid, missing).catch((err) =>
        setFirestoreFatalError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleApplyProfileToGenerator = (
    profile: AdaptiveProfileSummary,
    includeFixedAndExcluded: boolean
  ) => {
    const omitSet = new Set(profile.omitidasParaIncluir);
    if (profile.loteria === 'lotofacil') {
      setLfFilters((prev) => ({
        ...prev,
        modoPeso: 'adaptativo',
        concursoAnterior:
          profile.ultimoConcursoReal.length === 15
            ? profile.ultimoConcursoReal
            : prev.concursoAnterior,
        dezenasFixas: includeFixedAndExcluded ? profile.sugeridasFixas : prev.dezenasFixas,
        dezenasExcluidas: includeFixedAndExcluded
          ? profile.sugeridasEvitar.filter((n) => !omitSet.has(n))
          : prev.dezenasExcluidas.filter((n) => !omitSet.has(n)),
      }));
    } else if (profile.loteria === 'quina') {
      setQnFilters((prev) => ({
        ...prev,
        modoPeso: 'adaptativo',
        concursoAnterior:
          profile.ultimoConcursoReal.length === 5
            ? profile.ultimoConcursoReal
            : prev.concursoAnterior,
        dezenasFixas: includeFixedAndExcluded ? profile.sugeridasFixas : prev.dezenasFixas,
        dezenasExcluidas: includeFixedAndExcluded
          ? profile.sugeridasEvitar.filter((n) => !omitSet.has(n))
          : prev.dezenasExcluidas.filter((n) => !omitSet.has(n)),
      }));
    } else {
      setMsFilters((prev) => ({
        ...prev,
        modoPeso: 'adaptativo',
        concursoAnterior:
          profile.ultimoConcursoReal.length === 6
            ? profile.ultimoConcursoReal
            : prev.concursoAnterior,
        dezenasFixas: includeFixedAndExcluded ? profile.sugeridasFixas : prev.dezenasFixas,
        dezenasExcluidas: includeFixedAndExcluded
          ? profile.sugeridasEvitar.filter((n) => !omitSet.has(n))
          : prev.dezenasExcluidas.filter((n) => !omitSet.has(n)),
      }));
    }
  };

  const handleApplyUltimoConcurso = (dezenas: number[]) => {
    if (loteria === 'lotofacil') {
      setLfFilters((prev) => ({
        ...prev,
        concursoAnterior: dezenas,
        modoPeso: 'planilha',
      }));
    } else if (loteria === 'quina') {
      setQnFilters((prev) => ({
        ...prev,
        concursoAnterior: dezenas,
        modoPeso: 'planilha',
      }));
    } else {
      setMsFilters((prev) => ({
        ...prev,
        concursoAnterior: dezenas,
        modoPeso: 'planilha',
      }));
    }
  };

  const handleExportAllSaved = () => {
    if (savedGames.length === 0) return;
    const header = 'Loteria;Estrategia;Dezenas;Soma;Pares;Impares;Criterios_Atendidos\n';
    const rows = savedGames
      .map((g) => {
        const loteriaLabel =
          g.loteria === 'lotofacil'
            ? 'Lotofacil'
            : g.loteria === 'quina'
              ? 'Quina'
              : 'Mega-Sena';
        return `${loteriaLabel};${g.estrategia};"${g.dezenas
          .map(pad2)
          .join(' ')}";${g.analise.soma};${g.analise.pares};${g.analise.impares};${
          g.analise.criteriosAprovados
        }/${g.analise.totalCriterios}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lotoquant-jogos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const isMs = loteria === 'megasena';
  const concursoAnterior = isLf
    ? lfFilters.concursoAnterior
    : isQn
      ? qnFilters.concursoAnterior
      : msFilters.concursoAnterior;

  const adaptiveProfile = useMemo(
    () => analyzeRealBets(realBets, loteria),
    [realBets, loteria]
  );

  const globalBenchmark = useMemo(
    () => computeGlobalSystemBenchmark(savedGames, historicalDb, realBets),
    [savedGames, historicalDb, realBets]
  );

  const historicalSuggestions = useMemo(
    () => extractHistoricalHitSuggestions(globalBenchmark),
    [globalBenchmark]
  );

  const handleOpenSuggestionInManual = (
    targetLoteria: LotteryType,
    dezenas: number[],
    label: string
  ) => {
    setLoteria(targetLoteria);
    setManualPrefill({
      loteria: targetLoteria,
      dezenas,
      label,
      nonce: Date.now(),
    });
    setSection('manual');
  };

  const handleUseSuggestionAnchorsInGenerator = (
    targetLoteria: LotteryType,
    dezenas: number[]
  ) => {
    const anchorCount = targetLoteria === 'lotofacil' ? 6 : 2;
    const anchors = dezenas.slice(0, Math.min(anchorCount, Math.max(1, dezenas.length - 1)));
    const anchorSet = new Set(anchors);

    if (targetLoteria === 'lotofacil') {
      setLfFilters((prev) => ({
        ...prev,
        dezenasFixas: anchors,
        dezenasExcluidas: prev.dezenasExcluidas.filter((n) => !anchorSet.has(n)),
      }));
    } else if (targetLoteria === 'quina') {
      setQnFilters((prev) => ({
        ...prev,
        dezenasFixas: anchors,
        dezenasExcluidas: prev.dezenasExcluidas.filter((n) => !anchorSet.has(n)),
      }));
    } else {
      setMsFilters((prev) => ({
        ...prev,
        dezenasFixas: anchors,
        dezenasExcluidas: prev.dezenasExcluidas.filter((n) => !anchorSet.has(n)),
      }));
    }
    setLoteria(targetLoteria);
    setSection('gerador');
  };

  const activeCategoryBench = globalBenchmark[loteria];

  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'gerador',
      label: 'Gerador Inteligente',
      icon: <SlidersHorizontal className="h-4 w-4" />,
    },
    {
      id: 'manual',
      label: 'Gerador Manual',
      icon: <PenLine className="h-4 w-4" />,
      count: savedGames.filter(
        (g) =>
          g.loteria === loteria &&
          (g.id.startsWith('manual-') || g.estrategia.toLowerCase().includes('manual'))
      ).length,
    },
    {
      id: 'fechamentos',
      label: 'Fechamentos e Bolão',
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: 'acertos',
      label: 'Acertos e Erros',
      icon: <Target className="h-4 w-4" />,
      count: realBets.filter((b) => b.loteria === loteria).length,
    },
    {
      id: 'sugestoes',
      label: 'Sugestões Históricas',
      icon: <Trophy className="h-4 w-4" />,
      count: historicalSuggestions.totalSugestoesHistoricas,
    },
    {
      id: 'estudo',
      label: 'Estudo Estatístico',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'planilha',
      label: 'Planilha e Conferidor',
      icon: <FileSpreadsheet className="h-4 w-4" />,
    },
    {
      id: 'salvos',
      label: 'Meus Jogos',
      icon: <Bookmark className="h-4 w-4" />,
      count: savedGames.length,
    },
  ];

  const sectionTitles: Record<ActiveSection, string> = {
    gerador: 'Gerador Inteligente',
    manual: 'Gerador Manual de Apostas',
    fechamentos: 'Fechamentos e Bolão',
    acertos: 'Análise de Acertos, Erros e Probabilidade',
    sugestoes: 'Sugestões Históricas (Quadra, Quina, Sena e Lotofácil)',
    estudo: 'Estudo Estatístico (Dez/2026)',
    planilha: 'Planilha e Conferidor',
    salvos: 'Meus Jogos Salvos',
  };

  const handleNavClick = (id: ActiveSection) => {
    setSection(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 border-r border-slate-200 bg-white">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            LotoQuant
          </span>
        </div>

        <div className="p-4 border-b border-slate-100">
          <div className="text-xs font-medium text-slate-500 mb-2">Modalidade ativa</div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setLoteria('lotofacil')}
              className={`py-2 px-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                isLf
                  ? 'bg-violet-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lotofácil
            </button>
            <button
              type="button"
              onClick={() => setLoteria('quina')}
              className={`py-2 px-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                isQn
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quina
            </button>
            <button
              type="button"
              onClick={() => setLoteria('megasena')}
              className={`py-2 px-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                isMs
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mega-Sena
            </button>
          </div>
          <div className="mt-2.5 text-xs text-slate-500 font-mono tabular-nums">
            {isLf
              ? `${LOTOFACIL_META.totalConcursos.toLocaleString('pt-BR')} concursos · 15/25`
              : isQn
                ? `${QUINA_META.totalConcursos.toLocaleString('pt-BR')} concursos · 5/80`
                : `6/60 · R$ ${MEGASENA_META.valorApostaSimples.toFixed(2).replace('.', ',')}`}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Navegação principal">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? isLf
                      ? 'bg-violet-50 text-violet-900'
                      : isQn
                        ? 'bg-blue-50 text-blue-900'
                        : 'bg-emerald-50 text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          {user ? (
            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <Cloud className="h-3.5 w-3.5" />
                  {cloudSyncing ? 'Sincronizando...' : 'Firebase ativo'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <LogOut className="h-3 w-3" />
                  Sair
                </button>
              </div>
              <div className="text-[11px] text-slate-600 truncate">
                {user.email || user.displayName}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors cursor-pointer"
            >
              <Cloud className="h-3.5 w-3.5" />
              Conectar Google (Firebase)
            </button>
          )}
          {authError && <p className="text-[11px] text-amber-700">{authError}</p>}
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Estudo histórico Caixa atualizado até dez/2026. Jogos gerados são salvos automaticamente para análise comparativa.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900">LotoQuant</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Fechar menu"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 border-b border-slate-100">
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setLoteria('lotofacil')}
                  className={`py-2 px-1 text-[11px] font-semibold rounded whitespace-nowrap ${
                    isLf ? 'bg-violet-700 text-white' : 'text-slate-600'
                  }`}
                >
                  Lotofácil
                </button>
                <button
                  type="button"
                  onClick={() => setLoteria('quina')}
                  className={`py-2 px-1 text-[11px] font-semibold rounded whitespace-nowrap ${
                    isQn ? 'bg-blue-700 text-white' : 'text-slate-600'
                  }`}
                >
                  Quina
                </button>
                <button
                  type="button"
                  onClick={() => setLoteria('megasena')}
                  className={`py-2 px-1 text-[11px] font-semibold rounded whitespace-nowrap ${
                    isMs ? 'bg-emerald-700 text-white' : 'text-slate-600'
                  }`}
                >
                  Mega-Sena
                </button>
              </div>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium ${
                    section === item.id
                      ? isLf
                        ? 'bg-violet-50 text-violet-900'
                        : isQn
                          ? 'bg-blue-50 text-blue-900'
                          : 'bg-emerald-50 text-emerald-900'
                      : 'text-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-xs tabular-nums">{item.count}</span>
                  )}
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-100">
              {user ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-700 font-medium truncate">
                    Firebase: {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-slate-500 hover:text-slate-900 ml-2 shrink-0"
                  >
                    Sair
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-md border border-slate-200"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  Conectar Google (Firebase)
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 bg-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 truncate">{sectionTitles[section]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Mobile quick switcher */}
            <div className="flex lg:hidden items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setLoteria('lotofacil')}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                  isLf ? 'bg-violet-700 text-white' : 'text-slate-600'
                }`}
              >
                Lotofácil
              </button>
              <button
                type="button"
                onClick={() => setLoteria('quina')}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                  isQn ? 'bg-blue-700 text-white' : 'text-slate-600'
                }`}
              >
                Quina
              </button>
              <button
                type="button"
                onClick={() => setLoteria('megasena')}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                  isMs ? 'bg-emerald-700 text-white' : 'text-slate-600'
                }`}
              >
                Mega-Sena
              </button>
            </div>

            {savedGames.length > 0 ? (
              <button
                type="button"
                onClick={handleExportAllSaved}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar Salvos ({savedGames.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSection(section === 'estudo' ? 'gerador' : 'estudo')}
                className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {section === 'estudo' ? 'Ir para Gerador' : 'Ver Estudo Completo'}
              </button>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {sectionTitles[section]}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isLf
                ? `Lotofácil · ${
                    historicalDb.lotofacil.length > 0
                      ? historicalDb.lotofacil.length.toLocaleString('pt-BR')
                      : LOTOFACIL_META.totalConcursos.toLocaleString('pt-BR')
                  } concursos carregados · 1 em 3.268.760 (aposta simples)`
                : isQn
                  ? `Quina · ${
                      historicalDb.quina.length > 0
                        ? historicalDb.quina.length.toLocaleString('pt-BR')
                        : QUINA_META.totalConcursos.toLocaleString('pt-BR')
                    } concursos carregados · 1 em 24.040.016 (aposta simples)`
                  : `Mega-Sena · ${
                      historicalDb.megasena.length > 0
                        ? historicalDb.megasena.length.toLocaleString('pt-BR')
                        : '3.097'
                    } concursos carregados · 1 em 50.063.860 (aposta simples)`}
            </p>

            {/* Automatic Full-History Cross-Check Strip on Every Access */}
            {historicalDb.loaded && (
              <div className="mt-4 bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-800 font-semibold">
                    <Database className="h-4 w-4 text-slate-500 shrink-0" />
                    <span>
                      Base Histórica:{' '}
                      <span className="font-mono tabular-nums">
                        {globalBenchmark.totalConcursosSistema.toLocaleString('pt-BR')}
                      </span>{' '}
                      concursos
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700">
                      {historicalDb.liveSynced ? '· Caixa sincronizada' : '· Arquivo completo'}
                    </span>
                  </div>

                  <div className="text-slate-600 font-mono tabular-nums">
                    Jogos salvos: <strong className="text-slate-900">{globalBenchmark.totalJogosSistema}</strong>{' '}
                    <span className="text-slate-400">
                      (LF {globalBenchmark.lotofacil.totalJogos} · QN {globalBenchmark.quina.totalJogos} · MS{' '}
                      {globalBenchmark.megasena.totalJogos})
                    </span>
                  </div>

                  {globalBenchmark.totalCruzamentosSistema > 0 ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="text-slate-700">
                        Taxa global de premiação:{' '}
                        <strong className="font-mono tabular-nums text-emerald-700">
                          {globalBenchmark.taxaPremiacaoGeralPct.toFixed(2).replace('.', ',')}%
                        </strong>{' '}
                        <span className="text-slate-400 font-mono tabular-nums">
                          ({globalBenchmark.totalPremiosSistema.toLocaleString('pt-BR')} prêmios em{' '}
                          {globalBenchmark.totalCruzamentosSistema.toLocaleString('pt-BR')} cruzamentos)
                        </span>
                      </span>
                      {activeCategoryBench.totalJogos > 0 && (
                        <span className="text-slate-700">
                          {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}:{' '}
                          <strong className="font-mono tabular-nums text-slate-900">
                            {activeCategoryBench.taxaPremiacaoRealPct.toFixed(2).replace('.', ',')}%
                          </strong>{' '}
                          <span className="text-slate-400 font-mono tabular-nums">
                            ({activeCategoryBench.indiceEficienciaPct.toFixed(0)}% vs. acaso)
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-500">
                      Gere jogos no Gerador ou Fechamentos para medir o % de acertos em todos os{' '}
                      {globalBenchmark.totalConcursosSistema.toLocaleString('pt-BR')} concursos.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRefreshHistorical}
                    disabled={refreshingHistorical}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshingHistorical ? 'animate-spin' : ''}`} />
                    Atualizar Caixa
                  </button>
                  {section !== 'acertos' && (
                    <button
                      type="button"
                      onClick={() => setSection('acertos')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Ver comparativo completo
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {section === 'gerador' && (
            <GeradorView
              loteria={loteria}
              lfFilters={lfFilters}
              setLfFilters={setLfFilters}
              qnFilters={qnFilters}
              setQnFilters={setQnFilters}
              msFilters={msFilters}
              setMsFilters={setMsFilters}
              planilhaStats={planilhaStats}
              adaptiveWeights={adaptiveProfile.adaptiveWeights}
              savedGames={savedGames}
              onSaveGames={handleSaveGames}
            />
          )}

          {section === 'manual' && (
            <ManualBuilderView
              loteria={loteria}
              lfFilters={lfFilters}
              qnFilters={qnFilters}
              msFilters={msFilters}
              historicalDraws={historicalDb[loteria]}
              realBets={realBets}
              savedGames={savedGames}
              onSaveGames={handleSaveGames}
              onRemoveGame={handleRemoveGame}
              isCloudConnected={Boolean(user)}
              prefillGame={manualPrefill}
            />
          )}

          {section === 'fechamentos' && (
            <FechamentosView
              loteria={loteria}
              concursoAnterior={concursoAnterior}
              onSaveGames={handleSaveGames}
              savedGames={savedGames}
            />
          )}

          {section === 'acertos' && (
            <AnaliseAcertosView
              loteria={loteria}
              realBets={realBets}
              generatedGames={savedGames}
              globalBenchmark={globalBenchmark}
              historicalLoaded={historicalDb.loaded}
              liveSynced={historicalDb.liveSynced}
              onRefreshHistorical={handleRefreshHistorical}
              refreshingHistorical={refreshingHistorical}
              onAddRealBet={handleAddRealBet}
              onDeleteRealBet={handleDeleteRealBet}
              onRestoreDefaultBets={handleRestoreDefaultBets}
              onApplyProfileToGenerator={handleApplyProfileToGenerator}
              isCloudConnected={Boolean(user)}
            />
          )}

          {section === 'sugestoes' && (
            <SugestoesHistoricasPanel
              suggestions={historicalSuggestions}
              activeLoteria={loteria}
              onOpenInManual={handleOpenSuggestionInManual}
              onUseAnchorsInGenerator={handleUseSuggestionAnchorsInGenerator}
            />
          )}

          {section === 'estudo' && <EstudoView loteria={loteria} />}

          {section === 'planilha' && (
            <PlanilhaConferidorView
              loteria={loteria}
              planilhaStats={planilhaStats}
              onUpdatePlanilha={setPlanilhaStats}
              onApplyUltimoConcurso={handleApplyUltimoConcurso}
              savedGames={savedGames}
            />
          )}

          {section === 'salvos' && (
            <MeusJogosView
              savedGames={savedGames}
              globalBenchmark={globalBenchmark}
              onRemoveGame={handleRemoveGame}
              onClearAll={handleClearSaved}
              onAddManual={() => setSection('manual')}
            />
          )}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            LotoQuant · Engenharia Combinatória para Lotofácil, Quina e Mega-Sena
          </span>
          <span>
            Base estatística histórica Caixa (dez/2026) · Jogo responsável para maiores de 18 anos.
          </span>
        </footer>
      </div>
    </div>
  );
}
