import React from 'react';
import {
  LOTOFACIL_META,
  LOTOFACIL_MENOS_SORTEADAS,
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_META,
  MEGASENA_MENOS_SORTEADAS,
  MEGASENA_TOP10,
  PILARES_LOTOFACIL,
  PILARES_MEGASENA,
  PILARES_QUINA,
  QUINA_META,
  QUINA_MENOS_SORTEADAS,
  QUINA_TOP10,
} from '../data/lotteryStats';
import { getMegaSenaQuadrant, getQuinaQuadrant, pad2 } from '../utils/lotteryEngine';

interface EstudoViewProps {
  loteria: LotteryType;
}

const MOLDURA_SET = new Set(LOTOFACIL_META.moldura);

export const EstudoView: React.FC<EstudoViewProps> = ({ loteria }) => {
  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const top10 = isLf ? LOTOFACIL_TOP10 : isQn ? QUINA_TOP10 : MEGASENA_TOP10;
  const least = isLf
    ? LOTOFACIL_MENOS_SORTEADAS
    : isQn
    ? QUINA_MENOS_SORTEADAS
    : MEGASENA_MENOS_SORTEADAS;
  const pilares = isLf ? PILARES_LOTOFACIL : isQn ? PILARES_QUINA : PILARES_MEGASENA;

  const hasExactCounts = isLf || isQn;
  const maxFreq = top10[0].frequencia ?? 100;
  const minFreq = least[0].frequencia ?? 0;

  return (
    <div className="space-y-8">
      {/* Header Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">
            {hasExactCounts ? 'Base Histórica Oficial' : 'Estrutura da Modalidade'}
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {isLf ? '3.845 concursos' : isQn ? '7.177 concursos' : '6 dez. de 60'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {hasExactCounts
              ? 'Atualizado em dez/2026'
              : `Aposta simples: R$ ${MEGASENA_META.valorApostaSimples.toFixed(2).replace('.', ',')}`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Dezena Líder Histórica</div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              isLf ? 'text-violet-700' : isQn ? 'text-blue-700' : 'text-emerald-700'
            }`}
          >
            {hasExactCounts && top10[0].frequencia !== undefined
              ? `${pad2(top10[0].dezena)} (${top10[0].frequencia.toFixed(2).replace('.', ',')}%)`
              : `${pad2(top10[0].dezena)} (1º lugar)`}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {hasExactCounts && top10[0].aparicoes !== undefined
              ? `${top10[0].aparicoes.toLocaleString('pt-BR')} aparições`
              : 'Líder geral e Mega da Virada'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Dezena Menos Sorteada</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {hasExactCounts && least[0].frequencia !== undefined
              ? `${pad2(least[0].dezena)} (${least[0].frequencia.toFixed(2).replace('.', ',')}%)`
              : `${least.map((d) => pad2(d.dezena)).join(', ')}`}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {hasExactCounts && least[0].aparicoes !== undefined
              ? `${least[0].aparicoes.toLocaleString('pt-BR')} aparições`
              : 'Menor incidência acumulada'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Probabilidade (Aposta Simples)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {isLf
              ? LOTOFACIL_META.probabilidadeSimples
              : isQn
              ? QUINA_META.probabilidadeSimples
              : MEGASENA_META.probabilidadeSimples}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {isLf
              ? '15 números entre 25'
              : isQn
              ? '5 números entre 80'
              : 'Quina: 1 em 154.518 · Quadra: 1 em 2.332'}
          </div>
        </div>
      </div>

      {/* Main 2-col: Top 10 Frequency Table + Spatial Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              Ranking das 10 Dezenas Mais Sorteadas ·{' '}
              {isLf ? 'Lotofácil' : isQn ? 'Quina' : 'Mega-Sena'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {hasExactCounts
                ? 'Dados históricos oficiais acumulados até dezembro de 2026.'
                : 'Ranking histórico acumulado da Caixa (desde 1996). Para contagens exatas de um recorte específico, importe sua planilha CSV.'}
            </p>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Ranking</th>
                  <th className="py-2.5 px-3 font-medium">Dezena</th>
                  {hasExactCounts ? (
                    <>
                      <th className="py-2.5 px-3 font-medium text-right">Aparições</th>
                      <th className="py-2.5 px-3 font-medium text-right">Frequência</th>
                      <th className="py-2.5 pl-3 font-medium w-40">Amplitude</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2.5 px-3 font-medium">Posição no Volante</th>
                      <th className="py-2.5 pl-3 font-medium">Destaque Histórico</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {top10.map((item, idx) => {
                  const freqVal = item.frequencia ?? 0;
                  const barPct =
                    maxFreq > minFreq
                      ? Math.max(15, ((freqVal - minFreq) / (maxFreq - minFreq)) * 100)
                      : 100;
                  return (
                    <tr key={`${item.dezena}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-500 tabular-nums">
                        {item.ranking}º
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded font-mono text-xs font-bold tabular-nums ${
                            isLf
                              ? 'bg-violet-50 text-violet-900 border border-violet-200'
                              : isQn
                              ? 'bg-blue-50 text-blue-900 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                          }`}
                        >
                          {pad2(item.dezena)}
                        </span>
                      </td>
                      {hasExactCounts ? (
                        <>
                          <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                            {item.aparicoes?.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                            {freqVal.toFixed(2).replace('.', ',')}%
                          </td>
                          <td className="py-2.5 pl-3">
                            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isLf ? 'bg-violet-600' : 'bg-blue-600'
                                }`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-slate-700">
                            Q{getMegaSenaQuadrant(item.dezena)} ·{' '}
                            {item.dezena > 31 ? 'Acima de 31' : 'Zona 01–31'}
                          </td>
                          <td className="py-2.5 pl-3 text-xs text-slate-600">
                            {item.nota}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-900">Menos sorteadas: </span>
              {least.map((l, i) => (
                <span key={l.dezena} className="font-mono tabular-nums">
                  {pad2(l.dezena)}
                  {l.aparicoes !== undefined && l.frequencia !== undefined
                    ? ` (${l.aparicoes}× · ${l.frequencia.toFixed(2).replace('.', ',')}%)`
                    : ''}
                  {i < least.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </div>
            {isQn && (
              <div className="font-mono tabular-nums text-slate-700">
                Dupla recorde: <strong className="text-slate-900">09-24</strong> (39×) · Trinca:{' '}
                <strong className="text-slate-900">09-24-63</strong> (7×)
              </div>
            )}
            {!hasExactCounts && (
              <div className="font-mono tabular-nums text-slate-700">
                Mega da Virada líderes: <strong className="text-slate-900">10, 33 e 05</strong>
              </div>
            )}
          </div>
        </section>

        {/* Spatial Topology Map */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isLf
                ? 'Topologia Moldura vs. Centro (5×5)'
                : isQn
                ? 'Quadrantes e Zona de Datas (8×10)'
                : 'Quadrantes e Zona de Datas (6×10)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isLf
                ? '16 dezenas externas (Moldura) vs. 9 dezenas internas (Centro). Padrão campeão: 10M / 5C.'
                : 'Distribuição nos 4 quadrantes e fuga da zona de datas de aniversário (01 a 31).'}
            </p>
          </div>

          {isLf ? (
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
                const isMoldura = MOLDURA_SET.has(n);
                return (
                  <div
                    key={n}
                    className={`h-11 flex flex-col items-center justify-center rounded border font-mono text-xs tabular-nums ${
                      isMoldura
                        ? 'bg-violet-50 border-violet-300 text-violet-950 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{pad2(n)}</span>
                    <span className="text-[9px] font-sans text-slate-500 leading-none">
                      {isMoldura ? 'Mold' : 'Cent'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: isQn ? 80 : 60 }, (_, i) => i + 1).map((n) => {
                const q = isQn ? getQuinaQuadrant(n) : getMegaSenaQuadrant(n);
                const isDateZone = n <= 31;
                return (
                  <div
                    key={n}
                    title={`Dezena ${pad2(n)} · Quadrante ${q}${
                      isDateZone ? ' · Zona de datas (01-31)' : ''
                    }`}
                    className={`h-8 flex items-center justify-center rounded border font-mono text-[11px] tabular-nums ${
                      isDateZone
                        ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                        : isQn
                        ? 'bg-blue-50/60 border-blue-200 text-blue-950 font-medium'
                        : 'bg-emerald-50/60 border-emerald-200 text-emerald-950 font-medium'
                    }`}
                  >
                    {pad2(n)}
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
            {isLf ? (
              <>
                <div className="flex justify-between">
                  <span>Primos (9 dez.):</span>
                  <span className="font-mono text-slate-900">
                    02, 03, 05, 07, 11, 13, 17, 19, 23
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Fibonacci (7 dez.):</span>
                  <span className="font-mono text-slate-900">01, 02, 03, 05, 08, 13, 21</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span>Zona de datas (01–31):</span>
                  <span className="text-amber-800 font-medium">Evitar concentração total</span>
                </div>
                <div className="flex justify-between">
                  <span>Zona complementar (32–{isQn ? '80' : '60'}):</span>
                  <span
                    className={`font-medium ${isQn ? 'text-blue-800' : 'text-emerald-800'}`}
                  >
                    Reduz divisão de prêmio
                  </span>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Pillars Grid */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            {isLf
              ? 'Os 5 Pilares de Padrão na Lotofácil'
              : isQn
              ? 'Os 4 Padrões Estratégicos na Quina'
              : 'Os 5 Pilares Combinatórios na Mega-Sena'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Faixas combinatórias onde se concentra a maioria matemática dos resultados oficiais.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-5">
          {pilares.map((pilar, idx) => (
            <div key={pilar.titulo} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  0{idx + 1}. {pilar.titulo}
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                  {pilar.ocorrencia}
                </span>
              </div>
              <div
                className={`text-xs font-mono font-semibold ${
                  isLf ? 'text-violet-700' : isQn ? 'text-blue-700' : 'text-emerald-700'
                }`}
              >
                Faixa ideal: {pilar.faixaIdeal}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{pilar.descricao}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
