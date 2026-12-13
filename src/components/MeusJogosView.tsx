import React, { useState } from 'react';
import { Copy, Check, Download, Trash2, PenLine } from 'lucide-react';
import { LotteryType } from '../data/lotteryStats';
import {
  formatCurrencyBRL,
  GeneratedGame,
  getLotteryExtraBounds,
  getTicketCostBRL,
  pad2,
} from '../utils/lotteryEngine';
import { GameHistoricalPerformance, GlobalSystemBenchmark } from '../utils/hitMissEngine';

interface MeusJogosViewProps {
  savedGames: GeneratedGame[];
  globalBenchmark?: GlobalSystemBenchmark;
  onRemoveGame: (id: string) => void;
  onClearAll: () => void;
  onAddManual?: () => void;
}

export const MeusJogosView: React.FC<MeusJogosViewProps> = ({
  savedGames,
  globalBenchmark,
  onRemoveGame,
  onClearAll,
  onAddManual,
}) => {
  const [filter, setFilter] = useState<'todas' | LotteryType>('todas');
  const [copiedAll, setCopiedAll] = useState(false);

  const visibleGames =
    filter === 'todas' ? savedGames : savedGames.filter((g) => g.loteria === filter);

  const totalCost = visibleGames.reduce(
    (sum, g) => sum + getTicketCostBRL(g.loteria, g.dezenas.length),
    0
  );

  const handleCopyAll = () => {
    const text = visibleGames
      .map(
        (g, idx) =>
          `${
            g.loteria === 'lotofacil'
              ? 'LOTOFÁCIL'
              : g.loteria === 'quina'
              ? 'QUINA'
              : 'MEGA-SENA'
          } #${pad2(idx + 1)}: ${g.dezenas.map(pad2).join(' - ')}`
      )
      .join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleExportCsv = () => {
    const header = 'Loteria;Estrategia;Dezenas;Soma;Pares;Impares;Criterios_Atendidos\n';
    const rows = visibleGames
      .map(
        (g) =>
          `${
            g.loteria === 'lotofacil'
              ? 'Lotofacil'
              : g.loteria === 'quina'
              ? 'Quina'
              : 'Mega-Sena'
          };${g.estrategia};"${g.dezenas
            .map(pad2)
            .join(' ')}";${g.analise.soma};${g.analise.pares};${g.analise.impares};${
            g.analise.criteriosAprovados
          }/${g.analise.totalCriterios}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lotoquant-jogos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setFilter('todas')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  filter === 'todas'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas ({savedGames.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('lotofacil')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  filter === 'lotofacil'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lotofácil ({savedGames.filter((g) => g.loteria === 'lotofacil').length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('quina')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  filter === 'quina'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Quina ({savedGames.filter((g) => g.loteria === 'quina').length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('megasena')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  filter === 'megasena'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mega-Sena ({savedGames.filter((g) => g.loteria === 'megasena').length})
              </button>
            </div>

            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Total estimado: {formatCurrencyBRL(totalCost)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onAddManual && (
              <button
                type="button"
                onClick={onAddManual}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PenLine className="h-3.5 w-3.5" />
                Nova Aposta Manual
              </button>
            )}
            {visibleGames.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copiados
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar lista
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpar tudo
                </button>
              </>
            )}
          </div>
        </div>

        {visibleGames.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-slate-500 space-y-3">
            <p>
              Nenhum jogo salvo ainda. Gere combinações no Gerador Inteligente, Fechamentos ou adicione manualmente.
            </p>
            {onAddManual && (
              <button
                type="button"
                onClick={onAddManual}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
              >
                <PenLine className="h-3.5 w-3.5" />
                Adicionar Jogo Manual
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                  <th className="py-2.5 px-4 font-medium">Modalidade</th>
                  <th className="py-2.5 px-4 font-medium">Dezenas</th>
                  <th className="py-2.5 px-4 font-medium">Estratégia</th>
                  <th className="py-2.5 px-4 font-medium text-right">Soma</th>
                  <th className="py-2.5 px-4 font-medium text-right">Checklist</th>
                  <th className="py-2.5 px-4 font-medium text-right">Histórico Geral</th>
                  <th className="py-2.5 px-4 font-medium text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleGames.map((g) => {
                  const perf: GameHistoricalPerformance | undefined = globalBenchmark
                    ? globalBenchmark[g.loteria].porJogo.find((p) => p.game.id === g.id)
                    : undefined;
                  const minBase = getLotteryExtraBounds(g.loteria).minDezenas;
                  const ticketCost = getTicketCostBRL(g.loteria, g.dezenas.length);
                  return (
                  <tr key={g.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          g.loteria === 'lotofacil'
                            ? 'text-violet-700'
                            : g.loteria === 'quina'
                            ? 'text-blue-700'
                            : 'text-emerald-700'
                        }
                      >
                        {g.loteria === 'lotofacil'
                          ? 'Lotofácil'
                          : g.loteria === 'quina'
                          ? 'Quina'
                          : 'Mega-Sena'}
                      </span>
                      {g.dezenas.length > minBase && (
                        <span className="font-mono font-normal text-slate-500 tabular-nums">
                          {' '}
                          · {g.dezenas.length} dez. · {formatCurrencyBRL(ticketCost)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm font-medium text-slate-900 tabular-nums">
                      {g.dezenas.map(pad2).join(' ')}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {g.estrategia}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                      {g.analise.soma}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-emerald-700 font-semibold">
                      {g.analise.criteriosAprovados}/{g.analise.totalCriterios}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {perf ? (
                        <span className="text-slate-700">
                          <span className="font-semibold text-emerald-700">
                            {perf.taxaPremiacaoPct.toFixed(1).replace('.', ',')}%
                          </span>{' '}
                          ({perf.melhorAcerto} pts)
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveGame(g.id)}
                        aria-label="Remover jogo"
                        className="p-1.5 text-slate-400 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
