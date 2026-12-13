import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Eraser,
  ListPlus,
  PenLine,
  Trash2,
} from 'lucide-react';
import { LotteryType } from '../data/lotteryStats';
import { HistoricalDraw } from '../services/historicalDrawsService';
import { GameOrigin, RealBetRecord } from '../services/lotteryStorage';
import { computeCategoryBenchmark, getLotteryParams } from '../utils/hitMissEngine';
import {
  analyzeLotofacilTicket,
  analyzeMegaSenaTicket,
  analyzeQuinaTicket,
  formatCurrencyBRL,
  GeneratedGame,
  getLotteryExtraBounds,
  getTicketCombinationsCount,
  getTicketCostBRL,
  LotofacilFilterConfig,
  MegaSenaFilterConfig,
  pad2,
  QuinaFilterConfig,
  TicketAnalysis,
} from '../utils/lotteryEngine';
import { VolanteGrid } from './VolanteGrid';

interface ManualBuilderViewProps {
  loteria: LotteryType;
  lfFilters: LotofacilFilterConfig;
  qnFilters: QuinaFilterConfig;
  msFilters: MegaSenaFilterConfig;
  historicalDraws: HistoricalDraw[];
  realBets: RealBetRecord[];
  savedGames: GeneratedGame[];
  onSaveGames: (games: GeneratedGame[], origem?: GameOrigin) => void;
  onRemoveGame: (id: string) => void;
  isCloudConnected: boolean;
  prefillGame?: {
    loteria: LotteryType;
    dezenas: number[];
    label: string;
    nonce: number;
  } | null;
}

export const ManualBuilderView: React.FC<ManualBuilderViewProps> = ({
  loteria,
  lfFilters,
  qnFilters,
  msFilters,
  historicalDraws,
  realBets,
  savedGames,
  onSaveGames,
  onRemoveGame,
  isCloudConnected,
  prefillGame,
}) => {
  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const { N } = getLotteryParams(loteria);
  const { minDezenas, maxDezenas } = getLotteryExtraBounds(loteria);

  const [targetCount, setTargetCount] = useState<number>(minDezenas);
  const [entryMode, setEntryMode] = useState<'volante' | 'lote'>('volante');
  const [selected, setSelected] = useState<number[]>([]);
  const [quickInput, setQuickInput] = useState<string>('');
  const [batchInput, setBatchInput] = useState<string>('');
  const [labelInput, setLabelInput] = useState<string>('');
  const [clearAfterSave, setClearAfterSave] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const lastAppliedNonceRef = React.useRef<number | null>(null);

  useEffect(() => {
    setTargetCount(getLotteryExtraBounds(loteria).minDezenas);
    setSelected([]);
    setQuickInput('');
    setBatchInput('');
    setFeedback(null);
  }, [loteria]);

  useEffect(() => {
    if (!prefillGame || prefillGame.loteria !== loteria) return;
    if (lastAppliedNonceRef.current === prefillGame.nonce) return;
    lastAppliedNonceRef.current = prefillGame.nonce;
    const bounds = getLotteryExtraBounds(loteria);
    const cleaned = Array.from(new Set(prefillGame.dezenas))
      .filter((n) => n >= 1 && n <= bounds.universo)
      .sort((a, b) => a - b)
      .slice(0, bounds.maxDezenas);
    const nextCount = Math.max(bounds.minDezenas, Math.min(bounds.maxDezenas, cleaned.length));
    setEntryMode('volante');
    setTargetCount(nextCount);
    setSelected(cleaned);
    setLabelInput(prefillGame.label);
    setQuickInput(cleaned.map(pad2).join(' '));
    setFeedback({
      type: 'success',
      text: `Sugestão histórica carregada no volante (${cleaned.length} dezenas). Ajuste se desejar ou salve/copie diretamente.`,
    });
  }, [prefillGame, loteria]);

  const concursoAnterior = isLf
    ? lfFilters.concursoAnterior
    : isQn
    ? qnFilters.concursoAnterior
    : msFilters.concursoAnterior;

  const savedKeys = useMemo(
    () => new Set(savedGames.map((g) => `${g.loteria}:${g.dezenas.join('-')}`)),
    [savedGames]
  );

  const categoryGames = useMemo(
    () => savedGames.filter((g) => g.loteria === loteria),
    [savedGames, loteria]
  );

  const manualCategoryGames = useMemo(
    () =>
      categoryGames.filter(
        (g) =>
          g.id.startsWith('manual-') ||
          g.estrategia.toLowerCase().includes('manual')
      ),
    [categoryGames]
  );

  const buildAnalysis = (dezenas: number[]): TicketAnalysis => {
    if (isLf) return analyzeLotofacilTicket(dezenas, lfFilters);
    if (isQn) return analyzeQuinaTicket(dezenas, qnFilters);
    return analyzeMegaSenaTicket(dezenas, msFilters);
  };

  const handleToggleNumber = (num: number) => {
    setFeedback(null);
    setSelected((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= targetCount) {
        setFeedback({
          type: 'warning',
          text: `Limite de ${targetCount} dezenas atingido. Para marcar mais números, aumente a quantidade de dezenas extras acima (até ${maxDezenas}).`,
        });
        return prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const parseLineNumbers = (raw: string): number[] => {
    const tokens = raw
      .split(/[\s,;.\-/|]+/)
      .map((t) => parseInt(t.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= N);
    return Array.from(new Set(tokens)).sort((a, b) => a - b);
  };

  const handleApplyQuickInput = () => {
    setFeedback(null);
    const parsed = parseLineNumbers(quickInput);
    if (parsed.length === 0) {
      setFeedback({
        type: 'error',
        text: `Digite dezenas válidas entre 01 e ${pad2(N)} separadas por espaço, vírgula ou traço.`,
      });
      return;
    }

    const effectiveTarget =
      parsed.length >= minDezenas && parsed.length <= maxDezenas
        ? parsed.length
        : parsed.length > maxDezenas
        ? maxDezenas
        : targetCount;

    if (effectiveTarget !== targetCount) {
      setTargetCount(effectiveTarget);
    }

    const sliced = parsed.slice(0, effectiveTarget);
    setSelected(sliced);
    if (parsed.length > maxDezenas) {
      setFeedback({
        type: 'warning',
        text: `Foram lidas ${parsed.length} dezenas; as primeiras ${maxDezenas} (máximo permitido) foram aplicadas ao volante.`,
      });
    } else if (sliced.length < effectiveTarget) {
      setFeedback({
        type: 'warning',
        text: `${sliced.length} de ${effectiveTarget} dezenas aplicadas. Complete o restante clicando no volante.`,
      });
    }
  };

  const isComplete = selected.length === targetCount;
  const currentKey = isComplete ? `${loteria}:${selected.join('-')}` : '';
  const alreadySaved = isComplete && savedKeys.has(currentKey);

  const liveAnalysis = useMemo(() => {
    if (selected.length === 0) return null;
    return buildAnalysis(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, loteria, lfFilters, qnFilters, msFilters]);

  const previewCandidate: GeneratedGame | null = useMemo(() => {
    if (!isComplete || !liveAnalysis) return null;
    return {
      id: 'manual-preview',
      loteria,
      dezenas: selected,
      estrategia: labelInput.trim() || 'Aposta Manual',
      criadoEm: new Date().toISOString(),
      analise: liveAnalysis,
    };
  }, [isComplete, liveAnalysis, loteria, selected, labelInput]);

  const historicalPreview = useMemo(() => {
    if (!previewCandidate || historicalDraws.length === 0) return null;
    const bench = computeCategoryBenchmark(
      loteria,
      [previewCandidate],
      historicalDraws,
      realBets
    );
    return bench.porJogo[0] ?? null;
  }, [previewCandidate, historicalDraws, loteria, realBets]);

  const handleSaveSingleManual = () => {
    setFeedback(null);
    if (selected.length !== targetCount) {
      setFeedback({
        type: 'error',
        text: `Selecione exatamente ${targetCount} dezenas para salvar na categoria ${
          isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'
        }.`,
      });
      return;
    }

    if (savedKeys.has(`${loteria}:${selected.join('-')}`)) {
      setFeedback({
        type: 'warning',
        text: 'Essa exata combinação já está salva nesta categoria em Meus Jogos.',
      });
      return;
    }

    const analise = buildAnalysis(selected);
    const customLabel = labelInput.trim();
    const extraSuffix = selected.length > minDezenas ? ` · ${selected.length} dez.` : '';
    const estrategia = customLabel
      ? customLabel.toLowerCase().includes('manual')
        ? `${customLabel}${extraSuffix}`.slice(0, 100)
        : `Manual · ${customLabel}${extraSuffix}`.slice(0, 100)
      : `Aposta Manual${extraSuffix}`;

    const newGame: GeneratedGame = {
      id: `manual-${loteria}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      loteria,
      dezenas: [...selected],
      estrategia,
      criadoEm: new Date().toISOString(),
      analise,
    };

    onSaveGames([newGame], 'manual');

    if (clearAfterSave) {
      setSelected([]);
      setQuickInput('');
    }
    setFeedback({
      type: 'success',
      text: `Aposta com ${selected.length} dezenas salva com sucesso na categoria ${
        isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'
      }${isCloudConnected ? ' e sincronizada no Firebase' : ''}.`,
    });
  };

  const parsedBatchLines = useMemo(() => {
    const lines = batchInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.map((line, index) => {
      const dezenas = parseLineNumbers(line);
      const valid = dezenas.length >= minDezenas && dezenas.length <= maxDezenas;
      const duplicateInSaved = valid && savedKeys.has(`${loteria}:${dezenas.join('-')}`);
      return {
        index: index + 1,
        raw: line,
        dezenas,
        valid,
        duplicateInSaved,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchInput, loteria, minDezenas, maxDezenas, savedKeys]);

  const handleSaveBatchManual = () => {
    setFeedback(null);
    const seenBatch = new Set<string>();
    const gamesToSave: GeneratedGame[] = [];

    for (const item of parsedBatchLines) {
      if (!item.valid || item.duplicateInSaved) continue;
      const key = `${loteria}:${item.dezenas.join('-')}`;
      if (seenBatch.has(key)) continue;
      seenBatch.add(key);

      const customLabel = labelInput.trim();
      const extraSuffix = item.dezenas.length > minDezenas ? ` · ${item.dezenas.length} dez.` : '';
      const estrategia = customLabel
        ? customLabel.toLowerCase().includes('manual')
          ? `${customLabel}${extraSuffix}`.slice(0, 100)
          : `Manual · ${customLabel}${extraSuffix}`.slice(0, 100)
        : `Aposta Manual${extraSuffix}`;

      gamesToSave.push({
        id: `manual-${loteria}-${Date.now()}-${gamesToSave.length}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        loteria,
        dezenas: item.dezenas,
        estrategia,
        criadoEm: new Date().toISOString(),
        analise: buildAnalysis(item.dezenas),
      });
    }

    if (gamesToSave.length === 0) {
      setFeedback({
        type: 'error',
        text: `Nenhum jogo novo válido encontrado. Cada linha deve ter entre ${minDezenas} e ${maxDezenas} dezenas únicas de 01 a ${pad2(
          N
        )}.`,
      });
      return;
    }

    onSaveGames(gamesToSave, 'manual');
    setBatchInput('');
    setFeedback({
      type: 'success',
      text: `${gamesToSave.length} ${
        gamesToSave.length === 1 ? 'aposta manual salva' : 'apostas manuais salvas'
      } separadamente na categoria ${
        isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'
      }${isCloudConnected ? ' e sincronizadas no Firebase' : ''}.`,
    });
  };

  const handleCopyGame = (game: GeneratedGame) => {
    navigator.clipboard?.writeText(game.dezenas.map(pad2).join(' - '));
    setCopiedId(game.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const unitCost = getTicketCostBRL(loteria, targetCount);
  const apostasEquivalentes = getTicketCombinationsCount(loteria, targetCount);
  const dezenasOptions = Array.from(
    { length: maxDezenas - minDezenas + 1 },
    (_, i) => minDezenas + i
  );

  const currentSum = selected.reduce((a, b) => a + b, 0);
  const currentOdd = selected.filter((n) => n % 2 !== 0).length;
  const currentEven = selected.length - currentOdd;

  return (
    <div className="space-y-8">
      {/* Main 2-column Manual Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Volante or Multi-line Batch Input */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Montar Aposta Manual · {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Escolha de {minDezenas} a {maxDezenas} dezenas (com opção de dezenas extras) entre 01 e {pad2(N)} ou cole seus jogos para salvar na categoria.
              </p>
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-md"
              role="tablist"
              aria-label="Modo de entrada manual"
            >
              <button
                type="button"
                onClick={() => setEntryMode('volante')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  entryMode === 'volante'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Volante Interativo
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('lote')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  entryMode === 'lote'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListPlus className="h-3.5 w-3.5" />
                Colar Vários Jogos
              </button>
            </div>
          </div>

          {entryMode === 'volante' ? (
            <div className="mt-5 space-y-5">
              {/* Dezenas Extras Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-slate-50 border border-slate-200">
                <div>
                  <label
                    htmlFor="manual-target-count"
                    className="block text-xs font-semibold text-slate-900"
                  >
                    Quantidade de dezenas do bilhete
                  </label>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {apostasEquivalentes.toLocaleString('pt-BR')}{' '}
                    {apostasEquivalentes === 1 ? 'aposta simples' : 'apostas equivalentes'} ·{' '}
                    {formatCurrencyBRL(unitCost)}
                  </div>
                </div>
                <select
                  id="manual-target-count"
                  value={targetCount}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setTargetCount(next);
                    setFeedback(null);
                    setSelected((prev) => (prev.length > next ? prev.slice(0, next) : prev));
                  }}
                  className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                >
                  {dezenasOptions.map((n) => (
                    <option key={n} value={n}>
                      {n} dezenas {n === minDezenas ? '(Simples)' : `(+${n - minDezenas} extra)`}
                    </option>
                  ))}
                </select>
              </div>
              {/* Quick single-line paste bar */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyQuickInput();
                    }
                  }}
                  placeholder={
                    isLf
                      ? 'Ex: 01 02 03 05 08 09 10 13 14 17 18 20 22 24 25'
                      : isQn
                      ? 'Ex: 04 16 26 49 52'
                      : 'Ex: 05 10 23 33 42 58'
                  }
                  aria-label="Digitar ou colar dezenas do jogo"
                  className="flex-1 h-9 px-3 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={handleApplyQuickInput}
                  className="h-9 px-3.5 rounded-md border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Aplicar no volante
                </button>
                {selected.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected([]);
                      setFeedback(null);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Limpar
                  </button>
                )}
              </div>

              <VolanteGrid
                loteria={loteria}
                selectedPrimary={selected}
                concursoAnterior={concursoAnterior}
                clickMode="pool"
                onToggleNumber={handleToggleNumber}
              />
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="batch-manual-games"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Cole ou digite um jogo por linha ({minDezenas} a {maxDezenas} dezenas de 01 a {pad2(N)} por linha — aceita dezenas extras)
                </label>
                <textarea
                  id="batch-manual-games"
                  rows={8}
                  value={batchInput}
                  onChange={(e) => {
                    setBatchInput(e.target.value);
                    setFeedback(null);
                  }}
                  placeholder={
                    isLf
                      ? '01 02 04 05 08 10 11 13 14 17 18 20 22 24 25\n01 02 03 05 06 09 10 12 13 15 16 18 19 20 21 23 24'
                      : isQn
                      ? '04 16 26 49 52\n09 24 31 53 63 72 79'
                      : '05 10 23 33 42 58\n04 12 27 37 44 53 60'
                  }
                  className="w-full p-3 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900 placeholder:text-slate-400 leading-relaxed"
                />
              </div>

              {parsedBatchLines.length > 0 && (
                <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {parsedBatchLines.map((line) => (
                    <div
                      key={line.index}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="font-mono tabular-nums text-slate-800 truncate">
                        <span className="text-slate-400 mr-2">#{pad2(line.index)}</span>
                        {line.dezenas.length > 0
                          ? line.dezenas.map(pad2).join(' ')
                          : line.raw}
                      </div>
                      <span
                        className={`shrink-0 font-medium ${
                          !line.valid
                            ? 'text-amber-700'
                            : line.duplicateInSaved
                            ? 'text-slate-500'
                            : 'text-emerald-700'
                        }`}
                      >
                        {!line.valid
                          ? `${line.dezenas.length} dez. (${minDezenas}–${maxDezenas})`
                          : line.duplicateInSaved
                          ? 'Já salvo'
                          : `Pronto (${line.dezenas.length} dez.)`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Ticket Preview, Live Historical Benchmark & Save */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Resumo da Aposta Manual
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {entryMode === 'volante'
                  ? `${selected.length} de ${targetCount} dezenas marcadas · ${apostasEquivalentes.toLocaleString(
                      'pt-BR'
                    )} ${apostasEquivalentes === 1 ? 'aposta' : 'apostas'} (${formatCurrencyBRL(
                      unitCost
                    )})`
                  : `${
                      parsedBatchLines.filter((l) => l.valid && !l.duplicateInSaved).length
                    } jogos novos prontos para salvar`}
              </p>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
              {entryMode === 'volante'
                ? `${selected.length}/${targetCount}`
                : `${parsedBatchLines.filter((l) => l.valid && !l.duplicateInSaved).length}`}
            </span>
          </div>

          {entryMode === 'volante' && (
            <>
              {/* Selected Dezenas */}
              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">
                  Dezenas escolhidas (clique para remover)
                </div>
                {selected.length === 0 ? (
                  <div className="p-4 rounded-md border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    Clique nos números do volante ao lado para montar sua aposta.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selected.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleToggleNumber(num)}
                        title={`Remover dezena ${pad2(num)}`}
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-md font-mono text-sm font-semibold tabular-nums border transition-colors cursor-pointer ${
                          isLf
                            ? 'bg-violet-700 text-white border-violet-800 hover:bg-violet-800'
                            : isQn
                            ? 'bg-blue-700 text-white border-blue-800 hover:bg-blue-800'
                            : 'bg-emerald-700 text-white border-emerald-800 hover:bg-emerald-800'
                        }`}
                      >
                        {pad2(num)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Live Metrics while picking */}
              {selected.length > 0 && (
                <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Soma atual</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {currentSum}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Ímpares / Pares</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {currentOdd}I / {currentEven}P
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Checklist</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {isComplete && liveAnalysis
                        ? `${liveAnalysis.criteriosAprovados}/${liveAnalysis.totalCriterios}`
                        : `Faltam ${Math.max(0, targetCount - selected.length)}`}
                    </div>
                  </div>
                </div>
              )}

              {/* Checklist de Ouro + Full Historical Preview when complete */}
              {isComplete && liveAnalysis && (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-slate-700 mb-2">
                      Auditoria do Checklist de Ouro
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {liveAnalysis.criterios.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-50 border border-slate-100"
                        >
                          <span className="text-slate-600 truncate">{c.label}</span>
                          <span
                            className={`font-mono font-semibold tabular-nums shrink-0 ${
                              c.aprovado ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {c.valor}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {historicalPreview && (
                    <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <Database className="h-3.5 w-3.5 text-slate-600" />
                          Prévia nos {historicalPreview.totalConcursosAvaliados.toLocaleString('pt-BR')} concursos
                        </span>
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {historicalPreview.taxaPremiacaoPct.toFixed(2).replace('.', ',')}% prêmio
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                        <div>
                          <div className="text-slate-500">Prêmios hist.</div>
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            {historicalPreview.totalPremiosHistoricos}x
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Melhor marca</div>
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            {historicalPreview.melhorAcerto} pts (#{historicalPreview.melhorConcurso})
                          </div>
                        </div>
                        {historicalPreview.ultimoConcurso ? (
                          <div>
                            <div className="text-slate-500">
                              Conc. #{historicalPreview.ultimoConcurso.concurso}
                            </div>
                            <div
                              className={`font-mono font-semibold tabular-nums ${
                                historicalPreview.ultimoConcurso.premiado
                                  ? 'text-emerald-700'
                                  : 'text-slate-900'
                              }`}
                            >
                              {historicalPreview.ultimoConcurso.acertos} pts
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="text-slate-500">Último conc.</div>
                            <div className="font-mono font-semibold text-slate-900 tabular-nums">
                              —
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Custom Label + Save Controls */}
          <div className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="manual-label"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Identificação da aposta (opcional)
              </label>
              <input
                id="manual-label"
                type="text"
                maxLength={70}
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Ex: Palpite da semana, Bolão família, Fixo..."
                className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {entryMode === 'volante' && (
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearAfterSave}
                  onChange={(e) => setClearAfterSave(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900"
                />
                Limpar o volante após salvar para montar o próximo jogo
              </label>
            )}

            {feedback && (
              <div
                className={`flex items-start gap-2.5 p-3 rounded-md border text-xs ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : feedback.type === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {entryMode === 'volante' ? (
              <button
                type="button"
                onClick={handleSaveSingleManual}
                disabled={!isComplete || alreadySaved}
                className={`w-full h-10 px-4 rounded-md text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isLf
                    ? 'bg-violet-700 hover:bg-violet-800'
                    : isQn
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                {alreadySaved
                  ? 'Combinação já salva nesta categoria'
                  : `Salvar Jogo em ${isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}`}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveBatchManual}
                disabled={
                  parsedBatchLines.filter((l) => l.valid && !l.duplicateInSaved).length === 0
                }
                className={`w-full h-10 px-4 rounded-md text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isLf
                    ? 'bg-violet-700 hover:bg-violet-800'
                    : isQn
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                Salvar Jogos Válidos na Categoria
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Saved Manual Games in Active Category */}
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Apostas Manuais Salvas · {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {manualCategoryGames.length}{' '}
              {manualCategoryGames.length === 1 ? 'aposta manual' : 'apostas manuais'} nesta categoria · Total salvo na modalidade: {categoryGames.length}
            </p>
          </div>
        </div>

        {manualCategoryGames.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Nenhuma aposta manual salva em {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'} ainda. Marque de {minDezenas} a {maxDezenas} dezenas acima e clique em Salvar.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {manualCategoryGames.map((game) => (
              <div
                key={game.id}
                className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/50"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">{game.estrategia}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {game.dezenas.length} dez. ({formatCurrencyBRL(getTicketCostBRL(loteria, game.dezenas.length))})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Soma {game.analise.soma} · {game.analise.impares}I/{game.analise.pares}P ·{' '}
                      {game.analise.criteriosAprovados}/{game.analise.totalCriterios} filtros
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {game.dezenas.map((n) => (
                      <span
                        key={n}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded font-mono text-xs font-semibold tabular-nums border ${
                          isLf
                            ? 'bg-violet-50 text-violet-900 border-violet-200'
                            : isQn
                            ? 'bg-blue-50 text-blue-900 border-blue-200'
                            : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                        }`}
                      >
                        {pad2(n)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyGame(game)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedId === game.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveGame(game.id)}
                    aria-label="Remover aposta manual"
                    className="p-1.5 text-slate-400 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
