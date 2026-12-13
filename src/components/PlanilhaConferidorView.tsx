import React, { useState, useEffect } from 'react';
import {
  Upload,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  Trash2,
  ClipboardCheck,
} from 'lucide-react';
import {
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_TOP10,
  QUINA_TOP10,
} from '../data/lotteryStats';
import {
  CustomSpreadsheetStats,
  GeneratedGame,
  pad2,
  parsePlanilhaSorteios,
} from '../utils/lotteryEngine';

interface PlanilhaConferidorViewProps {
  loteria: LotteryType;
  planilhaStats: CustomSpreadsheetStats | null;
  onUpdatePlanilha: (stats: CustomSpreadsheetStats | null) => void;
  onApplyUltimoConcurso: (dezenas: number[]) => void;
  savedGames: GeneratedGame[];
}

const SAMPLE_LOTOFACIL_CSV = `3845;03/12/2026;01;03;04;06;09;10;11;13;14;17;19;20;22;24;25
3844;01/12/2026;02;03;05;07;10;11;12;14;15;18;20;21;23;24;25
3843;29/11/2026;01;04;05;06;08;10;13;14;16;17;19;20;22;23;25
3842;27/11/2026;01;02;04;07;09;10;11;13;15;18;19;20;21;24;25
3841;25/11/2026;02;03;04;06;08;11;12;13;14;16;17;20;22;24;25
3840;23/11/2026;01;03;05;07;09;10;11;14;15;18;19;21;23;24;25
3839;21/11/2026;01;04;05;06;10;11;12;13;14;17;18;20;22;23;24
3838;19/11/2026;02;03;04;07;09;10;13;15;16;18;19;20;21;24;25
3837;17/11/2026;01;02;05;06;08;10;11;13;14;17;19;20;22;23;25
3836;15/11/2026;01;03;04;07;09;11;12;14;15;16;18;20;21;24;25`;

const SAMPLE_QUINA_CSV = `7177;03/12/2026;07;19;34;52;68
7176;01/12/2026;04;16;29;44;61
7175;29/11/2026;05;24;38;49;72
7174;27/11/2026;09;24;31;53;77
7173;25/11/2026;04;12;26;45;63
7172;23/11/2026;08;21;37;52;70
7171;21/11/2026;05;16;29;44;58
7170;19/11/2026;04;18;31;49;66
7169;17/11/2026;09;26;41;53;75
7168;15/11/2026;02;15;33;52;64`;

const SAMPLE_MEGASENA_CSV = `2980;05/12/2026;05;10;27;37;43;53
2979;03/12/2026;04;14;23;33;48;58
2978;30/11/2026;08;17;30;38;46;54
2977;28/11/2026;05;12;24;37;49;57
2976;26/11/2026;03;10;19;33;43;52
2975;23/11/2026;07;16;27;35;44;59
2974;21/11/2026;02;10;22;38;45;53
2973;19/11/2026;06;17;29;34;41;56
2972;16/11/2026;05;11;27;36;43;60
2971;14/11/2026;09;18;30;37;47;53`;

export const PlanilhaConferidorView: React.FC<PlanilhaConferidorViewProps> = ({
  loteria,
  planilhaStats,
  onUpdatePlanilha,
  onApplyUltimoConcurso,
  savedGames,
}) => {
  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const [rawText, setRawText] = useState<string>('');
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const [manualDrawInput, setManualDrawInput] = useState<string>('');
  const [appliedMsg, setAppliedMsg] = useState<boolean>(false);

  useEffect(() => {
    setRawText('');
    setParseMessage(null);
    setManualDrawInput('');
    setAppliedMsg(false);
  }, [loteria]);

  const activeStats = planilhaStats && planilhaStats.loteria === loteria ? planilhaStats : null;
  const officialTopSet = new Set(
    (isLf ? LOTOFACIL_TOP10 : isQn ? QUINA_TOP10 : MEGASENA_TOP10).map((d) => d.dezena)
  );

  const handleParse = (text: string) => {
    const parsed = parsePlanilhaSorteios(text, loteria);
    if (parsed.totalConcursos === 0) {
      setParseMessage(
        `Nenhum concurso válido encontrado para ${
          isLf
            ? 'Lotofácil (15 dezenas de 01 a 25)'
            : isQn
            ? 'Quina (5 dezenas de 01 a 80)'
            : 'Mega-Sena (6 dezenas de 01 a 60)'
        }. Verifique o formato das linhas.`
      );
      return;
    }
    onUpdatePlanilha(parsed);
    setParseMessage(
      `${parsed.totalConcursos} concursos importados com sucesso. Último concurso identificado: ${
        parsed.ultimoConcurso?.concurso ? `#${parsed.ultimoConcurso.concurso}` : 'linha mais recente'
      }.`
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawText(content);
      handleParse(content);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleLoadSample = () => {
    const sample = isLf
      ? SAMPLE_LOTOFACIL_CSV
      : isQn
      ? SAMPLE_QUINA_CSV
      : SAMPLE_MEGASENA_CSV;
    setRawText(sample);
    handleParse(sample);
  };

  const handleApplyLastDraw = () => {
    if (!activeStats?.ultimoConcurso) return;
    onApplyUltimoConcurso(activeStats.ultimoConcurso.dezenas);
    setAppliedMsg(true);
    setTimeout(() => setAppliedMsg(false), 2500);
  };

  // Frequency & Delay sorted tables from uploaded spreadsheet
  const freqRanking = React.useMemo(() => {
    if (!activeStats) return [];
    const maxN = isLf ? 25 : isQn ? 80 : 60;
    return Array.from({ length: maxN }, (_, i) => i + 1)
      .map((n) => ({
        dezena: n,
        aparicoes: activeStats.frequencias[n] ?? 0,
        atraso: activeStats.atrasos[n] ?? 0,
        isOfficialTop10: officialTopSet.has(n),
      }))
      .sort((a, b) => b.aparicoes - a.aparicoes || a.atraso - b.atraso);
  }, [activeStats, isLf, isQn]);

  const delayRanking = React.useMemo(() => {
    return [...freqRanking].sort((a, b) => b.atraso - a.atraso || a.aparicoes - b.aparicoes);
  }, [freqRanking]);

  // Checker: check saved games of current lottery against manualDrawInput OR all imported draws
  const filteredSaved = savedGames.filter((g) => g.loteria === loteria);

  const manualDrawNums = React.useMemo(() => {
    const maxN = isLf ? 25 : isQn ? 80 : 60;
    const targetLen = isLf ? 15 : isQn ? 5 : 6;
    const nums = manualDrawInput
      .split(/[\s,;.-]+/)
      .map((t) => parseInt(t, 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= maxN);
    const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
    return unique.length === targetLen ? unique : null;
  }, [manualDrawInput, isLf, isQn]);

  return (
    <div className="space-y-6">
      {/* Import Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Importar Planilha de Concursos ({isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Envie um arquivo CSV/TXT ou cole os resultados da Caixa (separados por ponto-e-vírgula, vírgula ou espaço) para cruzar com o estudo histórico.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Carregar amostra (10 concursos)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer transition-colors">
              <Upload className="h-3.5 w-3.5" />
              Selecionar arquivo (.CSV / .TXT)
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            {activeStats && (
              <button
                type="button"
                onClick={() => {
                  onUpdatePlanilha(null);
                  setRawText('');
                  setParseMessage(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover planilha
              </button>
            )}
          </div>

          <div>
            <label htmlFor="csv-textarea" className="sr-only">
              Cole os resultados dos concursos
            </label>
            <textarea
              id="csv-textarea"
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                isLf
                  ? 'Exemplo: 3845;03/12/2026;01;03;04;06;09;10;11;13;14;17;19;20;22;24;25'
                  : isQn
                  ? 'Exemplo: 7177;03/12/2026;07;19;34;52;68'
                  : 'Exemplo: 2980;05/12/2026;05;10;27;37;43;53'
              }
              className="w-full p-3 rounded-md border border-slate-200 bg-slate-50 font-mono text-xs text-slate-800 focus:outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={() => handleParse(rawText)}
              className={`px-4 py-2 rounded-md text-xs font-semibold text-white transition-colors disabled:opacity-45 cursor-pointer ${
                isLf
                  ? 'bg-violet-700 hover:bg-violet-800'
                  : isQn
                  ? 'bg-blue-700 hover:bg-blue-800'
                  : 'bg-emerald-700 hover:bg-emerald-800'
              }`}
            >
              Analisar e Cruzar Dados
            </button>

            {parseMessage && (
              <span className="text-xs text-slate-600">{parseMessage}</span>
            )}
          </div>
        </section>

        {/* Cross-Analysis Summary */}
        <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <FileSpreadsheet className="h-4 w-4 text-slate-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              Cruzamento com o Estudo Histórico
            </h2>
          </div>

          {!activeStats ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Importe ou cole uma planilha à esquerda para calcular frequências reais, atrasos de ciclo e comparar com o histórico oficial até dez/2026.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded bg-slate-50 border border-slate-100">
                  <div className="text-[11px] text-slate-500">Concursos lidos</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {activeStats.totalConcursos}
                  </div>
                </div>
                <div className="p-3 rounded bg-slate-50 border border-slate-100">
                  <div className="text-[11px] text-slate-500">Soma média</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {activeStats.somaMedia.toFixed(1).replace('.', ',')}
                  </div>
                </div>
                <div className="p-3 rounded bg-slate-50 border border-slate-100">
                  <div className="text-[11px] text-slate-500">Média ímpares</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {activeStats.mediaImpares.toFixed(1).replace('.', ',')}
                  </div>
                </div>
              </div>

              {activeStats.ultimoConcurso && (
                <div className="p-4 rounded-md border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">
                      Último concurso importado{' '}
                      {activeStats.ultimoConcurso.concurso
                        ? `#${activeStats.ultimoConcurso.concurso}`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyLastDraw}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      {appliedMsg ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aplicado ao Gerador!
                        </>
                      ) : (
                        <>
                          Aplicar como concurso anterior no Gerador
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {activeStats.ultimoConcurso.dezenas.map(pad2).join(' - ')}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Mais frequentes na planilha
                  </h3>
                  <div className="space-y-1">
                    {freqRanking.slice(0, 8).map((r) => (
                      <div
                        key={r.dezena}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-100"
                      >
                        <span className="font-mono font-semibold text-slate-900">
                          {pad2(r.dezena)}{' '}
                          {r.isOfficialTop10 && (
                            <span className="font-sans text-[11px] font-normal text-slate-500">
                              · Top 10 oficial
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {r.aparicoes}×
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    Maiores atrasos atuais
                  </h3>
                  <div className="space-y-1">
                    {delayRanking.slice(0, 8).map((r) => (
                      <div
                        key={r.dezena}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-100"
                      >
                        <span className="font-mono font-semibold text-slate-900">
                          {pad2(r.dezena)}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {r.atraso === 0
                            ? 'Saiu no último'
                            : `${r.atraso} ${r.atraso === 1 ? 'concurso' : 'concursos'}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Saved Games Backtester / Checker */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-slate-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Conferidor de Jogos Salvos ({filteredSaved.length}{' '}
                {isLf ? 'da Lotofácil' : isQn ? 'da Quina' : 'da Mega-Sena'})
              </h2>
              <p className="text-xs text-slate-500">
                Confira seus jogos contra um resultado específico ou faça o backtest em todos os concursos da planilha importada.
              </p>
            </div>
          </div>

          <div className="w-full sm:w-96">
            <input
              type="text"
              value={manualDrawInput}
              onChange={(e) => setManualDrawInput(e.target.value)}
              placeholder={
                isLf
                  ? 'Digite 15 dezenas sorteadas (ex: 01 03 04 ...)'
                  : isQn
                  ? 'Digite 5 dezenas sorteadas (ex: 04 26 44 52 68)'
                  : 'Digite 6 dezenas sorteadas (ex: 05 10 27 37 43 53)'
              }
              className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900"
            />
          </div>
        </div>

        {filteredSaved.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            Salve jogos no Gerador Inteligente ou em Fechamentos para conferi-los automaticamente aqui.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Jogo</th>
                  <th className="py-2.5 px-3 font-medium">Estratégia</th>
                  <th className="py-2.5 px-3 font-medium text-right">Conferência Manual</th>
                  {activeStats && (
                    <th className="py-2.5 pl-3 font-medium text-right">
                      Desempenho na Planilha ({activeStats.totalConcursos} conc.)
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {filteredSaved.map((game) => {
                  const manualHits = manualDrawNums
                    ? game.dezenas.filter((n) => manualDrawNums.includes(n)).length
                    : null;

                  // Backtest against imported draws
                  let backtestCounts: Record<number, number> = {};
                  if (activeStats) {
                    const gameSet = new Set(game.dezenas);
                    for (const d of activeStats.draws) {
                      const hits = d.dezenas.filter((n) => gameSet.has(n)).length;
                      const minPrize = isLf ? 11 : isQn ? 2 : 4;
                      if (hits >= minPrize) {
                        backtestCounts[hits] = (backtestCounts[hits] || 0) + 1;
                      }
                    }
                  }

                  const prizeEntries = Object.entries(backtestCounts).sort(
                    (a, b) => Number(b[0]) - Number(a[0])
                  );

                  return (
                    <tr key={game.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-900 tabular-nums">
                        {game.dezenas.map(pad2).join(' ')}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {game.estrategia}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {manualHits === null ? (
                          <span className="text-slate-400">Informe o resultado acima</span>
                        ) : (
                          <span
                            className={
                              (isLf ? manualHits >= 11 : isQn ? manualHits >= 2 : manualHits >= 4)
                                ? 'font-bold text-emerald-700'
                                : 'text-slate-600'
                            }
                          >
                            {manualHits} {manualHits === 1 ? 'acerto' : 'acertos'}
                          </span>
                        )}
                      </td>
                      {activeStats && (
                        <td className="py-2.5 pl-3 text-right font-mono text-xs tabular-nums">
                          {prizeEntries.length === 0 ? (
                            <span className="text-slate-400">Sem faixas premiadas</span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">
                              {prizeEntries.map(([pts, qtd]) => `${qtd}× ${pts}pts`).join(' · ')}
                            </span>
                          )}
                        </td>
                      )}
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
