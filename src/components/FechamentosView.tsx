import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Bookmark,
  Shuffle,
  Calculator,
  Play,
  Layers,
} from 'lucide-react';
import {
  LOTOFACIL_META,
  LOTOFACIL_MULTIPLOS,
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_META,
  MEGASENA_MULTIPLOS,
  MEGASENA_TOP10,
  QUINA_META,
  QUINA_MULTIPLOS,
  QUINA_TOP10,
} from '../data/lotteryStats';
import {
  analyzeLotofacilTicket,
  analyzeMegaSenaTicket,
  analyzeQuinaTicket,
  calcularMultiplicadorBolao,
  COVERING_MATRICES,
  CoveringMatrixDef,
  DEFAULT_LOTOFACIL_FILTERS,
  DEFAULT_MEGASENA_FILTERS,
  DEFAULT_QUINA_FILTERS,
  formatCurrencyBRL,
  GeneratedGame,
  gerarJogosLotofacil,
  gerarJogosMegaSena,
  gerarJogosQuina,
  getTicketCostBRL,
  pad2,
} from '../utils/lotteryEngine';
import { GameOrigin } from '../services/lotteryStorage';
import { VolanteGrid } from './VolanteGrid';

interface FechamentosViewProps {
  loteria: LotteryType;
  concursoAnterior: number[];
  onSaveGames: (games: GeneratedGame[], origem?: GameOrigin) => void;
  savedGames: GeneratedGame[];
}

export const FechamentosView: React.FC<FechamentosViewProps> = ({
  loteria,
  concursoAnterior,
  onSaveGames,
  savedGames,
}) => {
  const [subTab, setSubTab] = useState<'matrizes' | 'bolao'>('matrizes');

  const matrices = COVERING_MATRICES.filter((m) => m.loteria === loteria);
  const [selectedMatrixId, setSelectedMatrixId] = useState<string>(matrices[0].id);
  const [pool, setPool] = useState<number[]>([]);
  const [matrixGames, setMatrixGames] = useState<GeneratedGame[]>([]);
  const [simDraw, setSimDraw] = useState<number[] | null>(null);

  // Bolão state
  const multiples =
    loteria === 'lotofacil'
      ? LOTOFACIL_MULTIPLOS
      : loteria === 'quina'
      ? QUINA_MULTIPLOS
      : MEGASENA_MULTIPLOS;
  const [bolaoDezenas, setBolaoDezenas] = useState<number>(
    loteria === 'lotofacil' ? 18 : loteria === 'quina' ? 10 : 9
  );
  const [bolaoCotas, setBolaoCotas] = useState<number>(10);
  const [bolaoAcertosSimulados, setBolaoAcertosSimulados] = useState<number>(
    loteria === 'lotofacil' ? 15 : loteria === 'quina' ? 5 : 6
  );
  const [savedGroupFeedback, setSavedGroupFeedback] = useState(false);
  const [bolaoGeneratedGame, setBolaoGeneratedGame] = useState<GeneratedGame | null>(null);
  const [bolaoSavedFeedback, setBolaoSavedFeedback] = useState(false);

  // Reset when lottery switches
  useEffect(() => {
    const first = COVERING_MATRICES.find((m) => m.loteria === loteria);
    if (first) setSelectedMatrixId(first.id);
    setPool([]);
    setMatrixGames([]);
    setSimDraw(null);
    setSavedGroupFeedback(false);
    setBolaoGeneratedGame(null);
    setBolaoSavedFeedback(false);
    setBolaoDezenas(loteria === 'lotofacil' ? 18 : loteria === 'quina' ? 10 : 9);
    setBolaoAcertosSimulados(loteria === 'lotofacil' ? 15 : loteria === 'quina' ? 5 : 6);
  }, [loteria]);

  const activeMatrix: CoveringMatrixDef =
    matrices.find((m) => m.id === selectedMatrixId) ?? matrices[0];

  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const unitPrice = isLf
    ? LOTOFACIL_META.valorApostaSimples
    : isQn
    ? QUINA_META.valorApostaSimples
    : MEGASENA_META.valorApostaSimples;
  const savedKeys = new Set(savedGames.map((g) => `${g.loteria}:${g.dezenas.join('-')}`));

  const handleSelectMatrix = (id: string) => {
    const mat = matrices.find((m) => m.id === id);
    setSelectedMatrixId(id);
    if (mat && pool.length > mat.dezenasEscolhidas) {
      setPool((prev) => prev.slice(0, mat.dezenasEscolhidas));
    }
    setMatrixGames([]);
    setSimDraw(null);
  };

  const handleTogglePool = (num: number) => {
    setMatrixGames([]);
    setSimDraw(null);
    setPool((prev) => {
      if (prev.includes(num)) return prev.filter((n) => n !== num);
      if (prev.length >= activeMatrix.dezenasEscolhidas) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleAutoFillPool = () => {
    const target = activeMatrix.dezenasEscolhidas;
    const topNums = (isLf ? LOTOFACIL_TOP10 : isQn ? QUINA_TOP10 : MEGASENA_TOP10).map(
      (d) => d.dezena
    );
    const chosen = new Set<number>();

    // Start with balanced selection from Top 10 (up to half of target)
    for (const n of topNums) {
      if (chosen.size >= Math.min(topNums.length, Math.ceil(target / 2))) break;
      chosen.add(n);
    }

    const universe = isLf ? 25 : isQn ? 80 : 60;
    const all = Array.from({ length: universe }, (_, i) => i + 1).filter((n) => !chosen.has(n));
    // Shuffle remaining
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }

    for (const n of all) {
      if (chosen.size >= target) break;
      // In Quina/Mega-Sena, ensure good spread above 31
      if (
        !isLf &&
        chosen.size < target - 2 &&
        n <= 31 &&
        Array.from(chosen).filter((x) => x <= 31).length >= Math.floor(target / 2)
      ) {
        continue;
      }
      chosen.add(n);
    }
    // Fill any remainder if needed
    for (const n of all) {
      if (chosen.size >= target) break;
      chosen.add(n);
    }

    setPool(Array.from(chosen).sort((a, b) => a - b));
    setMatrixGames([]);
    setSimDraw(null);
  };

  const handleGenerateMatrix = () => {
    if (pool.length !== activeMatrix.dezenasEscolhidas) return;
    const rawBlocks = activeMatrix.buildBlocks(pool);
    const games: GeneratedGame[] = rawBlocks.map((dezenas, idx) => ({
      id: `mat-${activeMatrix.id}-${idx}-${Date.now()}`,
      loteria,
      dezenas,
      estrategia: `Matriz ${activeMatrix.codigo}`,
      criadoEm: new Date().toISOString(),
      analise: isLf
        ? analyzeLotofacilTicket(dezenas, { ...DEFAULT_LOTOFACIL_FILTERS, concursoAnterior })
        : isQn
        ? analyzeQuinaTicket(dezenas, { ...DEFAULT_QUINA_FILTERS, concursoAnterior })
        : analyzeMegaSenaTicket(dezenas, { ...DEFAULT_MEGASENA_FILTERS, concursoAnterior }),
    }));
    setMatrixGames(games);
    setSimDraw(null);
    if (games.length > 0) {
      onSaveGames(games, 'fechamento');
    }
  };

  const handleSimulateDrawInPool = () => {
    if (pool.length !== activeMatrix.dezenasEscolhidas) return;
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const drawn = copy.slice(0, activeMatrix.dezenasPorBilhete).sort((a, b) => a - b);
    setSimDraw(drawn);
  };

  // Compute simulated prize summary
  const simBreakdown = React.useMemo(() => {
    if (!simDraw || matrixGames.length === 0) return null;
    const drawSet = new Set(simDraw);
    const counts: Record<number, number> = {};
    for (const g of matrixGames) {
      const hits = g.dezenas.filter((n) => drawSet.has(n)).length;
      counts[hits] = (counts[hits] || 0) + 1;
    }
    return counts;
  }, [simDraw, matrixGames]);

  const handleSavePoolAsExtraGame = () => {
    if (pool.length !== activeMatrix.dezenasEscolhidas) return;
    const sorted = [...pool].sort((a, b) => a - b);
    const analise = isLf
      ? analyzeLotofacilTicket(sorted, { ...DEFAULT_LOTOFACIL_FILTERS, concursoAnterior })
      : isQn
      ? analyzeQuinaTicket(sorted, { ...DEFAULT_QUINA_FILTERS, concursoAnterior })
      : analyzeMegaSenaTicket(sorted, { ...DEFAULT_MEGASENA_FILTERS, concursoAnterior });

    const multiGame: GeneratedGame = {
      id: `mat-extra-${activeMatrix.id}-${Date.now()}`,
      loteria,
      dezenas: sorted,
      estrategia: `Aposta Múltipla · ${sorted.length} dez. (${activeMatrix.codigo})`,
      criadoEm: new Date().toISOString(),
      analise,
    };
    onSaveGames([multiGame], 'fechamento');
    setSavedGroupFeedback(true);
    setTimeout(() => setSavedGroupFeedback(false), 3000);
  };

  const handleGenerateBolaoExtraGame = () => {
    const res = isLf
      ? gerarJogosLotofacil(1, { ...DEFAULT_LOTOFACIL_FILTERS, concursoAnterior }, null, null, bolaoDezenas)
      : isQn
      ? gerarJogosQuina(1, { ...DEFAULT_QUINA_FILTERS, concursoAnterior }, null, null, bolaoDezenas)
      : gerarJogosMegaSena(1, { ...DEFAULT_MEGASENA_FILTERS, concursoAnterior }, null, null, bolaoDezenas);

    if (res.jogos.length > 0) {
      const game: GeneratedGame = {
        ...res.jogos[0],
        estrategia: `Bolão Múltiplo · ${bolaoDezenas} dez.`,
      };
      setBolaoGeneratedGame(game);
      onSaveGames([game], 'fechamento');
      setBolaoSavedFeedback(true);
      setTimeout(() => setBolaoSavedFeedback(false), 3000);
    }
  };

  // Bolão calculations
  const bolaoTotalCost = getTicketCostBRL(loteria, bolaoDezenas);
  const bolaoCostPerQuota = bolaoTotalCost / Math.max(1, bolaoCotas);
  const bolaoMultipliers = calcularMultiplicadorBolao(loteria, bolaoDezenas, bolaoAcertosSimulados);

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('matrizes')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'matrizes'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="h-4 w-4" />
          Fechamentos Matemáticos
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bolao')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'bolao'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calculator className="h-4 w-4" />
          Desdobramentos e Bolão
        </button>
      </div>

      {subTab === 'matrizes' ? (
        <div className="space-y-6">
          {/* Matrix Selector Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {matrices.map((mat) => {
              const active = mat.id === activeMatrix.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => handleSelectMatrix(mat.id)}
                  className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? isLf
                        ? 'bg-violet-50/70 border-violet-600'
                        : isQn
                        ? 'bg-blue-50/70 border-blue-600'
                        : 'bg-emerald-50/70 border-emerald-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold text-slate-500">
                    {mat.codigo}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">
                    {mat.titulo}
                  </div>
                  <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                    {mat.totalJogos} jogos · {formatCurrencyBRL(mat.totalJogos * unitPrice)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pool Builder + Guarantee Info */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Escolha {activeMatrix.dezenasEscolhidas} dezenas para a matriz {activeMatrix.codigo}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Selecionadas: <span className="font-mono font-semibold text-slate-900">{pool.length}</span> de {activeMatrix.dezenasEscolhidas}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoFillPool}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Preencher com Padrão Estatístico
                  </button>
                  {pool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPool([]);
                        setMatrixGames([]);
                        setSimDraw(null);
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5">
                <VolanteGrid
                  loteria={loteria}
                  selectedPrimary={pool}
                  concursoAnterior={concursoAnterior}
                  clickMode="pool"
                  onToggleNumber={handleTogglePool}
                />
              </div>
            </section>

            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
              <div>
                <div className="text-xs font-mono text-slate-500">{activeMatrix.codigo}</div>
                <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                  Especificação Matemática
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {activeMatrix.descricaoGarantia}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-slate-500">Cartões gerados</div>
                  <div className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                    {activeMatrix.totalJogos} apostas simples
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Custo da matriz</div>
                  <div className="font-mono font-semibold text-slate-900 text-sm tabular-nums mt-0.5">
                    {formatCurrencyBRL(activeMatrix.totalJogos * unitPrice)}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-slate-500">Economia sobre desdobramento integral</div>
                  <div className="font-mono font-semibold text-emerald-700 text-sm tabular-nums mt-0.5">
                    {activeMatrix.economiaPercentual}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={pool.length !== activeMatrix.dezenasEscolhidas}
                onClick={handleGenerateMatrix}
                className={`w-full h-10 px-4 rounded-md text-sm font-semibold text-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                  isLf
                    ? 'bg-violet-700 hover:bg-violet-800'
                    : isQn
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {pool.length === activeMatrix.dezenasEscolhidas
                  ? `Gerar ${activeMatrix.totalJogos} Jogos da Matriz`
                  : `Selecione mais ${activeMatrix.dezenasEscolhidas - pool.length} dezena(s)`}
              </button>

              <button
                type="button"
                disabled={pool.length !== activeMatrix.dezenasEscolhidas}
                onClick={handleSavePoolAsExtraGame}
                className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {savedGroupFeedback ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    Jogo múltiplo de {activeMatrix.dezenasEscolhidas} dezenas salvo!
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    Salvar {activeMatrix.dezenasEscolhidas} dezenas como Jogo Único Extra (
                    {formatCurrencyBRL(getTicketCostBRL(loteria, activeMatrix.dezenasEscolhidas))})
                  </>
                )}
              </button>

              {matrixGames.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Testar Garantia (Simulação)
                    </h4>
                    <button
                      type="button"
                      onClick={handleSimulateDrawInPool}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3 w-3" />
                      Simular sorteio nas {activeMatrix.dezenasEscolhidas}
                    </button>
                  </div>

                  {simDraw && simBreakdown && (
                    <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs text-slate-600">
                        Sorteio simulado dentro do seu grupo:
                      </div>
                      <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {simDraw.map(pad2).join(' - ')}
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-3 text-xs">
                        {Object.entries(simBreakdown)
                          .sort((a, b) => Number(b[0]) - Number(a[0]))
                          .map(([pts, qtd]) => {
                            const isPremio = isLf
                              ? Number(pts) >= 11
                              : isQn
                              ? Number(pts) >= 2
                              : Number(pts) >= 4;
                            return (
                              <span
                                key={pts}
                                className={`font-mono tabular-nums ${
                                  isPremio ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                                }`}
                              >
                                {qtd}× {pts} pts
                              </span>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Matrix Output Table */}
          {matrixGames.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Bilhetes da Matriz {activeMatrix.codigo}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {matrixGames.length} jogos gerados · {formatCurrencyBRL(matrixGames.length * unitPrice)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSaveGames(matrixGames, 'fechamento')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Salvar matriz nos Meus Jogos
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                      <th className="py-2.5 px-4 font-medium">Bilhete</th>
                      <th className="py-2.5 px-4 font-medium">Dezenas</th>
                      <th className="py-2.5 px-4 font-medium text-right">Soma</th>
                      <th className="py-2.5 px-4 font-medium text-right">Pares/Ímpares</th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        {isLf ? 'Moldura' : 'Acima 31'}
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">Aderência</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {matrixGames.map((g, idx) => {
                      const simHitCount = simDraw
                        ? g.dezenas.filter((n) => simDraw.includes(n)).length
                        : null;
                      const isSaved = savedKeys.has(`${g.loteria}:${g.dezenas.join('-')}`);

                      return (
                        <tr key={g.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            #{pad2(idx + 1)}
                            {simHitCount !== null && (
                              <span
                                className={`ml-2 font-semibold ${
                                  (isLf
                                    ? simHitCount >= 11
                                    : isQn
                                    ? simHitCount >= 2
                                    : simHitCount >= 4)
                                    ? 'text-emerald-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                ({simHitCount} acertos)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs sm:text-sm font-medium text-slate-900 tabular-nums">
                            {g.dezenas.map((n) => (
                              <span
                                key={n}
                                className={`inline-block mr-1.5 ${
                                  simDraw?.includes(n) ? 'text-emerald-700 font-bold underline' : ''
                                }`}
                              >
                                {pad2(n)}
                              </span>
                            ))}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {g.analise.soma}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {g.analise.pares}P / {g.analise.impares}I
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {isLf ? `${g.analise.moldura}M` : `${g.analise.acimaDe31} dez.`}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-right tabular-nums whitespace-nowrap">
                            <span
                              className={
                                g.analise.criteriosAprovados === g.analise.totalCriterios
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-slate-600'
                              }
                            >
                              {g.analise.criteriosAprovados}/{g.analise.totalCriterios}
                            </span>
                            {isSaved && (
                              <CheckCircle2 className="inline-block ml-1.5 h-3.5 w-3.5 text-emerald-700" />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Desdobramentos & Bolão Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Calculadora de Bolão e Desdobramento
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Calcule o custo por cota e o efeito multiplicador de prêmios ao marcar mais dezenas em um volante único.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Dezenas marcadas no volante
                </label>
                <select
                  value={bolaoDezenas}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setBolaoDezenas(val);
                    setBolaoGeneratedGame(null);
                    setBolaoSavedFeedback(false);
                  }}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900"
                >
                  {multiples.map((m) => (
                    <option key={m.dezenas} value={m.dezenas}>
                      {m.dezenas} dezenas ({m.apostasEquivalentes.toLocaleString('pt-BR')}{' '}
                      {m.apostasEquivalentes === 1 ? 'aposta' : 'apostas'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Cotas do Bolão
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={bolaoCotas}
                    onChange={(e) => setBolaoCotas(Math.max(1, Number(e.target.value)))}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Acertos no grupo
                  </label>
                  <select
                    value={bolaoAcertosSimulados}
                    onChange={(e) => setBolaoAcertosSimulados(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900"
                  >
                    {isLf
                      ? [15, 14, 13, 12, 11].map((a) => (
                          <option key={a} value={a}>
                            {a} dezenas sorteadas
                          </option>
                        ))
                      : isQn
                      ? [5, 4, 3, 2].map((a) => (
                          <option key={a} value={a}>
                            {a} dezenas sorteadas
                          </option>
                        ))
                      : [6, 5, 4].map((a) => (
                          <option key={a} value={a}>
                            {a} dezenas sorteadas
                          </option>
                        ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-slate-500">Valor total do jogo</div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCurrencyBRL(bolaoTotalCost)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Valor por cota ({bolaoCotas}×)</div>
                <div
                  className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                    isLf ? 'text-violet-700' : isQn ? 'text-blue-700' : 'text-emerald-700'
                  }`}
                >
                  {formatCurrencyBRL(bolaoCostPerQuota)}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <button
                type="button"
                onClick={handleGenerateBolaoExtraGame}
                className={`w-full h-10 px-4 inline-flex items-center justify-center gap-2 rounded-md text-xs font-semibold text-white transition-colors cursor-pointer ${
                  isLf
                    ? 'bg-violet-700 hover:bg-violet-800'
                    : isQn
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {bolaoSavedFeedback ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Jogo de {bolaoDezenas} dezenas gerado e salvo!
                  </>
                ) : (
                  <>
                    <Shuffle className="h-4 w-4" />
                    Gerar e Salvar Jogo Inteligente de {bolaoDezenas} Dezenas (Extra)
                  </>
                )}
              </button>

              {bolaoGeneratedGame && (
                <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      Volante gerado ({bolaoGeneratedGame.dezenas.length} dez.)
                    </span>
                    <span className="font-mono text-emerald-700 font-semibold tabular-nums">
                      {bolaoGeneratedGame.analise.criteriosAprovados}/
                      {bolaoGeneratedGame.analise.totalCriterios} Checklist
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {bolaoGeneratedGame.dezenas.map((n) => (
                      <span
                        key={n}
                        className="inline-flex items-center justify-center w-7 h-7 rounded bg-white border border-slate-200"
                      >
                        {pad2(n)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Efeito Multiplicador de Prêmios ({bolaoDezenas} dezenas · {bolaoAcertosSimulados} acertos)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Quantidade exata de bilhetes premiados em cada faixa se {bolaoAcertosSimulados} das dezenas sorteadas estiverem entre as {bolaoDezenas} marcadas.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Faixa de Premiação</th>
                    <th className="py-2.5 px-4 font-medium text-right">Prêmios Recebidos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {bolaoMultipliers.map((row) => (
                    <tr key={row.faixa}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{row.faixa}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-emerald-700">
                        {row.quantidadePremios.toLocaleString('pt-BR')}×
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-slate-700 mb-2">
                Tabela de Referência · Desdobramentos{' '}
                {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {multiples.slice(0, 6).map((m) => (
                  <div
                    key={m.dezenas}
                    className="px-3 py-2 rounded border border-slate-100 bg-slate-50 text-xs"
                  >
                    <div className="font-mono font-semibold text-slate-900">
                      {m.dezenas} dezenas
                    </div>
                    <div className="font-mono text-slate-600 tabular-nums mt-0.5">
                      {formatCurrencyBRL(m.apostasEquivalentes * unitPrice)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
