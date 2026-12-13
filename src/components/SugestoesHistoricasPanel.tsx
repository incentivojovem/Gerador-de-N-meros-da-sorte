import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  History,
  PenLine,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { LotteryType } from '../data/lotteryStats';
import {
  HistoricalHitSuggestionItem,
  HistoricalHitSuggestionsResult,
  HistoricalSuggestionTierId,
} from '../utils/hitMissEngine';
import { pad2 } from '../utils/lotteryEngine';

interface SugestoesHistoricasPanelProps {
  suggestions: HistoricalHitSuggestionsResult;
  activeLoteria?: LotteryType;
  compact?: boolean;
  onOpenInManual?: (loteria: LotteryType, dezenas: number[], label: string) => void;
  onUseAnchorsInGenerator?: (loteria: LotteryType, dezenas: number[]) => void;
}

const MODALITY_LABELS: Record<LotteryType, string> = {
  lotofacil: 'Lotofácil',
  quina: 'Quina',
  megasena: 'Mega-Sena',
};

const MODALITY_STYLES: Record<
  LotteryType,
  { badge: string; ball: string }
> = {
  lotofacil: {
    badge: 'text-violet-700 bg-violet-50 border-violet-200',
    ball: 'bg-violet-50 text-violet-900 border-violet-200',
  },
  quina: {
    badge: 'text-blue-700 bg-blue-50 border-blue-200',
    ball: 'bg-blue-50 text-blue-900 border-blue-200',
  },
  megasena: {
    badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    ball: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
};

export const SugestoesHistoricasPanel: React.FC<SugestoesHistoricasPanelProps> = ({
  suggestions,
  activeLoteria,
  compact = false,
  onOpenInManual,
  onUseAnchorsInGenerator,
}) => {
  const [selectedTier, setSelectedTier] = useState<'todas' | HistoricalSuggestionTierId>('todas');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAllPerGroup, setShowAllPerGroup] = useState<Record<string, boolean>>({});

  const visibleGroups = useMemo(() => {
    const base =
      selectedTier === 'todas'
        ? suggestions.grupos
        : suggestions.grupos.filter((g) => g.id === selectedTier);

    if (compact && activeLoteria && selectedTier === 'todas') {
      if (activeLoteria === 'lotofacil') {
        return base.filter((g) => g.id === 'lotofacil');
      }
      if (activeLoteria === 'quina') {
        return base.filter((g) => g.id === 'quadra' || g.id === 'quina');
      }
      return base.filter((g) => g.id === 'sena' || g.id === 'quina' || g.id === 'quadra');
    }
    return base;
  }, [suggestions.grupos, selectedTier, compact, activeLoteria]);

  const handleCopy = (item: HistoricalHitSuggestionItem) => {
    const key = `${item.tierId}:${item.game.id}`;
    navigator.clipboard?.writeText(item.game.dezenas.map(pad2).join(' - '));
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const totalJogosAvaliadosGeral =
    suggestions.lotofacil.totalJogosAvaliados + suggestions.quadra.totalJogosAvaliados;

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-emerald-700 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900">
              Sugestões Históricas · Maiores Acertos (Quadra, Quina, Sena e Lotofácil)
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Seleção automática baseada em <strong className="text-slate-700">Melhor Marca</strong> e{' '}
            <strong className="text-slate-700">Último Conc.</strong> de cada categoria, mantendo os jogos mais premiados prontos para reutilização.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSelectedTier('todas')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
              selectedTier === 'todas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas ({suggestions.totalSugestoesHistoricas})
          </button>
          <button
            type="button"
            onClick={() => setSelectedTier('quadra')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
              selectedTier === 'quadra'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quadra ({suggestions.quadra.totalConfirmados})
          </button>
          <button
            type="button"
            onClick={() => setSelectedTier('quina')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
              selectedTier === 'quina'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quina ({suggestions.quina.totalConfirmados})
          </button>
          <button
            type="button"
            onClick={() => setSelectedTier('sena')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
              selectedTier === 'sena'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sena ({suggestions.sena.totalConfirmados})
          </button>
          <button
            type="button"
            onClick={() => setSelectedTier('lotofacil')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
              selectedTier === 'lotofacil'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lotofácil ({suggestions.lotofacil.totalConfirmados})
          </button>
        </div>
      </div>

      {/* Empty global state */}
      {totalJogosAvaliadosGeral === 0 ? (
        <div className="py-8 px-4 text-center rounded-md border border-dashed border-slate-200 bg-slate-50/60">
          <History className="h-6 w-6 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            Nenhum jogo salvo para extrair sugestões históricas ainda
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xl mx-auto">
            Gere jogos no Gerador Inteligente, Fechamentos ou adicione apostas no Gerador Manual nas categorias Lotofácil, Quina e Mega-Sena. O sistema exibirá automaticamente aqui os jogos com mais acertos de Quadra, Quina, Sena e Lotofácil.
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            visibleGroups.length > 1 ? 'xl:grid-cols-2' : ''
          } gap-5`}
        >
          {visibleGroups.map((group) => {
            const hasConfirmed = group.itens.length > 0;
            const sourceList = hasConfirmed ? group.itens : group.proximosCandidatos;
            const isExpanded = Boolean(showAllPerGroup[group.id]);
            const maxDefault = compact ? 2 : 4;
            const visibleItems = isExpanded ? sourceList : sourceList.slice(0, maxDefault);

            return (
              <div
                key={group.id}
                className="border border-slate-200 rounded-lg bg-slate-50/40 flex flex-col"
              >
                {/* Group Header */}
                <div className="px-4 py-3 border-b border-slate-200 bg-white rounded-t-lg flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-slate-700 shrink-0" />
                      <h4 className="text-sm font-bold text-slate-900">{group.titulo}</h4>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{group.subtitulo}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 border ${
                      hasConfirmed
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {hasConfirmed
                      ? `${group.totalConfirmados} ${
                          group.totalConfirmados === 1 ? 'jogo' : 'jogos'
                        }`
                      : `0/${group.totalJogosAvaliados}`}
                  </span>
                </div>

                {/* Group Body */}
                <div className="p-3.5 space-y-3 flex-1">
                  {!hasConfirmed && sourceList.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      Nenhum jogo avaliado nesta faixa ainda. Salve combinações na modalidade correspondente para ranquear.
                    </div>
                  ) : (
                    <>
                      {!hasConfirmed && sourceList.length > 0 && (
                        <div className="px-3 py-2 rounded bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900">
                          Nenhum jogo salvo cravou esta faixa exata ainda. Exibindo as maiores{' '}
                          <strong>Melhores Marcas</strong> e <strong>Último Conc.</strong> próximos:
                        </div>
                      )}

                      {visibleItems.map((item, idx) => {
                        const modStyle = MODALITY_STYLES[item.loteria];
                        const copyId = `${item.tierId}:${item.game.id}`;
                        const isCopied = copiedKey === copyId;

                        return (
                          <div
                            key={`${group.id}-${item.game.id}`}
                            className="bg-white border border-slate-200 rounded-md p-3.5 space-y-2.5"
                          >
                            {/* Top line: Rank + Modality + Strategy + Hit count */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                <span className="font-mono font-bold text-slate-400">
                                  #{pad2(idx + 1)}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${modStyle.badge}`}
                                >
                                  {MODALITY_LABELS[item.loteria]}
                                </span>
                                <span className="text-slate-600 truncate max-w-[180px]">
                                  {item.game.estrategia}
                                </span>
                              </div>

                              <span className="font-mono text-xs font-bold tabular-nums text-emerald-700">
                                {hasConfirmed
                                  ? item.tierId === 'lotofacil'
                                    ? `${item.melhorAcerto} pts · ${item.totalPremiosHistoricos}× prêmios`
                                    : `${item.quantidadeAcertosNaFaixa}× ${
                                        group.id === 'quadra'
                                          ? 'Quadra'
                                          : group.id === 'quina'
                                          ? 'Quina'
                                          : 'Sena'
                                      }`
                                  : item.tierLabel}
                              </span>
                            </div>

                            {/* Numbers */}
                            <div className="flex flex-wrap gap-1">
                              {item.game.dezenas.map((num) => (
                                <span
                                  key={num}
                                  className={`inline-flex items-center justify-center w-7 h-7 rounded border font-mono text-xs font-semibold tabular-nums ${modStyle.ball}`}
                                >
                                  {pad2(num)}
                                </span>
                              ))}
                            </div>

                            {/* Melhor Marca & Último Conc. Metrics */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                              <div>
                                <span className="text-slate-500 block">Melhor Marca</span>
                                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                  {item.melhorAcerto} pts (#{item.melhorConcurso})
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Último Conc.</span>
                                <span
                                  className={`font-mono font-semibold tabular-nums ${
                                    item.destaqueUltimoConcurso || item.ultimoConcurso?.premiado
                                      ? 'text-emerald-700'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {item.ultimoConcurso
                                    ? `${item.ultimoConcurso.acertos} pts (#${item.ultimoConcurso.concurso})`
                                    : '—'}
                                </span>
                              </div>
                              <div className="col-span-2 sm:col-span-1">
                                <span className="text-slate-500 block">Faixas / Premiação</span>
                                <span className="font-mono text-slate-700 tabular-nums">
                                  {item.taxaPremiacaoPct.toFixed(2).replace('.', ',')}% ·{' '}
                                  {item.faixasResumo}
                                </span>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => handleCopy(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                              >
                                {isCopied ? (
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
                              {onOpenInManual && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenInManual(
                                      item.loteria,
                                      item.game.dezenas,
                                      `Sugestão Histórica (${group.titulo.split(' ')[0]})`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                  <PenLine className="h-3 w-3" />
                                  Abrir no Manual
                                </button>
                              )}
                              {onUseAnchorsInGenerator && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUseAnchorsInGenerator(item.loteria, item.game.dezenas)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  <SlidersHorizontal className="h-3 w-3" />
                                  Usar no Gerador
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {sourceList.length > maxDefault && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowAllPerGroup((prev) => ({
                              ...prev,
                              [group.id]: !prev[group.id],
                            }))
                          }
                          className="w-full py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded transition-colors cursor-pointer"
                        >
                          {isExpanded
                            ? 'Mostrar menos'
                            : `Ver todos (${sourceList.length})`}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
