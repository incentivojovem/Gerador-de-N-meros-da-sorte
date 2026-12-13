import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  RotateCcw,
  Bookmark,
  Copy,
  Check,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  LOTOFACIL_META,
  LOTOFACIL_MENOS_SORTEADAS,
  LotteryType,
  MEGASENA_META,
  MEGASENA_MENOS_SORTEADAS,
  QUINA_META,
  QUINA_MENOS_SORTEADAS,
} from '../data/lotteryStats';
import {
  CustomSpreadsheetStats,
  DEFAULT_LOTOFACIL_FILTERS,
  DEFAULT_MEGASENA_FILTERS,
  DEFAULT_QUINA_FILTERS,
  formatCurrencyBRL,
  GeneratedGame,
  gerarJogosLotofacil,
  gerarJogosMegaSena,
  gerarJogosQuina,
  getLotteryExtraBounds,
  getTicketCombinationsCount,
  getTicketCostBRL,
  LotofacilFilterConfig,
  MegaSenaFilterConfig,
  pad2,
  QuinaFilterConfig,
} from '../utils/lotteryEngine';
import { VolanteClickMode, VolanteGrid } from './VolanteGrid';

interface GeradorViewProps {
  loteria: LotteryType;
  lfFilters: LotofacilFilterConfig;
  setLfFilters: React.Dispatch<React.SetStateAction<LotofacilFilterConfig>>;
  qnFilters: QuinaFilterConfig;
  setQnFilters: React.Dispatch<React.SetStateAction<QuinaFilterConfig>>;
  msFilters: MegaSenaFilterConfig;
  setMsFilters: React.Dispatch<React.SetStateAction<MegaSenaFilterConfig>>;
  planilhaStats: CustomSpreadsheetStats | null;
  adaptiveWeights?: Record<number, number> | null;
  savedGames: GeneratedGame[];
  onSaveGames: (games: GeneratedGame[], origem?: 'gerador' | 'fechamento') => void;
}

export const GeradorView: React.FC<GeradorViewProps> = ({
  loteria,
  lfFilters,
  setLfFilters,
  qnFilters,
  setQnFilters,
  msFilters,
  setMsFilters,
  planilhaStats,
  adaptiveWeights,
  savedGames,
  onSaveGames,
}) => {
  const { minDezenas, maxDezenas, universo } = getLotteryExtraBounds(loteria);
  const [clickMode, setClickMode] = useState<'fixa' | 'excluida' | 'anterior'>('fixa');
  const [quantidade, setQuantidade] = useState<number>(5);
  const [dezenasPorJogo, setDezenasPorJogo] = useState<number>(minDezenas);
  const [generated, setGenerated] = useState<GeneratedGame[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewGameId, setPreviewGameId] = useState<string | null>(null);

  useEffect(() => {
    setDezenasPorJogo(getLotteryExtraBounds(loteria).minDezenas);
    setGenerated([]);
    setAviso(null);
    setPreviewGameId(null);
  }, [loteria]);

  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const isMs = loteria === 'megasena';

  const currentFixed = isLf
    ? lfFilters.dezenasFixas
    : isQn
    ? qnFilters.dezenasFixas
    : msFilters.dezenasFixas;
  const currentExcluded = isLf
    ? lfFilters.dezenasExcluidas
    : isQn
    ? qnFilters.dezenasExcluidas
    : msFilters.dezenasExcluidas;
  const currentAnterior = isLf
    ? lfFilters.concursoAnterior
    : isQn
    ? qnFilters.concursoAnterior
    : msFilters.concursoAnterior;
  const currentPeso = isLf
    ? lfFilters.modoPeso
    : isQn
    ? qnFilters.modoPeso
    : msFilters.modoPeso;
  const savedKeys = new Set(savedGames.map((g) => `${g.loteria}:${g.dezenas.join('-')}`));

  const maxFixedAllowed = Math.max(1, dezenasPorJogo - 1);

  const handleToggleNumber = (num: number) => {
    if (isLf) {
      setLfFilters((prev) => {
        if (clickMode === 'fixa') {
          const exists = prev.dezenasFixas.includes(num);
          if (exists) {
            return { ...prev, dezenasFixas: prev.dezenasFixas.filter((n) => n !== num) };
          }
          if (prev.dezenasFixas.length >= maxFixedAllowed) return prev;
          return {
            ...prev,
            dezenasFixas: [...prev.dezenasFixas, num].sort((a, b) => a - b),
            dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num),
          };
        }
        if (clickMode === 'excluida') {
          const exists = prev.dezenasExcluidas.includes(num);
          if (exists) {
            return { ...prev, dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num) };
          }
          if (25 - prev.dezenasExcluidas.length <= dezenasPorJogo) return prev;
          return {
            ...prev,
            dezenasExcluidas: [...prev.dezenasExcluidas, num].sort((a, b) => a - b),
            dezenasFixas: prev.dezenasFixas.filter((n) => n !== num),
          };
        }
        const exists = prev.concursoAnterior.includes(num);
        if (exists) {
          return { ...prev, concursoAnterior: prev.concursoAnterior.filter((n) => n !== num) };
        }
        if (prev.concursoAnterior.length >= 15) return prev;
        return {
          ...prev,
          concursoAnterior: [...prev.concursoAnterior, num].sort((a, b) => a - b),
        };
      });
    } else if (isQn) {
      setQnFilters((prev) => {
        if (clickMode === 'fixa') {
          const exists = prev.dezenasFixas.includes(num);
          if (exists) {
            return { ...prev, dezenasFixas: prev.dezenasFixas.filter((n) => n !== num) };
          }
          if (prev.dezenasFixas.length >= maxFixedAllowed) return prev;
          return {
            ...prev,
            dezenasFixas: [...prev.dezenasFixas, num].sort((a, b) => a - b),
            dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num),
          };
        }
        if (clickMode === 'excluida') {
          const exists = prev.dezenasExcluidas.includes(num);
          if (exists) {
            return { ...prev, dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num) };
          }
          if (80 - prev.dezenasExcluidas.length <= dezenasPorJogo) return prev;
          return {
            ...prev,
            dezenasExcluidas: [...prev.dezenasExcluidas, num].sort((a, b) => a - b),
            dezenasFixas: prev.dezenasFixas.filter((n) => n !== num),
          };
        }
        const exists = prev.concursoAnterior.includes(num);
        if (exists) {
          return { ...prev, concursoAnterior: prev.concursoAnterior.filter((n) => n !== num) };
        }
        if (prev.concursoAnterior.length >= 5) return prev;
        return {
          ...prev,
          concursoAnterior: [...prev.concursoAnterior, num].sort((a, b) => a - b),
        };
      });
    } else {
      setMsFilters((prev) => {
        if (clickMode === 'fixa') {
          const exists = prev.dezenasFixas.includes(num);
          if (exists) {
            return { ...prev, dezenasFixas: prev.dezenasFixas.filter((n) => n !== num) };
          }
          if (prev.dezenasFixas.length >= maxFixedAllowed) return prev;
          return {
            ...prev,
            dezenasFixas: [...prev.dezenasFixas, num].sort((a, b) => a - b),
            dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num),
          };
        }
        if (clickMode === 'excluida') {
          const exists = prev.dezenasExcluidas.includes(num);
          if (exists) {
            return { ...prev, dezenasExcluidas: prev.dezenasExcluidas.filter((n) => n !== num) };
          }
          if (60 - prev.dezenasExcluidas.length <= dezenasPorJogo) return prev;
          return {
            ...prev,
            dezenasExcluidas: [...prev.dezenasExcluidas, num].sort((a, b) => a - b),
            dezenasFixas: prev.dezenasFixas.filter((n) => n !== num),
          };
        }
        const exists = prev.concursoAnterior.includes(num);
        if (exists) {
          return { ...prev, concursoAnterior: prev.concursoAnterior.filter((n) => n !== num) };
        }
        if (prev.concursoAnterior.length >= 6) return prev;
        return {
          ...prev,
          concursoAnterior: [...prev.concursoAnterior, num].sort((a, b) => a - b),
        };
      });
    }
  };

  const handleGenerate = () => {
    if (isLf) {
      const res = gerarJogosLotofacil(
        quantidade,
        lfFilters,
        planilhaStats,
        adaptiveWeights,
        dezenasPorJogo
      );
      setGenerated(res.jogos);
      setAviso(res.aviso ?? null);
      setPreviewGameId(res.jogos[0]?.id ?? null);
      if (res.jogos.length > 0) onSaveGames(res.jogos, 'gerador');
    } else if (isQn) {
      const res = gerarJogosQuina(
        quantidade,
        qnFilters,
        planilhaStats,
        adaptiveWeights,
        dezenasPorJogo
      );
      setGenerated(res.jogos);
      setAviso(res.aviso ?? null);
      setPreviewGameId(res.jogos[0]?.id ?? null);
      if (res.jogos.length > 0) onSaveGames(res.jogos, 'gerador');
    } else {
      const res = gerarJogosMegaSena(
        quantidade,
        msFilters,
        planilhaStats,
        adaptiveWeights,
        dezenasPorJogo
      );
      setGenerated(res.jogos);
      setAviso(res.aviso ?? null);
      setPreviewGameId(res.jogos[0]?.id ?? null);
      if (res.jogos.length > 0) onSaveGames(res.jogos, 'gerador');
    }
  };

  const handleResetFilters = () => {
    if (isLf) {
      setLfFilters({
        ...DEFAULT_LOTOFACIL_FILTERS,
        concursoAnterior:
          planilhaStats?.loteria === 'lotofacil' && planilhaStats.ultimoConcurso
            ? planilhaStats.ultimoConcurso.dezenas
            : [...LOTOFACIL_META.concursoExemploAnterior],
      });
    } else if (isQn) {
      setQnFilters({
        ...DEFAULT_QUINA_FILTERS,
        concursoAnterior:
          planilhaStats?.loteria === 'quina' && planilhaStats.ultimoConcurso
            ? planilhaStats.ultimoConcurso.dezenas
            : [...QUINA_META.concursoExemploAnterior],
      });
    } else {
      setMsFilters({
        ...DEFAULT_MEGASENA_FILTERS,
        concursoAnterior:
          planilhaStats?.loteria === 'megasena' && planilhaStats.ultimoConcurso
            ? planilhaStats.ultimoConcurso.dezenas
            : [...MEGASENA_META.concursoExemploAnterior],
      });
    }
    setAviso(null);
  };

  const handleExcludeLeastDrawn = () => {
    if (isLf) {
      const least = LOTOFACIL_MENOS_SORTEADAS.map((d) => d.dezena);
      setLfFilters((prev) => ({
        ...prev,
        dezenasExcluidas: Array.from(new Set([...prev.dezenasExcluidas, ...least])).sort((a, b) => a - b),
        dezenasFixas: prev.dezenasFixas.filter((n) => !least.includes(n)),
      }));
    } else if (isQn) {
      const least = QUINA_MENOS_SORTEADAS.map((d) => d.dezena);
      setQnFilters((prev) => ({
        ...prev,
        dezenasExcluidas: Array.from(new Set([...prev.dezenasExcluidas, ...least])).sort((a, b) => a - b),
        dezenasFixas: prev.dezenasFixas.filter((n) => !least.includes(n)),
      }));
    } else {
      const least = MEGASENA_MENOS_SORTEADAS.map((d) => d.dezena);
      setMsFilters((prev) => ({
        ...prev,
        dezenasExcluidas: Array.from(new Set([...prev.dezenasExcluidas, ...least])).sort((a, b) => a - b),
        dezenasFixas: prev.dezenasFixas.filter((n) => !least.includes(n)),
      }));
    }
  };

  const handleCopyGame = (game: GeneratedGame) => {
    const line = game.dezenas.map(pad2).join(' - ');
    navigator.clipboard?.writeText(line);
    setCopiedId(game.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const custoTotal = generated.reduce(
    (sum, g) => sum + getTicketCostBRL(loteria, g.dezenas.length),
    0
  );
  const unitCostPreview = getTicketCostBRL(loteria, dezenasPorJogo);
  const combPreview = getTicketCombinationsCount(loteria, dezenasPorJogo);
  const dezenasOptions = Array.from(
    { length: maxDezenas - minDezenas + 1 },
    (_, i) => minDezenas + i
  );
  void universo;

  const previewGame = generated.find((g) => g.id === previewGameId) ?? null;

  return (
    <div className="space-y-8">
      {/* Main 2-column workspace: Volante + Checklist de Ouro Filters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Volante */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Volante Estratégico ·{' '}
                {isLf ? 'Lotofácil (5×5)' : isQn ? 'Quina (8×10)' : 'Mega-Sena (6×10)'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Trave dezenas fixas, exclua dezenas frias ou ajuste o concurso anterior para o filtro de repetição.
              </p>
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-md"
              role="tablist"
              aria-label="Modo de edição do volante"
            >
              <button
                type="button"
                onClick={() => setClickMode('fixa')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  clickMode === 'fixa'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Fixar ({currentFixed.length})
              </button>
              <button
                type="button"
                onClick={() => setClickMode('excluida')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  clickMode === 'excluida'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Excluir ({currentExcluded.length})
              </button>
              <button
                type="button"
                onClick={() => setClickMode('anterior')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  clickMode === 'anterior'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Último Sorteio ({currentAnterior.length})
              </button>
            </div>
          </div>

          <div className="mt-5">
            <VolanteGrid
              loteria={loteria}
              selectedPrimary={currentFixed}
              excluded={currentExcluded}
              concursoAnterior={currentAnterior}
              clickMode={clickMode as VolanteClickMode}
              onToggleNumber={handleToggleNumber}
            />
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 font-mono tabular-nums">
              {currentFixed.length > 0 && (
                <span className="mr-4">
                  Fixas: {currentFixed.map(pad2).join(', ')}
                </span>
              )}
              {currentExcluded.length > 0 && (
                <span>
                  Excluídas: {currentExcluded.map(pad2).join(', ')}
                </span>
              )}
              {currentFixed.length === 0 && currentExcluded.length === 0 && (
                <span className="font-sans text-slate-500">
                  Nenhuma dezena fixa ou excluída — todas disponíveis para filtragem combinatória.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExcludeLeastDrawn}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Excluir menos sorteadas ({isLf ? '16, 08' : isQn ? '47, 03, 48' : '26, 21, 55'})
              </button>
              {(currentFixed.length > 0 || currentExcluded.length > 0) && (
                <button
                  type="button"
                  onClick={() =>
                    isLf
                      ? setLfFilters((p) => ({ ...p, dezenasFixas: [], dezenasExcluidas: [] }))
                      : isQn
                      ? setQnFilters((p) => ({ ...p, dezenasFixas: [], dezenasExcluidas: [] }))
                      : setMsFilters((p) => ({ ...p, dezenasFixas: [], dezenasExcluidas: [] }))
                  }
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Limpar marcações
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Checklist de Ouro Filters */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-700" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900">Checklist de Ouro</h2>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar padrão
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {/* Weighting Mode */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Ponderação Estatística
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() =>
                    isLf
                      ? setLfFilters((p) => ({ ...p, modoPeso: 'equilibrado' }))
                      : isQn
                      ? setQnFilters((p) => ({ ...p, modoPeso: 'equilibrado' }))
                      : setMsFilters((p) => ({ ...p, modoPeso: 'equilibrado' }))
                  }
                  className={`py-1.5 px-2 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    currentPeso === 'equilibrado'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Equilibrado
                </button>
                <button
                  type="button"
                  onClick={() =>
                    isLf
                      ? setLfFilters((p) => ({ ...p, modoPeso: 'frequentes' }))
                      : isQn
                      ? setQnFilters((p) => ({ ...p, modoPeso: 'frequentes' }))
                      : setMsFilters((p) => ({ ...p, modoPeso: 'frequentes' }))
                  }
                  className={`py-1.5 px-2 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    currentPeso === 'frequentes'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Top 10 Caixa
                </button>
                <button
                  type="button"
                  disabled={!planilhaStats || planilhaStats.loteria !== loteria}
                  onClick={() =>
                    isLf
                      ? setLfFilters((p) => ({ ...p, modoPeso: 'planilha' }))
                      : isQn
                      ? setQnFilters((p) => ({ ...p, modoPeso: 'planilha' }))
                      : setMsFilters((p) => ({ ...p, modoPeso: 'planilha' }))
                  }
                  title={
                    planilhaStats && planilhaStats.loteria === loteria
                      ? 'Usar frequências da planilha importada'
                      : 'Importe uma planilha na aba Planilha e Conferidor'
                  }
                  className={`py-1.5 px-2 text-xs font-medium rounded whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    currentPeso === 'planilha'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Planilha
                </button>
                <button
                  type="button"
                  disabled={!adaptiveWeights}
                  onClick={() =>
                    isLf
                      ? setLfFilters((p) => ({ ...p, modoPeso: 'adaptativo' }))
                      : isQn
                      ? setQnFilters((p) => ({ ...p, modoPeso: 'adaptativo' }))
                      : setMsFilters((p) => ({ ...p, modoPeso: 'adaptativo' }))
                  }
                  title="Usa o aprendizado dos seus erros, acertos e omissões reais"
                  className={`py-1.5 px-2 text-xs font-medium rounded whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    currentPeso === 'adaptativo'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Erros/Acertos
                </button>
              </div>
            </div>

            {isLf ? (
              <div className="space-y-3 text-sm">
                <RangeControl
                  label="Dezenas Ímpares"
                  hint="Ideal: 7 a 9 (~80%)"
                  minVal={lfFilters.imparesMin}
                  maxVal={lfFilters.imparesMax}
                  absMin={4}
                  absMax={12}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, imparesMin: a, imparesMax: b }))}
                />
                <RangeControl
                  label="Repetidas do Anterior"
                  hint="Ideal: 8 a 10 (~80%)"
                  minVal={lfFilters.repetidasMin}
                  maxVal={lfFilters.repetidasMax}
                  absMin={5}
                  absMax={13}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, repetidasMin: a, repetidasMax: b }))}
                />
                <RangeControl
                  label="Dezenas na Moldura"
                  hint="Ideal: 9 a 11 (~78%)"
                  minVal={lfFilters.molduraMin}
                  maxVal={lfFilters.molduraMax}
                  absMin={6}
                  absMax={14}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, molduraMin: a, molduraMax: b }))}
                />
                <RangeControl
                  label="Soma das 15 Dezenas"
                  hint="Ideal: 171 a 220"
                  minVal={lfFilters.somaMin}
                  maxVal={lfFilters.somaMax}
                  absMin={135}
                  absMax={255}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, somaMin: a, somaMax: b }))}
                />
                <RangeControl
                  label="Números Primos"
                  hint="Ideal: 4 a 6"
                  minVal={lfFilters.primosMin}
                  maxVal={lfFilters.primosMax}
                  absMin={1}
                  absMax={9}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, primosMin: a, primosMax: b }))}
                />
                <RangeControl
                  label="Sequência Fibonacci"
                  hint="Ideal: 3 a 5"
                  minVal={lfFilters.fibonacciMin}
                  maxVal={lfFilters.fibonacciMax}
                  absMin={1}
                  absMax={7}
                  onChange={(a, b) => setLfFilters((p) => ({ ...p, fibonacciMin: a, fibonacciMax: b }))}
                />
              </div>
            ) : isQn ? (
              <div className="space-y-3 text-sm">
                <RangeControl
                  label="Dezenas Ímpares"
                  hint="Ideal: 2 a 3 (>65%)"
                  minVal={qnFilters.imparesMin}
                  maxVal={qnFilters.imparesMax}
                  absMin={0}
                  absMax={5}
                  onChange={(a, b) => setQnFilters((p) => ({ ...p, imparesMin: a, imparesMax: b }))}
                />
                <RangeControl
                  label="Soma das 5 Dezenas"
                  hint="Ideal: 140 a 265 (média 202,5)"
                  minVal={qnFilters.somaMin}
                  maxVal={qnFilters.somaMax}
                  absMin={50}
                  absMax={360}
                  onChange={(a, b) => setQnFilters((p) => ({ ...p, somaMin: a, somaMax: b }))}
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Máx. repetidas anterior
                    </label>
                    <select
                      value={qnFilters.repetidasMax}
                      onChange={(e) =>
                        setQnFilters((p) => ({ ...p, repetidasMax: Number(e.target.value) }))
                      }
                      className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                    >
                      <option value={0}>0 (72,1% dos sorteios)</option>
                      <option value={1}>Até 1 (97,1% acumulado)</option>
                      <option value={2}>Até 2</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mín. dezenas &gt; 31
                    </label>
                    <select
                      value={qnFilters.minAcima31}
                      onChange={(e) =>
                        setQnFilters((p) => ({ ...p, minAcima31: Number(e.target.value) }))
                      }
                      className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                    >
                      <option value={1}>Pelo menos 1</option>
                      <option value={2}>Pelo menos 2 (Ideal)</option>
                      <option value={3}>Pelo menos 3</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dispersão nos 4 quadrantes (8×10)
                  </label>
                  <select
                    value={qnFilters.minQuadrantes}
                    onChange={(e) =>
                      setQnFilters((p) => ({ ...p, minQuadrantes: Number(e.target.value) }))
                    }
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono text-slate-900"
                  >
                    <option value={2}>Mínimo 2 quadrantes</option>
                    <option value={3}>Mínimo 3 quadrantes (Recomendado)</option>
                    <option value={4}>Todos os 4 quadrantes</option>
                  </select>
                </div>

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qnFilters.evitarLinhasESequencias}
                    onChange={(e) =>
                      setQnFilters((p) => ({ ...p, evitarLinhasESequencias: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    Evitar sequências (ex: 12-13-14) e linhas retas/diagonais no volante
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qnFilters.priorizarDuplaRecordista}
                    onChange={(e) =>
                      setQnFilters((p) => ({ ...p, priorizarDuplaRecordista: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    Incluir dupla recordista <span className="font-mono font-medium">09-24</span> (39 ocorrências) em parte dos jogos
                  </span>
                </label>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <RangeControl
                  label="Dezenas Ímpares"
                  hint="Ideal: 2 a 4 (~81,4%)"
                  minVal={msFilters.imparesMin}
                  maxVal={msFilters.imparesMax}
                  absMin={0}
                  absMax={6}
                  onChange={(a, b) => setMsFilters((p) => ({ ...p, imparesMin: a, imparesMax: b }))}
                />
                <RangeControl
                  label="Soma das 6 Dezenas"
                  hint="Ideal: 130 a 236 (média 183)"
                  minVal={msFilters.somaMin}
                  maxVal={msFilters.somaMax}
                  absMin={40}
                  absMax={320}
                  onChange={(a, b) => setMsFilters((p) => ({ ...p, somaMin: a, somaMax: b }))}
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Máx. repetidas anterior
                    </label>
                    <select
                      value={msFilters.repetidasMax}
                      onChange={(e) =>
                        setMsFilters((p) => ({ ...p, repetidasMax: Number(e.target.value) }))
                      }
                      className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                    >
                      <option value={0}>0 (~51,8% dos sorteios)</option>
                      <option value={1}>Até 1 (~90,7% acumulado)</option>
                      <option value={2}>Até 2</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mín. dezenas &gt; 31
                    </label>
                    <select
                      value={msFilters.minAcima31}
                      onChange={(e) =>
                        setMsFilters((p) => ({ ...p, minAcima31: Number(e.target.value) }))
                      }
                      className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900"
                    >
                      <option value={1}>Pelo menos 1</option>
                      <option value={2}>Pelo menos 2 (Ideal)</option>
                      <option value={3}>Pelo menos 3</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dispersão nos 4 quadrantes (6×10)
                  </label>
                  <select
                    value={msFilters.minQuadrantes}
                    onChange={(e) =>
                      setMsFilters((p) => ({ ...p, minQuadrantes: Number(e.target.value) }))
                    }
                    className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono text-slate-900"
                  >
                    <option value={2}>Mínimo 2 quadrantes</option>
                    <option value={3}>Mínimo 3 quadrantes (Recomendado)</option>
                    <option value={4}>Todos os 4 quadrantes</option>
                  </select>
                </div>

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={msFilters.evitarLinhasESequencias}
                    onChange={(e) =>
                      setMsFilters((p) => ({ ...p, evitarLinhasESequencias: e.target.checked }))
                    }
                    className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    Evitar sequências (ex: 04-05-06) e linhas retas/diagonais no volante 6×10
                  </span>
                </label>
              </div>
            )}

            {/* Extra Dezenas & Action Bar */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label htmlFor="dezenas-por-jogo" className="block text-xs font-medium text-slate-800">
                    Dezenas por jogo (Extras)
                  </label>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {combPreview.toLocaleString('pt-BR')}{' '}
                    {combPreview === 1 ? 'aposta' : 'apostas'} · {formatCurrencyBRL(unitCostPreview)}/jogo
                  </div>
                </div>
                <select
                  id="dezenas-por-jogo"
                  value={dezenasPorJogo}
                  onChange={(e) => {
                    const nextSize = Number(e.target.value);
                    setDezenasPorJogo(nextSize);
                    // Trim excluded if universe - excluded < nextSize
                    if (isLf) {
                      setLfFilters((p) => ({
                        ...p,
                        dezenasExcluidas:
                          25 - p.dezenasExcluidas.length < nextSize
                            ? p.dezenasExcluidas.slice(0, Math.max(0, 25 - nextSize))
                            : p.dezenasExcluidas,
                      }));
                    } else if (isQn) {
                      setQnFilters((p) => ({
                        ...p,
                        dezenasExcluidas:
                          80 - p.dezenasExcluidas.length < nextSize
                            ? p.dezenasExcluidas.slice(0, Math.max(0, 80 - nextSize))
                            : p.dezenasExcluidas,
                      }));
                    } else {
                      setMsFilters((p) => ({
                        ...p,
                        dezenasExcluidas:
                          60 - p.dezenasExcluidas.length < nextSize
                            ? p.dezenasExcluidas.slice(0, Math.max(0, 60 - nextSize))
                            : p.dezenasExcluidas,
                      }));
                    }
                  }}
                  className="h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-900 shrink-0"
                >
                  {dezenasOptions.map((n) => (
                    <option key={n} value={n}>
                      {n} dezenas {n === minDezenas ? '(Simples)' : `(+${n - minDezenas} extra)`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <div>
                  <label htmlFor="qtd-jogos" className="sr-only">
                    Quantidade de jogos
                  </label>
                  <select
                    id="qtd-jogos"
                    value={quantidade}
                    onChange={(e) => setQuantidade(Number(e.target.value))}
                    className="h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900"
                  >
                    <option value={1}>1 jogo</option>
                    <option value={3}>3 jogos</option>
                    <option value={5}>5 jogos</option>
                    <option value={10}>10 jogos</option>
                    <option value={15}>15 jogos</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleGenerate}
                  className={`flex-1 h-10 px-4 rounded-md text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isLf
                      ? 'bg-violet-700 hover:bg-violet-800'
                      : isQn
                      ? 'bg-blue-700 hover:bg-blue-800'
                      : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  Gerar {dezenasPorJogo > minDezenas ? `Jogos de ${dezenasPorJogo} Dez.` : 'Jogos Filtrados'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Generated Output Section */}
      {aviso && (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>{aviso}</p>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Combinações Geradas
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {generated.length > 0
                ? `${generated.length} ${generated.length === 1 ? 'jogo' : 'jogos'} · Custo estimado: ${formatCurrencyBRL(
                    custoTotal
                  )}`
                : 'Configure os filtros acima e clique em Gerar Jogos Filtrados.'}
            </p>
          </div>

          {generated.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSaveGames(generated)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-3.5 w-3.5" />
                Salvar todos nos Meus Jogos
              </button>
              <button
                type="button"
                onClick={() => {
                  setGenerated([]);
                  setPreviewGameId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar
              </button>
            </div>
          )}
        </div>

        {generated.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Nenhum jogo gerado nesta sessão ainda. Use o volante e o Checklist de Ouro acima para criar combinações alinhadas aos padrões históricos da{' '}
              {isLf ? 'Lotofácil (3.845 concursos)' : isQn ? 'Quina (7.177 concursos)' : 'Mega-Sena (60 dezenas)'}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* List of Generated Games */}
            <div className="lg:col-span-8 divide-y divide-slate-200">
              {generated.map((game, index) => {
                const key = `${game.loteria}:${game.dezenas.join('-')}`;
                const isSaved = savedKeys.has(key);
                const isPreview = previewGameId === game.id;
                const allOk = game.analise.criteriosAprovados === game.analise.totalCriterios;

                return (
                  <div
                    key={game.id}
                    className={`p-5 transition-colors ${
                      isPreview ? 'bg-slate-50/80' : 'hover:bg-slate-50/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900">
                          Jogo #{pad2(index + 1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-700">
                          {game.dezenas.length} dez. ({formatCurrencyBRL(getTicketCostBRL(loteria, game.dezenas.length))})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{game.estrategia}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            allOk ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {allOk ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          {game.analise.criteriosAprovados}/{game.analise.totalCriterios} filtros
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewGameId(game.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                            isPreview
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Eye className="h-3 w-3" />
                          Ver no volante
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyGame(game)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          {copiedId === game.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-700" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copiar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isSaved}
                          onClick={() => onSaveGames([game])}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Bookmark className="h-3 w-3" />
                          {isSaved ? 'Salvo' : 'Salvar'}
                        </button>
                      </div>
                    </div>

                    {/* Numbers */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {game.dezenas.map((num) => (
                        <span
                          key={num}
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-md font-mono text-sm font-semibold tabular-nums border ${
                            isLf
                              ? 'bg-violet-50 text-violet-900 border-violet-200'
                              : isQn
                              ? 'bg-blue-50 text-blue-900 border-blue-200'
                              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          }`}
                        >
                          {pad2(num)}
                        </span>
                      ))}
                    </div>

                    {/* Exact mathematical audit */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2 border-t border-slate-100">
                      {game.analise.criterios.map((c) => (
                        <div key={c.id} className="text-xs">
                          <div className="text-slate-500 truncate">{c.label}</div>
                          <div
                            className={`font-mono font-medium tabular-nums ${
                              c.aprovado ? 'text-slate-900' : 'text-amber-700'
                            }`}
                          >
                            {c.valor}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Live Volante Spatial Preview */}
            <div className="lg:col-span-4 p-5 bg-slate-50/50">
              {previewGame ? (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Mapa Espacial do Bilhete
                    </h4>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      Soma {previewGame.analise.soma}
                    </span>
                  </div>
                  <VolanteGrid
                    loteria={loteria}
                    selectedPrimary={previewGame.dezenas}
                    concursoAnterior={currentAnterior}
                    clickMode="readonly"
                    compact
                  />
                  <div className="mt-4 space-y-1.5 pt-3 border-t border-slate-200 text-xs">
                    {previewGame.analise.criterios.map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-2">
                        <span className="text-slate-600">{c.label}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {c.valor}{' '}
                          <span className="text-slate-400 font-sans">({c.faixaIdeal})</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Clique em &ldquo;Ver no volante&rdquo; em qualquer jogo para inspecionar sua distribuição espacial.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

interface RangeControlProps {
  label: string;
  hint: string;
  minVal: number;
  maxVal: number;
  absMin: number;
  absMax: number;
  onChange: (min: number, max: number) => void;
}

const RangeControl: React.FC<RangeControlProps> = ({
  label,
  hint,
  minVal,
  maxVal,
  absMin,
  absMax,
  onChange,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-800">{label}</div>
        <div className="text-[11px] text-slate-500">{hint}</div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          type="number"
          aria-label={`${label} mínimo`}
          min={absMin}
          max={maxVal}
          value={minVal}
          onChange={(e) => {
            const v = Math.max(absMin, Math.min(maxVal, Number(e.target.value)));
            onChange(v, maxVal);
          }}
          className="w-16 h-8 px-2 text-center font-mono text-xs tabular-nums rounded border border-slate-200 bg-white text-slate-900"
        />
        <span className="text-xs text-slate-400">a</span>
        <input
          type="number"
          aria-label={`${label} máximo`}
          min={minVal}
          max={absMax}
          value={maxVal}
          onChange={(e) => {
            const v = Math.min(absMax, Math.max(minVal, Number(e.target.value)));
            onChange(minVal, v);
          }}
          className="w-16 h-8 px-2 text-center font-mono text-xs tabular-nums rounded border border-slate-200 bg-white text-slate-900"
        />
      </div>
    </div>
  );
};
