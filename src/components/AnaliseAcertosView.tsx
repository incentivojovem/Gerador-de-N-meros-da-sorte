import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  LOTOFACIL_META,
  LotteryType,
  MEGASENA_META,
  QUINA_META,
} from '../data/lotteryStats';
import { RealBetRecord } from '../services/lotteryStorage';
import { formatCurrencyBRL, GeneratedGame, pad2 } from '../utils/lotteryEngine';
import {
  AdaptiveProfileSummary,
  analyzeRealBets,
  buildPedrasProbabilityTable,
  compareGeneratedWithDraws,
  getLotteryParams,
  getModosAcertoProfiles,
  GlobalSystemBenchmark,
} from '../utils/hitMissEngine';

interface AnaliseAcertosViewProps {
  loteria: LotteryType;
  realBets: RealBetRecord[];
  generatedGames: GeneratedGame[];
  globalBenchmark: GlobalSystemBenchmark;
  historicalLoaded: boolean;
  liveSynced: boolean;
  onRefreshHistorical: () => void;
  refreshingHistorical: boolean;
  onAddRealBet: (bet: RealBetRecord) => void;
  onDeleteRealBet: (id: string) => void;
  onRestoreDefaultBets: () => void;
  onApplyProfileToGenerator: (profile: AdaptiveProfileSummary, includeFixedAndExcluded: boolean) => void;
  isCloudConnected: boolean;
  initialSubView?: SubView;
}

export type AnaliseSubView = 'apostas' | 'pedras' | 'raiox' | 'comparativo';
type SubView = AnaliseSubView;

export const AnaliseAcertosView: React.FC<AnaliseAcertosViewProps> = ({
  loteria,
  realBets,
  generatedGames,
  globalBenchmark,
  historicalLoaded,
  liveSynced,
  onRefreshHistorical,
  refreshingHistorical,
  onAddRealBet,
  onDeleteRealBet,
  onRestoreDefaultBets,
  onApplyProfileToGenerator,
  isCloudConnected,
  initialSubView,
}) => {
  const [subView, setSubView] = useState<SubView>(initialSubView ?? 'comparativo');
  const [concursoInput, setConcursoInput] = useState<string>('');
  const [jogadasInput, setJogadasInput] = useState<string>('');
  const [sorteadasInput, setSorteadasInput] = useState<string>('');
  const [premioInput, setPremioInput] = useState<string>('0');
  const [obsInput, setObsInput] = useState<string>('');
  const [selectedSavedId, setSelectedSavedId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<boolean>(false);

  const categoryBench = globalBenchmark[loteria];

  const isLf = loteria === 'lotofacil';
  const isQn = loteria === 'quina';
  const { N, K, minPremio } = getLotteryParams(loteria);

  const profile = useMemo(() => analyzeRealBets(realBets, loteria), [realBets, loteria]);
  const pedrasTable = useMemo(() => buildPedrasProbabilityTable(loteria), [loteria]);
  const modosPerfis = useMemo(() => getModosAcertoProfiles(loteria), [loteria]);
  const comparativoBanco = useMemo(
    () => compareGeneratedWithDraws(generatedGames, realBets, loteria),
    [generatedGames, realBets, loteria]
  );

  const loteriaGames = useMemo(
    () => generatedGames.filter((g) => g.loteria === loteria),
    [generatedGames, loteria]
  );

  const parseNumbers = (raw: string, minLen: number, maxLen: number): number[] | null => {
    const nums = raw
      .split(/[\s,;.\-/]+/)
      .map((t) => parseInt(t.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= N);
    const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
    if (unique.length < minLen || unique.length > maxLen) return null;
    return unique;
  };

  const handleLoadSavedIntoForm = (gameId: string) => {
    setSelectedSavedId(gameId);
    const found = loteriaGames.find((g) => g.id === gameId);
    if (found) {
      setJogadasInput(found.dezenas.map(pad2).join(' '));
      setObsInput(`Comparação: ${found.estrategia}`);
    }
  };

  const handleSubmitBet = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const concurso = parseInt(concursoInput, 10);
    if (isNaN(concurso) || concurso <= 0) {
      setFormError('Informe um número de concurso válido.');
      return;
    }

    const jogadas = parseNumbers(jogadasInput, K, isLf ? 20 : isQn ? 15 : 20);
    if (!jogadas) {
      setFormError(
        `Informe de ${K} a ${isLf ? 20 : isQn ? 15 : 20} dezenas jogadas válidas (01 a ${N}).`
      );
      return;
    }

    const sorteadas = parseNumbers(sorteadasInput, K, K);
    if (!sorteadas) {
      setFormError(`Informe exatamente ${K} dezenas sorteadas válidas (01 a ${N}).`);
      return;
    }

    const sortSet = new Set(sorteadas);
    const acertos = jogadas.filter((n) => sortSet.has(n)).length;
    const premio = Math.max(0, parseFloat(premioInput.replace(',', '.')) || 0);

    const newBet: RealBetRecord = {
      id: `bet-${loteria}-${concurso}-${Date.now().toString(36)}`,
      loteria,
      concurso,
      dataAposta: new Date().toLocaleString('pt-BR'),
      jogadas,
      sorteadas,
      acertos,
      premio,
      origem: selectedSavedId ? 'gerador_comparado' : 'manual',
      observacao:
        obsInput.trim() ||
        `Comparação manual (${jogadas.length} pedras · ${acertos} acertos)`,
    };

    onAddRealBet(newBet);
    setConcursoInput('');
    setJogadasInput('');
    setSorteadasInput('');
    setPremioInput('0');
    setObsInput('');
    setSelectedSavedId('');
  };

  const handleApplyToGenerator = (includeFixedAndExcluded: boolean) => {
    onApplyProfileToGenerator(profile, includeFixedAndExcluded);
    setAppliedBanner(true);
    setTimeout(() => setAppliedBanner(false), 3000);
  };

  const modalityTitle = isLf
    ? LOTOFACIL_META.nome
    : isQn
    ? QUINA_META.nome
    : MEGASENA_META.nome;

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Média Real vs. Aleatória ({modalityTitle})</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.mediaAcertosReal.toFixed(2).replace('.', ',')}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              vs {profile.mediaEsperadaAleatoria.toFixed(2).replace('.', ',')} esperada
            </span>
          </div>
          <div
            className={`mt-1 text-xs font-medium ${
              profile.indiceEficiencia >= 1.05
                ? 'text-emerald-700'
                : profile.indiceEficiencia < 0.95
                ? 'text-amber-700'
                : 'text-slate-600'
            }`}
          >
            Eficiência {profile.indiceEficiencia.toFixed(2).replace('.', ',')}× em{' '}
            {profile.totalApostasAnalisadas}{' '}
            {profile.totalApostasAnalisadas === 1 ? 'aposta' : 'apostas'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Balanço de Acertos e Erros</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {profile.totalAcertos}
            </span>
            <span className="text-xs text-slate-500">acertos /</span>
            <span className="text-lg font-semibold font-mono tabular-nums text-slate-700">
              {profile.totalErros}
            </span>
            <span className="text-xs text-slate-500">erros</span>
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {profile.totalPremio > 0
              ? `Prêmios registrados: ${formatCurrencyBRL(profile.totalPremio)}`
              : 'Nenhum prêmio na amostra atual'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Acertos na Trave (±1 dezena)</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.totalTravesVizinhos}
            </span>
            <span className="text-xs text-slate-500">ocorrências</span>
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Omissões quentes: {profile.omitidasParaIncluir.map(pad2).join(', ') || 'nenhuma'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Sistema vs. {categoryBench.totalConcursos.toLocaleString('pt-BR')} Concursos
            </span>
            <Database className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {categoryBench.totalJogos > 0
                ? `${categoryBench.taxaPremiacaoRealPct.toFixed(2).replace('.', ',')}%`
                : '—'}
            </span>
            <span className="text-xs text-slate-500">
              {categoryBench.totalJogos > 0
                ? `premiação (${categoryBench.totalJogos} jogos)`
                : `${loteriaGames.length} jogos salvos`}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {categoryBench.totalJogos > 0
              ? `Eficiência ${categoryBench.indiceEficienciaPct.toFixed(0)}% vs. acaso (${isCloudConnected ? 'Firebase' : 'Local'})`
              : `Gere jogos para medir % em ${categoryBench.totalConcursos.toLocaleString('pt-BR')} concursos`}
          </div>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView('comparativo')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subView === 'comparativo'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            % Acertos vs. Todos Concursos ({categoryBench.totalConcursos.toLocaleString('pt-BR')})
          </button>
          <button
            type="button"
            onClick={() => setSubView('apostas')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subView === 'apostas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Apostas Reais e Comparador ({profile.totalApostasAnalisadas})
          </button>
          <button
            type="button"
            onClick={() => setSubView('pedras')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subView === 'pedras'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Pedras e Modos de Acertos
          </button>
          <button
            type="button"
            onClick={() => setSubView('raiox')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subView === 'raiox'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Raio-X e Peso Adaptativo
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleApplyToGenerator(true)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isLf
              ? 'bg-violet-700 hover:bg-violet-800'
              : isQn
              ? 'bg-blue-700 hover:bg-blue-800'
              : 'bg-emerald-700 hover:bg-emerald-800'
          }`}
        >
          {appliedBanner ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Perfil aplicado no Gerador!
            </>
          ) : (
            <>
              Usar Erros/Acertos no Gerador
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {/* SUBVIEW 1: APOSTAS REAIS & COMPARADOR */}
      {subView === 'apostas' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Form to add & compare played numbers */}
          <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Adicionar Jogo para Comparar ({modalityTitle})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Insira os números jogados (ou selecione um jogo salvo do banco) e compare contra o resultado oficial para alimentar a probabilidade adaptativa.
              </p>
            </div>

            {loteriaGames.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Importar de jogos gerados e salvos
                </label>
                <select
                  value={selectedSavedId}
                  onChange={(e) => handleLoadSavedIntoForm(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-md border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800"
                >
                  <option value="">Selecionar um jogo salvo ({loteriaGames.length})...</option>
                  {loteriaGames.slice(0, 25).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.dezenas.map(pad2).join(' ')} ({g.estrategia})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleSubmitBet} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Concurso
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={concursoInput}
                    onChange={(e) => setConcursoInput(e.target.value)}
                    placeholder={isLf ? 'Ex: 3853' : isQn ? 'Ex: 7185' : 'Ex: 3098'}
                    className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prêmio (R$, opcional)
                  </label>
                  <input
                    type="text"
                    value={premioInput}
                    onChange={(e) => setPremioInput(e.target.value)}
                    placeholder="0,00"
                    className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Números jogados ({K} a {isLf ? 20 : isQn ? 15 : 20} dezenas de 01 a {N})
                </label>
                <textarea
                  rows={2}
                  value={jogadasInput}
                  onChange={(e) => setJogadasInput(e.target.value)}
                  placeholder={
                    isLf
                      ? 'Ex: 01 04 05 08 09 10 11 13 14 16 17 19 20 23 24'
                      : isQn
                      ? 'Ex: 09 16 24 29 52'
                      : 'Ex: 05 10 27 37 43 53'
                  }
                  className="w-full p-2.5 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resultado oficial sorteado ({K} dezenas)
                </label>
                <textarea
                  rows={2}
                  value={sorteadasInput}
                  onChange={(e) => setSorteadasInput(e.target.value)}
                  placeholder={
                    isLf
                      ? 'Ex: 05 06 08 09 10 11 13 14 15 16 17 18 19 22 23'
                      : isQn
                      ? 'Ex: 02 06 16 18 29'
                      : 'Ex: 08 12 33 37 39 60'
                  }
                  className="w-full p-2.5 rounded-md border border-slate-200 bg-white font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observação (opcional)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={obsInput}
                  onChange={(e) => setObsInput(e.target.value)}
                  placeholder="Ex: Teste com filtro adaptativo ou bolão 18 pedras"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>

              {formError && (
                <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Registrar e Comparar Aposta
              </button>
            </form>
          </section>

          {/* Right: Audit list of real bets */}
          <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Auditoria das Apostas ({modalityTitle})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verde = acerto · Riscado = erro · Âmbar = dezena sorteada que ficou de fora
                </p>
              </div>
              <button
                type="button"
                onClick={onRestoreDefaultBets}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Restaurar jogos das imagens
              </button>
            </div>

            {profile.betDetails.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Nenhuma aposta registrada nesta modalidade. Adicione uma aposta à esquerda ou restaure os jogos das imagens.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {profile.betDetails.map((d) => {
                  const isPremiada = d.acertosList.length >= minPremio || d.bet.premio > 0;
                  const acertSet = new Set(d.acertosList);

                  return (
                    <div key={d.bet.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            Concurso #{d.bet.concurso}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500 font-mono">{d.bet.dataAposta}</span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`font-mono font-semibold ${
                              isPremiada ? 'text-emerald-700' : 'text-slate-700'
                            }`}
                          >
                            {d.acertosList.length} acertos ({d.bet.jogadas.length} pedras)
                            {d.bet.premio > 0 ? ` · Prêmio ${formatCurrencyBRL(d.bet.premio)}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[11px] font-mono tabular-nums text-slate-500">
                            Esperado: {d.esperadoAleatorio.toFixed(2).replace('.', ',')} (
                            {d.desvioEsperado >= 0 ? '+' : ''}
                            {d.desvioEsperado.toFixed(2).replace('.', ',')})
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteRealBet(d.bet.id)}
                            aria-label="Remover aposta"
                            className="p-1 text-slate-400 hover:text-red-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Played numbers */}
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                          Meus números jogados ({d.acertosList.length} acertos / {d.errosList.length}{' '}
                          erros):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {d.bet.jogadas.map((num) => {
                            const hit = acertSet.has(num);
                            return (
                              <span
                                key={num}
                                className={`inline-flex items-center justify-center w-8 h-8 rounded font-mono text-xs font-semibold tabular-nums border ${
                                  hit
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
                                }`}
                              >
                                {pad2(num)}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Costly omissions */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="p-2.5 rounded bg-amber-50/60 border border-amber-200/80">
                          <div className="text-[11px] font-medium text-amber-900 mb-1">
                            Saíram no sorteio e ficaram de fora ({d.omitidasList.length})
                          </div>
                          <div className="font-mono text-xs font-semibold text-amber-900 tabular-nums">
                            {d.omitidasList.map(pad2).join(' · ') || 'Nenhuma'}
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-slate-50 border border-slate-200/80">
                          <div className="text-[11px] font-medium text-slate-600 mb-1">
                            Diagnóstico estrutural e traves (±1)
                          </div>
                          <div className="text-xs text-slate-700 font-mono tabular-nums">
                            Soma {d.somaJogada} vs {d.somaSorteada} · {d.imparesJogados}I vs{' '}
                            {d.imparesSorteados}I
                            {d.molduraJogada !== undefined &&
                              ` · ${d.molduraJogada}M vs ${d.molduraSorteada}M`}
                          </div>
                          {d.vizinhosTrave.length > 0 && (
                            <div className="text-[11px] text-slate-600 mt-1">
                              Na trave (±1):{' '}
                              <span className="font-mono">
                                {d.vizinhosTrave
                                  .map((v) => `${pad2(v.jogada)}→${pad2(v.sorteada)}`)
                                  .join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {d.bet.observacao && (
                        <p className="text-xs text-slate-500">{d.bet.observacao}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBVIEW 2: QUANTIDADE DE PEDRAS & MODO DE ACERTOS */}
      {subView === 'pedras' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Probabilidade Hipergeométrica por Quantidade de Pedras ({modalityTitle})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cálculo exato de como o aumento na quantidade de pedras desloca a média esperada de acertos e multiplica a probabilidade de premiação.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                    <th className="py-2.5 px-3 font-medium">Pedras</th>
                    <th className="py-2.5 px-3 font-medium text-right">Apostas Eq.</th>
                    <th className="py-2.5 px-3 font-medium text-right">Custo Oficial</th>
                    <th className="py-2.5 px-3 font-medium text-right">Média Esperada</th>
                    <th className="py-2.5 px-3 font-medium text-right">Prêmio Principal</th>
                    <th className="py-2.5 px-3 font-medium text-right">Chance Qualquer Prêmio</th>
                    <th className="py-2.5 px-3 font-medium">Faixas Detalhadas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {pedrasTable.map((row) => (
                    <tr key={row.pedras} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {row.pedras} pedras
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {row.apostasEquivalentes.toLocaleString('pt-BR')}×
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                        {formatCurrencyBRL(row.custo)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {row.mediaEsperadaAcertos.toFixed(2).replace('.', ',')} acertos
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        1 em {row.chanceUmEm.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                        {(row.probQualquerPremio * 100).toFixed(2).replace('.', ',')}%
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600 tabular-nums">
                        {row.faixas
                          .map((f) => {
                            const pct = f.prob * 100;
                            const display =
                              pct >= 0.1
                                ? `${pct.toFixed(1).replace('.', ',')}%`
                                : pct > 0
                                ? `1:${Math.round(1 / f.prob).toLocaleString('pt-BR')}`
                                : '—';
                            return `${f.label}: ${display}`;
                          })
                          .join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modosPerfis.map((modo) => (
              <div
                key={modo.id}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{modo.titulo}</h3>
                  <span className="font-mono text-xs text-slate-600 whitespace-nowrap">
                    {modo.custoTipico}
                  </span>
                </div>
                <div className="text-xs font-mono font-semibold text-emerald-700">
                  {modo.fatorMultiplicador}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{modo.comoFunciona}</p>
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-700">
                  <span className="font-semibold">Quando usar: </span>
                  {modo.quandoUsar}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* SUBVIEW 3: RAIO-X & ADAPTIVE GENERATOR PROFILE */}
      {subView === 'raiox' && (
        <div className="space-y-6">
          {/* Diagnostic Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {profile.diagnosticos.map((diag) => (
              <div
                key={diag.id}
                className={`p-4 rounded-lg border flex items-start gap-3 ${
                  diag.tipo === 'positivo'
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : diag.tipo === 'alerta'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-white border-slate-200'
                }`}
              >
                {diag.tipo === 'positivo' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      diag.tipo === 'alerta' ? 'text-amber-700' : 'text-slate-600'
                    }`}
                  />
                )}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{diag.titulo}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{diag.detalhe}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Recommendations Banner */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Calibração Recomendada para Novos Jogos ({modalityTitle})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reequilibra o Gerador Inteligente com base nos seus erros, acertos e omissões custosas reais.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyToGenerator(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ativar só pesos adaptativos
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyToGenerator(true)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Aplicar pesos + fixas/evitar no Gerador
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded bg-emerald-50/50 border border-emerald-200">
                <div className="font-semibold text-emerald-900 mb-1">
                  Âncoras recomendadas (fixar)
                </div>
                <div className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                  {profile.sugeridasFixas.map(pad2).join(' · ') || 'Nenhuma'}
                </div>
                <p className="text-[11px] text-emerald-800/80 mt-1">
                  Dezenas com melhor taxa de acerto ou maior recorrência omitida.
                </p>
              </div>

              <div className="p-3.5 rounded bg-amber-50/50 border border-amber-200">
                <div className="font-semibold text-amber-900 mb-1">
                  Reintegrar ao volante (omitidas quentes)
                </div>
                <div className="font-mono text-sm font-bold text-amber-900 tabular-nums">
                  {profile.omitidasParaIncluir.map(pad2).join(' · ') || 'Nenhuma'}
                </div>
                <p className="text-[11px] text-amber-900/80 mt-1">
                  Saíram nos sorteios recentes enquanto estavam fora das apostas.
                </p>
              </div>

              <div className="p-3.5 rounded bg-slate-50 border border-slate-200">
                <div className="font-semibold text-slate-800 mb-1">
                  Reduzir / evitar (0% acerto recente)
                </div>
                <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {profile.sugeridasEvitar.map(pad2).join(' · ') || 'Nenhuma crítica'}
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Jogadas repetidamente sem pontuação nos concursos conferidos.
                </p>
              </div>
            </div>
          </section>

          {/* Per-number table */}
          <section className="bg-white border border-slate-200 rounded-lg">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Mapa Estatístico por Dezena (Acertos, Erros e Peso Adaptativo)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ordenado pelo maior impacto adaptativo nas suas apostas recentes.
              </p>
            </div>
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 z-10">
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 px-4 font-medium">Dezena</th>
                    <th className="py-2.5 px-3 font-medium text-right">Jogada</th>
                    <th className="py-2.5 px-3 font-medium text-right">Acertos</th>
                    <th className="py-2.5 px-3 font-medium text-right">Erros</th>
                    <th className="py-2.5 px-3 font-medium text-right">Omissões</th>
                    <th className="py-2.5 px-3 font-medium text-right">Traves ±1</th>
                    <th className="py-2.5 px-3 font-medium text-right">Peso Gerador</th>
                    <th className="py-2.5 px-4 font-medium">Classificação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {[...profile.numberStats]
                    .filter(
                      (s) => s.vezesJogada > 0 || s.vezesSorteada > 0 || s.pesoAdaptativo !== 1
                    )
                    .sort(
                      (a, b) =>
                        b.pesoAdaptativo - a.pesoAdaptativo ||
                        b.omissoesCustosas - a.omissoesCustosas ||
                        b.acertos - a.acertos
                    )
                    .map((s) => (
                      <tr key={s.dezena} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                          {pad2(s.dezena)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {s.vezesJogada}×
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {s.acertos}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {s.erros}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-amber-700">
                          {s.omissoesCustosas}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {s.vizinhosTrave}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {s.pesoAdaptativo.toFixed(2).replace('.', ',')}×
                        </td>
                        <td className="py-2.5 px-4 text-xs">
                          {s.status === 'ancora' && (
                            <span className="font-medium text-emerald-700">Âncora de acerto</span>
                          )}
                          {s.status === 'omitida_quente' && (
                            <span className="font-medium text-amber-700">Omitida recorrente</span>
                          )}
                          {s.status === 'fria_erro' && (
                            <span className="font-medium text-slate-500">Fria nas apostas</span>
                          )}
                          {s.status === 'neutra' && <span className="text-slate-400">Neutra</span>}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUBVIEW 4: CONFERÊNCIA GLOBAL CONTRA TODOS OS CONCURSOS PASSADOS E ATUAIS */}
      {subView === 'comparativo' && (
        <div className="space-y-6">
          {/* 3-Category Global Scoreboard */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Desempenho do Sistema em Todos os Concursos (Atuais e Passados)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {historicalLoaded
                    ? `Base oficial carregada: ${globalBenchmark.totalConcursosSistema.toLocaleString('pt-BR')} concursos (${globalBenchmark.lotofacil.totalConcursos.toLocaleString('pt-BR')} Lotofácil · ${globalBenchmark.quina.totalConcursos.toLocaleString('pt-BR')} Quina · ${globalBenchmark.megasena.totalConcursos.toLocaleString('pt-BR')} Mega-Sena)${liveSynced ? ' · Sincronizado com último concurso Caixa' : ''}.`
                    : 'Carregando base completa de concursos passados e atuais...'}
                </p>
              </div>
              <button
                type="button"
                disabled={refreshingHistorical}
                onClick={onRefreshHistorical}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${refreshingHistorical ? 'animate-spin' : ''}`} />
                {refreshingHistorical ? 'Atualizando...' : 'Atualizar concursos atuais'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['lotofacil', 'quina', 'megasena'] as LotteryType[]).map((cat) => {
                const b = globalBenchmark[cat];
                const catName =
                  cat === 'lotofacil' ? 'Lotofácil' : cat === 'quina' ? 'Quina' : 'Mega-Sena';
                const accent =
                  cat === 'lotofacil'
                    ? 'text-violet-700'
                    : cat === 'quina'
                    ? 'text-blue-700'
                    : 'text-emerald-700';
                const isSelected = cat === loteria;

                return (
                  <div
                    key={cat}
                    className={`p-4 rounded-lg border space-y-2.5 ${
                      isSelected
                        ? 'bg-slate-50/90 border-slate-400'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-bold ${accent}`}>{catName}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {b.totalJogos} {b.totalJogos === 1 ? 'jogo' : 'jogos'} ·{' '}
                        {b.totalConcursos.toLocaleString('pt-BR')} conc.
                      </span>
                    </div>

                    {b.totalJogos === 0 ? (
                      <p className="text-xs text-slate-500">
                        Gere jogos em {catName} para calcular a porcentagem automática de acertos nesta categoria.
                      </p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <div className="text-[11px] text-slate-500">% Premiação Real</div>
                            <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                              {b.taxaPremiacaoRealPct.toFixed(2).replace('.', ',')}%
                            </div>
                            <div className="text-[10px] font-mono text-slate-500">
                              Teórica: {b.taxaPremiacaoTeoricaPct.toFixed(2).replace('.', ',')}%
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">Acerto de Dezenas</div>
                            <div className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                              {b.taxaAcertoDezenasPct.toFixed(1).replace('.', ',')}%
                            </div>
                            <div className="text-[10px] font-mono text-slate-500">
                              Média: {b.mediaAcertosHistorica.toFixed(2).replace('.', ',')} pts
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                          <div className="flex items-center justify-between">
                            <span>Últimos 10 concursos:</span>
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {b.ultimos10TaxaPremiacaoPct.toFixed(1).replace('.', ',')}% premiados
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Prêmios na história:</span>
                            <span className="font-mono font-semibold tabular-nums text-emerald-700">
                              {b.totalPremiosHistoricos.toLocaleString('pt-BR')}× (Eficiência{' '}
                              {b.indiceEficienciaPct.toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Category Detailed Breakdown */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Raio-X Histórico dos Jogos Separados ({modalityTitle} ·{' '}
                  {categoryBench.totalConcursos.toLocaleString('pt-BR')} concursos)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {categoryBench.ultimoConcurso
                    ? `Último concurso na base: #${categoryBench.ultimoConcurso.concurso} (${categoryBench.ultimoConcurso.data}) — ${categoryBench.ultimoConcurso.dezenas.map(pad2).join(' ')}`
                    : 'Conferindo todos os jogos salvos contra concursos atuais e passados.'}
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-600">
                {categoryBench.totalCruzamentos.toLocaleString('pt-BR')} cruzamentos realizados
              </div>
            </div>

            {categoryBench.totalJogos === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Ainda não há jogos salvos na categoria {modalityTitle}. Gere combinações no Gerador Inteligente ou em Fechamentos e cada jogo será salvo separadamente e conferido contra todos os {categoryBench.totalConcursos.toLocaleString('pt-BR')} concursos aqui.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">% de Premiação do Sistema</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {categoryBench.taxaPremiacaoRealPct.toFixed(2).replace('.', ',')}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Acaso: {categoryBench.taxaPremiacaoTeoricaPct.toFixed(2).replace('.', ',')}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Eficiência vs. Aleatório</div>
                    <div
                      className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                        categoryBench.indiceEficienciaPct >= 100
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {categoryBench.indiceEficienciaPct.toFixed(1).replace('.', ',')}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {categoryBench.jogosComPremioPct.toFixed(0)}% dos jogos já premiaram
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Média Acertos (Últimos 10)</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {categoryBench.ultimos10MediaAcertos.toFixed(2).replace('.', ',')}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Histórico: {categoryBench.mediaAcertosHistorica.toFixed(2).replace('.', ',')}
                    </div>
                  </div>
                  <div className="p-3.5 rounded bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Prêmios Acumulados por Faixa</div>
                    <div className="text-xs font-mono font-semibold text-emerald-700 tabular-nums mt-1 leading-relaxed">
                      {categoryBench.faixasAcumuladas
                        .filter((f) => f.quantidade > 0)
                        .map((f) => `${f.quantidade.toLocaleString('pt-BR')}× ${f.label}`)
                        .join(' · ') || 'Nenhum prêmio ainda'}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                        <th className="py-2.5 px-3 font-medium">Jogo Separado</th>
                        <th className="py-2.5 px-3 font-medium">Estratégia</th>
                        <th className="py-2.5 px-3 font-medium text-right">Último Conc.</th>
                        <th className="py-2.5 px-3 font-medium text-right">Últimos 10</th>
                        <th className="py-2.5 px-3 font-medium text-right">% Premiação</th>
                        <th className="py-2.5 px-3 font-medium text-right">Prêmios (Hist.)</th>
                        <th className="py-2.5 px-3 font-medium text-right">Melhor Marca</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {categoryBench.porJogo.slice(0, 60).map((item) => (
                        <tr key={item.game.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-mono font-medium text-slate-900 tabular-nums">
                            {item.game.dezenas.map(pad2).join(' ')}
                            {item.game.dezenas.length > K && (
                              <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                                ({item.game.dezenas.length} dez.)
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {item.game.estrategia}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            {item.ultimoConcurso ? (
                              <span
                                className={
                                  item.ultimoConcurso.premiado
                                    ? 'font-bold text-emerald-700'
                                    : 'text-slate-700'
                                }
                              >
                                {item.ultimoConcurso.acertos} pts (#{item.ultimoConcurso.concurso})
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {item.ultimos10Media.toFixed(1).replace('.', ',')} méd. ({item.ultimos10Premios}×)
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {item.taxaPremiacaoPct.toFixed(2).replace('.', ',')}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                            {item.totalPremiosHistoricos.toLocaleString('pt-BR')}×
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span
                              className={
                                item.melhorAcerto >= minPremio
                                  ? 'font-bold text-emerald-700'
                                  : 'font-semibold text-slate-800'
                              }
                            >
                              {item.melhorAcerto} pts (#{item.melhorConcurso})
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {comparativoBanco.totalConcursosReferencia > 0 && (
                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Nos seus {comparativoBanco.totalConcursosReferencia} concursos das apostas reais, os jogos gerados tiveram média de{' '}
                      <strong className="font-mono text-slate-900">
                        {comparativoBanco.mediaAcertosGerador.toFixed(2).replace('.', ',')}
                      </strong>{' '}
                      acertos vs.{' '}
                      <strong className="font-mono text-slate-900">
                        {comparativoBanco.mediaAcertosReais.toFixed(2).replace('.', ',')}
                      </strong>{' '}
                      nas apostas manuais.
                    </span>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
