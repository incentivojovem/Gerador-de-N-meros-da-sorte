import {
  LOTOFACIL_META,
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_META,
  MEGASENA_TOP10,
  QUINA_META,
  QUINA_TOP10,
} from '../data/lotteryStats';
import { RealBetRecord } from '../services/lotteryStorage';
import { GeneratedGame, nCr, pad2 } from './lotteryEngine';

// Precomputed log factorials up to 80 for overflow-free hypergeometric probabilities
const LOG_FACT: number[] = [0];
for (let i = 1; i <= 80; i++) {
  LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i);
}

export function logChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return LOG_FACT[n] - LOG_FACT[k] - LOG_FACT[n - k];
}

export function hypergeometricProb(N: number, K: number, n: number, k: number): number {
  if (k < 0 || k > K || k > n || n - k > N - K) return 0;
  return Math.exp(logChoose(K, k) + logChoose(N - K, n - k) - logChoose(N, n));
}

export interface PedraProbabilityRow {
  pedras: number;
  apostasEquivalentes: number;
  custo: number;
  mediaEsperadaAcertos: number;
  probPrincipal: number; // e.g. 15/15, 5/5, 6/6
  chanceUmEm: number;
  probQualquerPremio: number;
  faixas: { acertos: number; label: string; prob: number }[];
}

export interface ModoAcertoProfile {
  id: 'simples' | 'desdobramento' | 'fechamento' | 'nucleo_adaptativo';
  titulo: string;
  pedrasRecomendadas: string;
  custoTipico: string;
  fatorMultiplicador: string;
  comoFunciona: string;
  quandoUsar: string;
}

export function getLotteryParams(loteria: LotteryType) {
  if (loteria === 'lotofacil') {
    return {
      N: 25,
      K: 15,
      minPremio: 11,
      preco: LOTOFACIL_META.valorApostaSimples,
      pedrasRange: [15, 16, 17, 18, 19, 20],
      faixas: [15, 14, 13, 12, 11],
      labels: { 15: '15 pts', 14: '14 pts', 13: '13 pts', 12: '12 pts', 11: '11 pts' } as Record<
        number,
        string
      >,
    };
  }
  if (loteria === 'quina') {
    return {
      N: 80,
      K: 5,
      minPremio: 2,
      preco: QUINA_META.valorApostaSimples,
      pedrasRange: [5, 6, 7, 8, 9, 10, 12, 15],
      faixas: [5, 4, 3, 2],
      labels: { 5: 'Quina', 4: 'Quadra', 3: 'Terno', 2: 'Duque' } as Record<number, string>,
    };
  }
  return {
    N: 60,
    K: 6,
    minPremio: 4,
    preco: MEGASENA_META.valorApostaSimples,
    pedrasRange: [6, 7, 8, 9, 10, 12, 15, 20],
    faixas: [6, 5, 4],
    labels: { 6: 'Sena', 5: 'Quina', 4: 'Quadra' } as Record<number, string>,
  };
}

export function buildPedrasProbabilityTable(loteria: LotteryType): PedraProbabilityRow[] {
  const { N, K, minPremio, preco, pedrasRange, faixas, labels } = getLotteryParams(loteria);
  return pedrasRange.map((pedras) => {
    const apostasEquivalentes = nCr(pedras, K);
    const custo = apostasEquivalentes * preco;
    const mediaEsperadaAcertos = (pedras * K) / N;
    const probPrincipal = hypergeometricProb(N, K, pedras, K);
    const chanceUmEm = probPrincipal > 0 ? Math.round(1 / probPrincipal) : Infinity;

    let probQualquerPremio = 0;
    for (let k = minPremio; k <= Math.min(K, pedras); k++) {
      probQualquerPremio += hypergeometricProb(N, K, pedras, k);
    }

    const faixasRows = faixas.map((f) => ({
      acertos: f,
      label: labels[f] || `${f} pts`,
      prob: hypergeometricProb(N, K, pedras, f),
    }));

    return {
      pedras,
      apostasEquivalentes,
      custo,
      mediaEsperadaAcertos,
      probPrincipal,
      chanceUmEm,
      probQualquerPremio,
      faixas: faixasRows,
    };
  });
}

export function getModosAcertoProfiles(loteria: LotteryType): ModoAcertoProfile[] {
  if (loteria === 'lotofacil') {
    return [
      {
        id: 'simples',
        titulo: 'Aposta Simples (15 pedras)',
        pedrasRecomendadas: '15 pedras',
        custoTipico: 'R$ 3,00 / cartão',
        fatorMultiplicador: 'Média: 9,00 acertos (11,4% de prêmio)',
        comoFunciona:
          'Você acerta em média 9 números — exatamente o que ocorreu nos seus jogos reais (#3850=9, #3851=8, #3852=9). Para chegar a 11+, depende de variação positiva de +2 pontos.',
        quandoUsar:
          'Melhor para volume de cartões filtrados com pesos equilibrados sem excluir dezenas frequentes na semana.',
      },
      {
        id: 'desdobramento',
        titulo: 'Desdobramento Oficial (17–18 pedras)',
        pedrasRecomendadas: '17 ou 18 pedras',
        custoTipico: 'R$ 408,00 a R$ 2.448,00',
        fatorMultiplicador: 'Média: 10,20 a 10,80 acertos (42,9%–60,8% de prêmio)',
        comoFunciona:
          'Cada ponto extra desloca toda a curva hipergeométrica para a direita e multiplica prêmios de 11, 12, 13 e 14 pontos em cascata.',
        quandoUsar:
          'Indicado para bolões ou quando sua leitura de 17–18 dezenas já está capturando 13–14 das sorteadas.',
      },
      {
        id: 'fechamento',
        titulo: 'Fechamento Matricial (18/19 pedras)',
        pedrasRecomendadas: '18 pedras em 6 ou 24 jogos',
        custoTipico: 'R$ 18,00 a R$ 72,00',
        fatorMultiplicador: 'Economia de 97,1% a 99,3%',
        comoFunciona:
          'Usa seu grupo de 18 dezenas para subir a média de cobertura, mas substitui 816 cartões por matrizes exatas (13 ou 14 pts garantidos).',
        quandoUsar:
          'Quando você quer jogar com 18 pedras mantendo orçamento enxuto e sem abrir mão de números como 08 e 16.',
      },
      {
        id: 'nucleo_adaptativo',
        titulo: 'Núcleo Fixo + Peso Adaptativo',
        pedrasRecomendadas: '3 a 5 fixas + filtros',
        custoTipico: 'R$ 9,00 a R$ 30,00 (3–10 jogos)',
        fatorMultiplicador: 'Reduz dispersão e evita vícios de exclusão',
        comoFunciona:
          'Rebalanceia automaticamente dezenas omitidas que vêm saindo (ex: 08, 16, 05, 13) e esfria dezenas com 0% de acerto nas suas apostas.',
        quandoUsar:
          'Recomendado após analisar 3+ concursos reais para corrigir desvios de moldura/centro e exclusões excessivas.',
      },
    ];
  }
  if (loteria === 'quina') {
    return [
      {
        id: 'simples',
        titulo: 'Aposta Simples (5 pedras)',
        pedrasRecomendadas: '5 pedras',
        custoTipico: 'R$ 2,50 / cartão',
        fatorMultiplicador: 'Média: 0,31 acerto (1,9% de Duque+)',
        comoFunciona:
          'A expectativa pura é de apenas 0,31 acerto por volante. Seu histórico real (3 acertos em 3 jogos = 1,00/jogo e Duque R$ 3,72) superou 3,2× a média aleatória.',
        quandoUsar:
          'Bom custo-benefício quando combinado com múltiplas variações dispersas nos 4 quadrantes e fuga de vizinhos ±1.',
      },
      {
        id: 'desdobramento',
        titulo: 'Volante Múltiplo (7–8 pedras)',
        pedrasRecomendadas: '7 ou 8 pedras',
        custoTipico: 'R$ 52,50 a R$ 140,00',
        fatorMultiplicador: 'Chance de Duque+ sobe para 4,2%–6,0%',
        comoFunciona:
          'Aumentar para 7 ou 8 pedras dobra a média esperada de acertos e multiplica Duques e Ternos quando 2–3 dezenas caem no grupo.',
        quandoUsar:
          'Útil quando você tem boa leitura de região/quadrante (como 16-29 e 24), mas sofre com dezenas na trave (±1).',
      },
      {
        id: 'fechamento',
        titulo: 'Fechamento de Quadra (8–10 pedras)',
        pedrasRecomendadas: '8 pedras (5j) ou 10 pedras (14j)',
        custoTipico: 'R$ 12,50 a R$ 35,00',
        fatorMultiplicador: 'Economia de 91,1% a 94,4%',
        comoFunciona:
          'Garante 100% Terno/Quadra se as 5 sorteadas caírem no pool de 8 ou 10 pedras, evitando pagar R$ 140–630 no volante único.',
        quandoUsar:
          'Ideal para atacar Terno e Quadra com orçamento controlado usando suas dezenas mais assertivas.',
      },
      {
        id: 'nucleo_adaptativo',
        titulo: 'Âncoras + Filtro Anti-Trave',
        pedrasRecomendadas: '1 a 2 fixas + dispersão',
        custoTipico: 'R$ 7,50 a R$ 25,00 (3–10 jogos)',
        fatorMultiplicador: 'Mantém dupla 16-29 / 09-24 com cobertura lateral',
        comoFunciona:
          'Preserva as dezenas onde você teve acerto real (16, 24, 29) e evita concentrar dezenas consecutivas (74-75) ou mesmo final.',
        quandoUsar:
          'Sempre que quiser transformar jogos de 1 acerto isolado em Duques e Ternos consistentes.',
      },
    ];
  }
  return [
    {
      id: 'simples',
      titulo: 'Aposta Simples (6 pedras)',
      pedrasRecomendadas: '6 pedras',
      custoTipico: 'R$ 6,00 / cartão',
      fatorMultiplicador: 'Média: 0,60 acerto (0,044% Quadra+)',
      comoFunciona:
        'Com 6 pedras em 60, a chance de Quadra é de 1 em 2.332. No concurso #3097 você acertou 1 dezena (37, acima de 31), superando a média de 0,60.',
      quandoUsar:
        'Para jogos individuais econômicos respeitando soma 130–236, 4 quadrantes e evitando as menos sorteadas (26, 21, 55).',
    },
    {
      id: 'desdobramento',
      titulo: 'Volante Múltiplo (8–9 pedras)',
      pedrasRecomendadas: '8 ou 9 pedras',
      custoTipico: 'R$ 168,00 a R$ 504,00',
      fatorMultiplicador: 'Quadra sobe de 1:2.332 para 1:34 (9 pedras)',
      comoFunciona:
        'Passar de 6 para 9 pedras multiplica suas combinações em 84× e reduz drasticamente o risco de errar por apenas 1 quadrante.',
      quandoUsar:
        'Estratégia padrão de bolões quando há verba compartilhada em cotas.',
    },
    {
      id: 'fechamento',
      titulo: 'Fechamento de Quadra (9–12 pedras)',
      pedrasRecomendadas: '9 ou 10 pedras (3j) · 12 pedras (6j)',
      custoTipico: 'R$ 18,00 a R$ 36,00',
      fatorMultiplicador: 'Economia de 96,4% a 99,4%',
      comoFunciona:
        'Cobre 9, 10 ou 12 dezenas com apenas 3 a 6 apostas simples garantindo Quadra se as 6 sorteadas estiverem no grupo.',
      quandoUsar:
        'Melhor relação risco/custo para cobrir vizinhos e todos os 4 quadrantes sem pagar o desdobramento integral.',
    },
    {
      id: 'nucleo_adaptativo',
      titulo: 'Seleção Adaptativa (Fuga 26/21/55)',
      pedrasRecomendadas: '1 fixa + Top 10 + Q1–Q4',
      custoTipico: 'R$ 18,00 a R$ 60,00 (3–10 jogos)',
      fatorMultiplicador: 'Corrige concentração em linha/par consecutivo',
      comoFunciona:
        'No #3097 o par consecutivo 37-38 e a dezena fria 26 reduziram a cobertura de linha 1 e linha 6 (08, 12, 60). O modo adaptativo distribui nas 6 linhas.',
      quandoUsar:
        'Para criar jogos equilibrados em todos os quadrantes com foco em Quadra e Quina.',
    },
  ];
}

export interface BetComparisonDetail {
  bet: RealBetRecord;
  acertosList: number[];
  errosList: number[];
  omitidasList: number[];
  vizinhosTrave: { jogada: number; sorteada: number }[];
  esperadoAleatorio: number;
  desvioEsperado: number;
  somaJogada: number;
  somaSorteada: number;
  imparesJogados: number;
  imparesSorteados: number;
  molduraJogada?: number;
  molduraSorteada?: number;
}

export interface NumberHitMissStat {
  dezena: number;
  vezesJogada: number;
  acertos: number;
  erros: number;
  vezesSorteada: number;
  omissoesCustosas: number;
  vizinhosTrave: number;
  taxaAcerto: number; // 0..1 when played
  pesoAdaptativo: number; // multiplier for generator
  status: 'ancora' | 'omitida_quente' | 'fria_erro' | 'neutra';
}

export interface DiagnosticInsight {
  id: string;
  tipo: 'alerta' | 'positivo' | 'ajuste';
  titulo: string;
  detalhe: string;
}

export interface AdaptiveProfileSummary {
  loteria: LotteryType;
  totalApostasAnalisadas: number;
  totalAcertos: number;
  totalErros: number;
  mediaAcertosReal: number;
  mediaEsperadaAleatoria: number;
  indiceEficiencia: number; // actual / expected
  totalPremio: number;
  totalTravesVizinhos: number;
  betDetails: BetComparisonDetail[];
  numberStats: NumberHitMissStat[];
  diagnosticos: DiagnosticInsight[];
  sugeridasFixas: number[];
  sugeridasEvitar: number[];
  omitidasParaIncluir: number[];
  ultimoConcursoReal: number[];
  adaptiveWeights: Record<number, number>;
}

const MOLDURA_SET = new Set(LOTOFACIL_META.moldura);

export function analyzeRealBets(
  allBets: RealBetRecord[],
  loteria: LotteryType
): AdaptiveProfileSummary {
  const bets = allBets
    .filter((b) => b.loteria === loteria)
    .sort((a, b) => b.concurso - a.concurso);
  const { N, K } = getLotteryParams(loteria);

  const officialTopSet = new Set(
    (loteria === 'lotofacil'
      ? LOTOFACIL_TOP10
      : loteria === 'quina'
      ? QUINA_TOP10
      : MEGASENA_TOP10
    ).map((x) => x.dezena)
  );

  const statsMap: Record<
    number,
    {
      vezesJogada: number;
      acertos: number;
      erros: number;
      vezesSorteada: number;
      omissoesCustosas: number;
      vizinhosTrave: number;
    }
  > = {};

  for (let n = 1; n <= N; n++) {
    statsMap[n] = {
      vezesJogada: 0,
      acertos: 0,
      erros: 0,
      vezesSorteada: 0,
      omissoesCustosas: 0,
      vizinhosTrave: 0,
    };
  }

  let totalAcertos = 0;
  let totalErros = 0;
  let totalEsperado = 0;
  let totalPremio = 0;
  let totalTravesVizinhos = 0;

  const betDetails: BetComparisonDetail[] = bets.map((bet) => {
    const jogSet = new Set(bet.jogadas);
    const sorSet = new Set(bet.sorteadas);
    const acertosList = bet.jogadas.filter((n) => sorSet.has(n)).sort((a, b) => a - b);
    const errosList = bet.jogadas.filter((n) => !sorSet.has(n)).sort((a, b) => a - b);
    const omitidasList = bet.sorteadas.filter((n) => !jogSet.has(n)).sort((a, b) => a - b);

    const vizinhosTrave: { jogada: number; sorteada: number }[] = [];
    for (const j of errosList) {
      for (const s of omitidasList) {
        if (Math.abs(j - s) === 1) {
          vizinhosTrave.push({ jogada: j, sorteada: s });
        }
      }
    }

    for (const j of bet.jogadas) {
      if (statsMap[j]) {
        statsMap[j].vezesJogada++;
        if (sorSet.has(j)) statsMap[j].acertos++;
        else statsMap[j].erros++;
      }
    }
    for (const s of bet.sorteadas) {
      if (statsMap[s]) {
        statsMap[s].vezesSorteada++;
        if (!jogSet.has(s)) statsMap[s].omissoesCustosas++;
      }
    }
    for (const v of vizinhosTrave) {
      if (statsMap[v.sorteada]) {
        statsMap[v.sorteada].vizinhosTrave++;
      }
    }

    const esperadoAleatorio = (bet.jogadas.length * bet.sorteadas.length) / N;
    const acertosCount = acertosList.length;
    totalAcertos += acertosCount;
    totalErros += errosList.length;
    totalEsperado += esperadoAleatorio;
    totalPremio += bet.premio || 0;
    totalTravesVizinhos += vizinhosTrave.length;

    const somaJogada = bet.jogadas.reduce((a, b) => a + b, 0);
    const somaSorteada = bet.sorteadas.reduce((a, b) => a + b, 0);
    const imparesJogados = bet.jogadas.filter((n) => n % 2 !== 0).length;
    const imparesSorteados = bet.sorteadas.filter((n) => n % 2 !== 0).length;

    return {
      bet,
      acertosList,
      errosList,
      omitidasList,
      vizinhosTrave,
      esperadoAleatorio,
      desvioEsperado: acertosCount - esperadoAleatorio,
      somaJogada,
      somaSorteada,
      imparesJogados,
      imparesSorteados,
      molduraJogada:
        loteria === 'lotofacil'
          ? bet.jogadas.filter((n) => MOLDURA_SET.has(n)).length
          : undefined,
      molduraSorteada:
        loteria === 'lotofacil'
          ? bet.sorteadas.filter((n) => MOLDURA_SET.has(n)).length
          : undefined,
    };
  });

  const totalBets = bets.length;
  const adaptiveWeights: Record<number, number> = {};
  const numberStats: NumberHitMissStat[] = [];

  for (let n = 1; n <= N; n++) {
    const s = statsMap[n];
    const taxaAcerto = s.vezesJogada > 0 ? s.acertos / s.vezesJogada : 0;

    // Bayesian / Laplace-smoothed adaptive weight balancing:
    // 1) official top10 gentle prior (+0.15)
    // 2) costly omissions recovery (+0.45 scaled by bet count)
    // 3) confirmed hit anchors (+0.30)
    // 4) near-miss neighbors (+0.10)
    // 5) cooling down chronic 0-hit misses (-0.32)
    let w = 1.0;
    if (officialTopSet.has(n)) w += 0.16;
    if (totalBets > 0) {
      w += 0.55 * (s.omissoesCustosas / totalBets);
      if (s.vezesJogada > 0) {
        const smoothedHit = (s.acertos + 0.3) / (s.vezesJogada + 1);
        const baseline = K / N;
        w += 0.4 * (smoothedHit - baseline);
      }
      if (s.erros >= 2 && s.acertos === 0) {
        w -= 0.35 * Math.min(1, s.erros / Math.max(2, totalBets));
      }
      if (s.vizinhosTrave > 0) {
        w += 0.12 * Math.min(2, s.vizinhosTrave);
      }
    }

    const pesoAdaptativo = Number(Math.max(0.45, Math.min(2.2, w)).toFixed(2));
    adaptiveWeights[n] = pesoAdaptativo;

    let status: NumberHitMissStat['status'] = 'neutra';
    if (s.acertos > 0 && s.acertos >= s.erros && s.vezesSorteada >= 1) {
      status = 'ancora';
    } else if (s.omissoesCustosas >= Math.max(1, Math.ceil(totalBets * 0.5)) && s.omissoesCustosas > s.acertos) {
      status = 'omitida_quente';
    } else if (s.erros >= 2 && s.acertos === 0) {
      status = 'fria_erro';
    }

    numberStats.push({
      dezena: n,
      vezesJogada: s.vezesJogada,
      acertos: s.acertos,
      erros: s.erros,
      vezesSorteada: s.vezesSorteada,
      omissoesCustosas: s.omissoesCustosas,
      vizinhosTrave: s.vizinhosTrave,
      taxaAcerto,
      pesoAdaptativo,
      status,
    });
  }

  // Diagnostic insights
  const diagnosticos: DiagnosticInsight[] = [];
  const mediaAcertosReal = totalBets > 0 ? totalAcertos / totalBets : 0;
  const mediaEsperadaAleatoria = totalBets > 0 ? totalEsperado / totalBets : (K * K) / N;
  const indiceEficiencia =
    mediaEsperadaAleatoria > 0 ? mediaAcertosReal / mediaEsperadaAleatoria : 1;

  if (totalBets > 0) {
    if (indiceEficiencia >= 1.15) {
      diagnosticos.push({
        id: 'eff-high',
        tipo: 'positivo',
        titulo: `Desempenho ${indiceEficiencia.toFixed(1).replace('.', ',')}× acima da média aleatória`,
        detalhe: `Seus ${totalBets} jogos tiveram média de ${mediaAcertosReal
          .toFixed(2)
          .replace('.', ',')} acertos vs. ${mediaEsperadaAleatoria
          .toFixed(2)
          .replace('.', ',')} esperados ao acaso${
          totalPremio > 0 ? `, com R$ ${totalPremio.toFixed(2).replace('.', ',')} em prêmios` : ''
        }.`,
      });
    } else if (indiceEficiencia < 0.98) {
      diagnosticos.push({
        id: 'eff-low',
        tipo: 'alerta',
        titulo: `Média de ${mediaAcertosReal.toFixed(2).replace('.', ',')} acertos abaixo do esperado (${mediaEsperadaAleatoria
          .toFixed(2)
          .replace('.', ',')})`,
        detalhe:
          'Algumas exclusões ou concentrações repetidas estão reduzindo seu rendimento abaixo da curva hipergeométrica padrão. Veja os pontos de correção abaixo.',
      });
    } else {
      diagnosticos.push({
        id: 'eff-neutral',
        tipo: 'ajuste',
        titulo: `Rendimento alinhado à curva esperada (${mediaAcertosReal
          .toFixed(2)
          .replace('.', ',')} acertos/jogo)`,
        detalhe: `Com base nos ${totalBets} jogos analisados, o ajuste fino de omissões e vizinhos ajuda a empurrar 1 a 2 acertos extras para a faixa premiada.`,
      });
    }
  }

  const hotOmissions = [...numberStats]
    .filter((s) => s.omissoesCustosas > 0)
    .sort((a, b) => b.omissoesCustosas - a.omissoesCustosas || b.vezesSorteada - a.vezesSorteada)
    .slice(0, 5);

  if (hotOmissions.length > 0 && hotOmissions[0].omissoesCustosas >= 2) {
    const topOm = hotOmissions.filter((x) => x.omissoesCustosas >= 2);
    diagnosticos.push({
      id: 'omissions',
      tipo: 'alerta',
      titulo: `Omissões custosas: dezenas ${topOm.map((x) => pad2(x.dezena)).join(', ')} saíram sem estarem no jogo`,
      detalhe: `Nos concursos analisados, essas dezenas foram sorteadas repetidamente enquanto ficaram de fora dos seus bilhetes. O modo Adaptativo eleva o peso delas automaticamente.`,
    });
  }

  const coldMisses = [...numberStats]
    .filter((s) => s.erros >= 2 && s.acertos === 0)
    .sort((a, b) => b.erros - a.erros)
    .slice(0, 5);

  if (coldMisses.length > 0) {
    diagnosticos.push({
      id: 'cold-misses',
      tipo: 'ajuste',
      titulo: `Dezenas frias nas suas apostas: ${coldMisses
        .map((x) => `${pad2(x.dezena)} (0/${x.vezesJogada})`)
        .join(', ')}`,
      detalhe:
        'Essas dezenas foram repetidas nos seus jogos sem pontuar nos concursos conferidos. Recomendamos reduzir a exposição ou alterná-las no Gerador.',
    });
  }

  if (totalTravesVizinhos > 0) {
    diagnosticos.push({
      id: 'trave-vizinhos',
      tipo: 'ajuste',
      titulo: `${totalTravesVizinhos} acertos na trave (diferença de ±1 dezena)`,
      detalhe:
        'Várias dezenas sorteadas ficaram a exatamente 1 número de distância das suas escolhas (ex: jogar 02 quando saiu 03). Aumentar pedras ou usar fechamento reduz essa perda.',
    });
  }

  if (loteria === 'lotofacil' && betDetails.length > 0) {
    const maxMolduraJogada = Math.max(...betDetails.map((d) => d.molduraJogada ?? 0));
    const avgMolduraSort =
      betDetails.reduce((acc, d) => acc + (d.molduraSorteada ?? 0), 0) / betDetails.length;
    if (maxMolduraJogada >= 12) {
      diagnosticos.push({
        id: 'moldura-drift',
        tipo: 'alerta',
        titulo: `Excesso na moldura (até ${maxMolduraJogada}M) vs. média sorteada (${avgMolduraSort
          .toFixed(1)
          .replace('.', ',')}M)`,
        detalhe:
          'Jogos com 12 dezenas na moldura deixam apenas 3 no centro, enquanto os sorteios recentes saíram mais equilibrados no miolo. Mantenha o filtro entre 9 e 11 na moldura.',
      });
    }
  }

  const sugeridasFixas = [...numberStats]
    .filter((s) => s.acertos > 0 || s.omissoesCustosas >= 2)
    .sort((a, b) => b.pesoAdaptativo - a.pesoAdaptativo || b.acertos - a.acertos)
    .slice(0, loteria === 'lotofacil' ? 4 : 2)
    .map((s) => s.dezena)
    .sort((a, b) => a - b);

  const sugeridasEvitar = coldMisses.slice(0, 3).map((s) => s.dezena).sort((a, b) => a - b);
  const omitidasParaIncluir = hotOmissions.slice(0, 4).map((s) => s.dezena).sort((a, b) => a - b);
  const ultimoConcursoReal = bets[0]?.sorteadas ? [...bets[0].sorteadas] : [];

  return {
    loteria,
    totalApostasAnalisadas: totalBets,
    totalAcertos,
    totalErros,
    mediaAcertosReal,
    mediaEsperadaAleatoria,
    indiceEficiencia,
    totalPremio,
    totalTravesVizinhos,
    betDetails,
    numberStats,
    diagnosticos,
    sugeridasFixas,
    sugeridasEvitar,
    omitidasParaIncluir,
    ultimoConcursoReal,
    adaptiveWeights,
  };
}

export interface GeneratedVsRealComparison {
  totalJogosSalvos: number;
  totalConcursosReferencia: number;
  mediaAcertosGerador: number;
  mediaAcertosReais: number;
  melhorAcertoGerador: number;
  jogosPremiadosNaComparacao: number;
  detalhesPorJogo: {
    game: GeneratedGame;
    melhorConcurso: number;
    melhorAcertos: number;
    acertosPorConcurso: { concurso: number; acertos: number; premiado: boolean }[];
  }[];
}

export function compareGeneratedWithDraws(
  generatedGames: GeneratedGame[],
  realBets: RealBetRecord[],
  loteria: LotteryType
): GeneratedVsRealComparison {
  const { minPremio } = getLotteryParams(loteria);
  const games = generatedGames.filter((g) => g.loteria === loteria);

  // Deduplicate official draws by concurso
  const drawsMap = new Map<number, number[]>();
  const relevantBets = realBets.filter((b) => b.loteria === loteria);
  for (const b of relevantBets) {
    if (!drawsMap.has(b.concurso) && b.sorteadas.length > 0) {
      drawsMap.set(b.concurso, b.sorteadas);
    }
  }
  const draws = Array.from(drawsMap.entries())
    .map(([concurso, sorteadas]) => ({ concurso, sorteadas }))
    .sort((a, b) => b.concurso - a.concurso);

  const mediaAcertosReais =
    relevantBets.length > 0
      ? relevantBets.reduce((acc, b) => acc + b.acertos, 0) / relevantBets.length
      : 0;

  let sumHits = 0;
  let countChecks = 0;
  let melhorAcertoGerador = 0;
  let jogosPremiadosNaComparacao = 0;

  const detalhesPorJogo = games.slice(0, 30).map((game) => {
    const gSet = new Set(game.dezenas);
    let melhorConcurso = draws[0]?.concurso ?? 0;
    let melhorAcertos = -1;
    let premiouAlgum = false;

    const acertosPorConcurso = draws.map((d) => {
      const acertos = d.sorteadas.filter((n) => gSet.has(n)).length;
      const premiado = acertos >= minPremio;
      if (premiado) premiouAlgum = true;
      sumHits += acertos;
      countChecks++;
      if (acertos > melhorAcertos) {
        melhorAcertos = acertos;
        melhorConcurso = d.concurso;
      }
      if (acertos > melhorAcertoGerador) {
        melhorAcertoGerador = acertos;
      }
      return { concurso: d.concurso, acertos, premiado };
    });

    if (premiouAlgum) jogosPremiadosNaComparacao++;

    return {
      game,
      melhorConcurso,
      melhorAcertos: Math.max(0, melhorAcertos),
      acertosPorConcurso,
    };
  });

  return {
    totalJogosSalvos: games.length,
    totalConcursosReferencia: draws.length,
    mediaAcertosGerador: countChecks > 0 ? sumHits / countChecks : 0,
    mediaAcertosReais,
    melhorAcertoGerador,
    jogosPremiadosNaComparacao,
    detalhesPorJogo,
  };
}

// --- Full Historical Benchmark (Bitmask-accelerated across all 14,133+ contests) ---

function encodeMasks(nums: number[]): [number, number, number] {
  let m0 = 0;
  let m1 = 0;
  let m2 = 0;
  for (let i = 0; i < nums.length; i++) {
    const n = nums[i];
    if (n >= 1 && n <= 30) m0 |= 1 << (n - 1);
    else if (n >= 31 && n <= 60) m1 |= 1 << (n - 31);
    else if (n >= 61 && n <= 80) m2 |= 1 << (n - 61);
  }
  return [m0, m1, m2];
}

function popcount32(x: number): number {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export interface GameHistoricalPerformance {
  game: GeneratedGame;
  totalConcursosAvaliados: number;
  mediaAcertos: number;
  taxaAcertoDezenasPct: number;
  totalPremiosHistoricos: number;
  taxaPremiacaoPct: number;
  melhorAcerto: number;
  melhorConcurso: number;
  faixas: Record<number, number>;
  ultimoConcurso: { concurso: number; acertos: number; premiado: boolean } | null;
  ultimos10Premios: number;
  ultimos10Media: number;
}

export interface CategorySystemBenchmark {
  loteria: LotteryType;
  totalJogos: number;
  totalConcursos: number;
  totalCruzamentos: number;
  ultimoConcurso: { concurso: number; data: string; dezenas: number[] } | null;
  mediaAcertosHistorica: number;
  mediaAcertosAleatoria: number;
  taxaAcertoDezenasPct: number;
  taxaPremiacaoRealPct: number;
  taxaPremiacaoTeoricaPct: number;
  indiceEficienciaPct: number;
  jogosComPremioPct: number;
  totalPremiosHistoricos: number;
  faixasAcumuladas: { acertos: number; label: string; quantidade: number }[];
  ultimos10MediaAcertos: number;
  ultimos10TaxaPremiacaoPct: number;
  porJogo: GameHistoricalPerformance[];
}

export interface GlobalSystemBenchmark {
  lotofacil: CategorySystemBenchmark;
  quina: CategorySystemBenchmark;
  megasena: CategorySystemBenchmark;
  totalJogosSistema: number;
  totalConcursosSistema: number;
  totalCruzamentosSistema: number;
  totalPremiosSistema: number;
  taxaPremiacaoGeralPct: number;
  taxaAcertoMediaGeralPct: number;
}

export function computeCategoryBenchmark(
  loteria: LotteryType,
  generatedGames: GeneratedGame[],
  historicalDraws: { concurso: number; data: string; dezenas: number[] }[],
  realBets: RealBetRecord[]
): CategorySystemBenchmark {
  const { N, K, minPremio, faixas, labels } = getLotteryParams(loteria);
  const games = generatedGames.filter((g) => g.loteria === loteria);

  // Merge historicalDraws with any extra contest draws added manually in realBets
  const drawMap = new Map<number, { concurso: number; data: string; dezenas: number[] }>();
  for (const d of historicalDraws) {
    drawMap.set(d.concurso, d);
  }
  for (const b of realBets) {
    if (b.loteria === loteria && b.sorteadas.length === K && !drawMap.has(b.concurso)) {
      drawMap.set(b.concurso, {
        concurso: b.concurso,
        data: b.dataAposta.split(' ')[0] || '',
        dezenas: b.sorteadas,
      });
    }
  }

  const allDraws = Array.from(drawMap.values()).sort((a, b) => b.concurso - a.concurso);
  const totalConcursos = allDraws.length;

  let taxaPremiacaoTeoricaPct = 0;
  for (let k = minPremio; k <= K; k++) {
    taxaPremiacaoTeoricaPct += hypergeometricProb(N, K, K, k) * 100;
  }
  const mediaAcertosAleatoria = (K * K) / N;

  const faixasTotals: Record<number, number> = {};
  for (const f of faixas) faixasTotals[f] = 0;

  if (games.length === 0 || totalConcursos === 0) {
    return {
      loteria,
      totalJogos: games.length,
      totalConcursos,
      totalCruzamentos: 0,
      ultimoConcurso: allDraws[0] ?? null,
      mediaAcertosHistorica: 0,
      mediaAcertosAleatoria,
      taxaAcertoDezenasPct: 0,
      taxaPremiacaoRealPct: 0,
      taxaPremiacaoTeoricaPct,
      indiceEficienciaPct: 100,
      jogosComPremioPct: 0,
      totalPremiosHistoricos: 0,
      faixasAcumuladas: faixas.map((f) => ({
        acertos: f,
        label: labels[f] || `${f} pts`,
        quantidade: 0,
      })),
      ultimos10MediaAcertos: 0,
      ultimos10TaxaPremiacaoPct: 0,
      porJogo: [],
    };
  }

  // Pre-encode all draws into 30-bit bitmasks for instant scanning
  const drawCount = allDraws.length;
  const dM0 = new Int32Array(drawCount);
  const dM1 = new Int32Array(drawCount);
  const dM2 = new Int32Array(drawCount);
  for (let i = 0; i < drawCount; i++) {
    const [m0, m1, m2] = encodeMasks(allDraws[i].dezenas);
    dM0[i] = m0;
    dM1[i] = m1;
    dM2[i] = m2;
  }

  let globalHitsSum = 0;
  let globalPrizesSum = 0;
  let globalRecent10Hits = 0;
  let globalRecent10Prizes = 0;
  let gamesWithAtLeastOnePrize = 0;
  const recentLimit = Math.min(10, drawCount);

  const porJogo: GameHistoricalPerformance[] = games.map((game) => {
    const [g0, g1, g2] = encodeMasks(game.dezenas);
    let gameHits = 0;
    let gamePrizes = 0;
    let melhorAcerto = 0;
    let melhorConcurso = allDraws[0].concurso;
    let recent10Hits = 0;
    let recent10Prizes = 0;
    let ultimoConcursoHits = 0;
    const gameFaixas: Record<number, number> = {};
    for (const f of faixas) gameFaixas[f] = 0;

    for (let i = 0; i < drawCount; i++) {
      const hits =
        popcount32(g0 & dM0[i]) + popcount32(g1 & dM1[i]) + popcount32(g2 & dM2[i]);

      gameHits += hits;
      if (i === 0) ultimoConcursoHits = hits;
      if (i < recentLimit) {
        recent10Hits += hits;
        if (hits >= minPremio) recent10Prizes++;
      }
      if (hits > melhorAcerto) {
        melhorAcerto = hits;
        melhorConcurso = allDraws[i].concurso;
      }
      if (hits >= minPremio) {
        gamePrizes++;
        gameFaixas[hits] = (gameFaixas[hits] || 0) + 1;
        faixasTotals[hits] = (faixasTotals[hits] || 0) + 1;
      }
    }

    globalHitsSum += gameHits;
    globalPrizesSum += gamePrizes;
    globalRecent10Hits += recent10Hits;
    globalRecent10Prizes += recent10Prizes;
    if (gamePrizes > 0) gamesWithAtLeastOnePrize++;

    const mediaAcertos = gameHits / drawCount;
    return {
      game,
      totalConcursosAvaliados: drawCount,
      mediaAcertos,
      taxaAcertoDezenasPct: (mediaAcertos / K) * 100,
      totalPremiosHistoricos: gamePrizes,
      taxaPremiacaoPct: (gamePrizes / drawCount) * 100,
      melhorAcerto,
      melhorConcurso,
      faixas: gameFaixas,
      ultimoConcurso: {
        concurso: allDraws[0].concurso,
        acertos: ultimoConcursoHits,
        premiado: ultimoConcursoHits >= minPremio,
      },
      ultimos10Premios: recent10Prizes,
      ultimos10Media: recentLimit > 0 ? recent10Hits / recentLimit : 0,
    };
  });

  porJogo.sort(
    (a, b) =>
      b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
      b.melhorAcerto - a.melhorAcerto ||
      b.mediaAcertos - a.mediaAcertos
  );

  const totalCruzamentos = games.length * drawCount;
  const mediaAcertosHistorica = globalHitsSum / totalCruzamentos;
  const taxaAcertoDezenasPct = (mediaAcertosHistorica / K) * 100;
  const taxaPremiacaoRealPct = (globalPrizesSum / totalCruzamentos) * 100;
  const indiceEficienciaPct =
    taxaPremiacaoTeoricaPct > 0
      ? (taxaPremiacaoRealPct / taxaPremiacaoTeoricaPct) * 100
      : 100;

  return {
    loteria,
    totalJogos: games.length,
    totalConcursos: drawCount,
    totalCruzamentos,
    ultimoConcurso: allDraws[0] ?? null,
    mediaAcertosHistorica,
    mediaAcertosAleatoria,
    taxaAcertoDezenasPct,
    taxaPremiacaoRealPct,
    taxaPremiacaoTeoricaPct,
    indiceEficienciaPct,
    jogosComPremioPct: (gamesWithAtLeastOnePrize / games.length) * 100,
    totalPremiosHistoricos: globalPrizesSum,
    faixasAcumuladas: faixas.map((f) => ({
      acertos: f,
      label: labels[f] || `${f} pts`,
      quantidade: faixasTotals[f] || 0,
    })),
    ultimos10MediaAcertos:
      recentLimit > 0 ? globalRecent10Hits / (games.length * recentLimit) : 0,
    ultimos10TaxaPremiacaoPct:
      recentLimit > 0 ? (globalRecent10Prizes / (games.length * recentLimit)) * 100 : 0,
    porJogo,
  };
}

export function computeGlobalSystemBenchmark(
  generatedGames: GeneratedGame[],
  historicalDb: {
    lotofacil: { concurso: number; data: string; dezenas: number[] }[];
    quina: { concurso: number; data: string; dezenas: number[] }[];
    megasena: { concurso: number; data: string; dezenas: number[] }[];
  },
  realBets: RealBetRecord[]
): GlobalSystemBenchmark {
  const lotofacil = computeCategoryBenchmark(
    'lotofacil',
    generatedGames,
    historicalDb.lotofacil,
    realBets
  );
  const quina = computeCategoryBenchmark(
    'quina',
    generatedGames,
    historicalDb.quina,
    realBets
  );
  const megasena = computeCategoryBenchmark(
    'megasena',
    generatedGames,
    historicalDb.megasena,
    realBets
  );

  const totalJogosSistema = lotofacil.totalJogos + quina.totalJogos + megasena.totalJogos;
  const totalConcursosSistema =
    lotofacil.totalConcursos + quina.totalConcursos + megasena.totalConcursos;
  const totalCruzamentosSistema =
    lotofacil.totalCruzamentos + quina.totalCruzamentos + megasena.totalCruzamentos;
  const totalPremiosSistema =
    lotofacil.totalPremiosHistoricos +
    quina.totalPremiosHistoricos +
    megasena.totalPremiosHistoricos;

  const taxaPremiacaoGeralPct =
    totalCruzamentosSistema > 0 ? (totalPremiosSistema / totalCruzamentosSistema) * 100 : 0;

  const activeCategories = [lotofacil, quina, megasena].filter((c) => c.totalCruzamentos > 0);
  const taxaAcertoMediaGeralPct =
    activeCategories.length > 0
      ? activeCategories.reduce((acc, c) => acc + c.taxaAcertoDezenasPct, 0) /
        activeCategories.length
      : 0;

  return {
    lotofacil,
    quina,
    megasena,
    totalJogosSistema,
    totalConcursosSistema,
    totalCruzamentosSistema,
    totalPremiosSistema,
    taxaPremiacaoGeralPct,
    taxaAcertoMediaGeralPct,
  };
}

export type HistoricalSuggestionTierId = 'quadra' | 'quina' | 'sena' | 'lotofacil';

export interface HistoricalHitSuggestionItem {
  game: GeneratedGame;
  loteria: LotteryType;
  tierId: HistoricalSuggestionTierId;
  tierLabel: string;
  quantidadeAcertosNaFaixa: number;
  melhorAcerto: number;
  melhorConcurso: number;
  ultimoConcurso: { concurso: number; acertos: number; premiado: boolean } | null;
  totalPremiosHistoricos: number;
  taxaPremiacaoPct: number;
  mediaAcertos: number;
  faixasResumo: string;
  destaqueUltimoConcurso: boolean;
  destaqueMelhorMarca: boolean;
}

export interface HistoricalSuggestionGroup {
  id: HistoricalSuggestionTierId;
  titulo: string;
  subtitulo: string;
  totalConfirmados: number;
  totalJogosAvaliados: number;
  itens: HistoricalHitSuggestionItem[];
  proximosCandidatos: HistoricalHitSuggestionItem[];
}

export interface HistoricalHitSuggestionsResult {
  quadra: HistoricalSuggestionGroup;
  quina: HistoricalSuggestionGroup;
  sena: HistoricalSuggestionGroup;
  lotofacil: HistoricalSuggestionGroup;
  totalSugestoesHistoricas: number;
  grupos: HistoricalSuggestionGroup[];
}

function formatFaixasResumo(loteria: LotteryType, faixas: Record<number, number>): string {
  const { faixas: tiers, labels } = getLotteryParams(loteria);
  const parts = tiers
    .filter((t) => (faixas[t] ?? 0) > 0)
    .map((t) => `${(faixas[t] ?? 0).toLocaleString('pt-BR')}× ${labels[t] || `${t} pts`}`);
  return parts.join(' · ') || 'Sem faixa premiada';
}

function getTierLabel(loteria: LotteryType, melhorAcerto: number, targetHits?: number): string {
  if (loteria === 'lotofacil') {
    return melhorAcerto >= 11 ? `${melhorAcerto} pts (Lotofácil)` : `${melhorAcerto} pts`;
  }
  const hits = targetHits ?? melhorAcerto;
  if (hits === 6) return 'Sena (6 acertos)';
  if (hits === 5) return 'Quina (5 acertos)';
  if (hits === 4) return 'Quadra (4 acertos)';
  if (hits === 3) return 'Terno (3 acertos)';
  if (hits === 2) return 'Duque (2 acertos)';
  return `${hits} acertos`;
}

export function extractHistoricalHitSuggestions(
  globalBenchmark: GlobalSystemBenchmark,
  limitPerGroup = 10
): HistoricalHitSuggestionsResult {
  const mqPool = [...globalBenchmark.megasena.porJogo, ...globalBenchmark.quina.porJogo];
  const lfPool = [...globalBenchmark.lotofacil.porJogo];
  const msPool = [...globalBenchmark.megasena.porJogo];

  // 1. Quadra (4 acertos em Mega-Sena ou Quina)
  const quadraConfirmedRaw = mqPool
    .filter(
      (item) =>
        (item.faixas[4] ?? 0) > 0 ||
        item.melhorAcerto === 4 ||
        (item.ultimoConcurso?.acertos ?? 0) === 4
    )
    .sort(
      (a, b) =>
        (b.faixas[4] ?? 0) - (a.faixas[4] ?? 0) ||
        ((b.ultimoConcurso?.acertos ?? 0) === 4 ? 1 : 0) -
          ((a.ultimoConcurso?.acertos ?? 0) === 4 ? 1 : 0) ||
        (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
        b.melhorAcerto - a.melhorAcerto ||
        b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
        b.mediaAcertos - a.mediaAcertos
    );

  const quadraFallbackRaw =
    quadraConfirmedRaw.length === 0
      ? [...mqPool]
          .filter((item) => item.melhorAcerto > 0 || (item.ultimoConcurso?.acertos ?? 0) > 0)
          .sort(
            (a, b) =>
              b.melhorAcerto - a.melhorAcerto ||
              (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
              b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
              b.mediaAcertos - a.mediaAcertos
          )
      : [];

  // 2. Quina (5 acertos em Mega-Sena ou Quina)
  const quinaConfirmedRaw = mqPool
    .filter(
      (item) =>
        (item.faixas[5] ?? 0) > 0 ||
        item.melhorAcerto === 5 ||
        (item.ultimoConcurso?.acertos ?? 0) === 5
    )
    .sort(
      (a, b) =>
        (b.faixas[5] ?? 0) - (a.faixas[5] ?? 0) ||
        ((b.ultimoConcurso?.acertos ?? 0) === 5 ? 1 : 0) -
          ((a.ultimoConcurso?.acertos ?? 0) === 5 ? 1 : 0) ||
        (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
        b.melhorAcerto - a.melhorAcerto ||
        b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
        b.mediaAcertos - a.mediaAcertos
    );

  const quinaFallbackRaw =
    quinaConfirmedRaw.length === 0
      ? [...mqPool]
          .filter((item) => item.melhorAcerto > 0 || (item.ultimoConcurso?.acertos ?? 0) > 0)
          .sort(
            (a, b) =>
              b.melhorAcerto - a.melhorAcerto ||
              (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
              b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
              b.mediaAcertos - a.mediaAcertos
          )
      : [];

  // 3. Sena (6 acertos na Mega-Sena)
  const senaConfirmedRaw = msPool
    .filter(
      (item) =>
        (item.faixas[6] ?? 0) > 0 ||
        item.melhorAcerto >= 6 ||
        (item.ultimoConcurso?.acertos ?? 0) >= 6
    )
    .sort(
      (a, b) =>
        (b.faixas[6] ?? 0) - (a.faixas[6] ?? 0) ||
        ((b.ultimoConcurso?.acertos ?? 0) >= 6 ? 1 : 0) -
          ((a.ultimoConcurso?.acertos ?? 0) >= 6 ? 1 : 0) ||
        (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
        b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
        b.mediaAcertos - a.mediaAcertos
    );

  const senaFallbackRaw =
    senaConfirmedRaw.length === 0
      ? [...msPool]
          .filter((item) => item.melhorAcerto > 0 || (item.ultimoConcurso?.acertos ?? 0) > 0)
          .sort(
            (a, b) =>
              b.melhorAcerto - a.melhorAcerto ||
              (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
              b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
              b.mediaAcertos - a.mediaAcertos
          )
      : [];

  // 4. Lotofácil (11 a 15 acertos, priorizando Melhor Marca + faixas altas + Último Conc.)
  const lfConfirmedRaw = lfPool
    .filter(
      (item) =>
        item.melhorAcerto >= 11 ||
        item.totalPremiosHistoricos > 0 ||
        (item.ultimoConcurso?.acertos ?? 0) >= 11
    )
    .sort(
      (a, b) =>
        b.melhorAcerto - a.melhorAcerto ||
        (b.faixas[15] ?? 0) - (a.faixas[15] ?? 0) ||
        (b.faixas[14] ?? 0) - (a.faixas[14] ?? 0) ||
        (b.faixas[13] ?? 0) - (a.faixas[13] ?? 0) ||
        (b.faixas[12] ?? 0) - (a.faixas[12] ?? 0) ||
        (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
        b.totalPremiosHistoricos - a.totalPremiosHistoricos ||
        b.mediaAcertos - a.mediaAcertos
    );

  const lfFallbackRaw =
    lfConfirmedRaw.length === 0
      ? [...lfPool].sort(
          (a, b) =>
            b.melhorAcerto - a.melhorAcerto ||
            (b.ultimoConcurso?.acertos ?? 0) - (a.ultimoConcurso?.acertos ?? 0) ||
            b.mediaAcertos - a.mediaAcertos
        )
      : [];

  const mapItem = (
    item: GameHistoricalPerformance,
    tierId: HistoricalSuggestionTierId,
    targetHits: number | undefined,
    maxBestMark: number,
    confirmed: boolean
  ): HistoricalHitSuggestionItem => {
    const qtdNaFaixa =
      tierId === 'lotofacil'
        ? item.totalPremiosHistoricos
        : (targetHits ? item.faixas[targetHits] ?? 0 : 0) ||
          (confirmed && targetHits && item.melhorAcerto >= targetHits ? 1 : 0);

    const destaqueUltimo =
      tierId === 'lotofacil'
        ? (item.ultimoConcurso?.acertos ?? 0) >= 11
        : targetHits !== undefined && (item.ultimoConcurso?.acertos ?? 0) >= targetHits;

    return {
      game: item.game,
      loteria: item.game.loteria,
      tierId,
      tierLabel: confirmed
        ? getTierLabel(item.game.loteria, item.melhorAcerto, targetHits)
        : `Melhor marca: ${getTierLabel(item.game.loteria, item.melhorAcerto)}`,
      quantidadeAcertosNaFaixa: qtdNaFaixa,
      melhorAcerto: item.melhorAcerto,
      melhorConcurso: item.melhorConcurso,
      ultimoConcurso: item.ultimoConcurso,
      totalPremiosHistoricos: item.totalPremiosHistoricos,
      taxaPremiacaoPct: item.taxaPremiacaoPct,
      mediaAcertos: item.mediaAcertos,
      faixasResumo: formatFaixasResumo(item.game.loteria, item.faixas),
      destaqueUltimoConcurso: destaqueUltimo,
      destaqueMelhorMarca: maxBestMark > 0 && item.melhorAcerto === maxBestMark,
    };
  };

  const maxQuadraBest = Math.max(0, ...mqPool.map((i) => i.melhorAcerto));
  const maxQuinaBest = Math.max(0, ...mqPool.map((i) => i.melhorAcerto));
  const maxSenaBest = Math.max(0, ...msPool.map((i) => i.melhorAcerto));
  const maxLfBest = Math.max(0, ...lfPool.map((i) => i.melhorAcerto));

  const quadra: HistoricalSuggestionGroup = {
    id: 'quadra',
    titulo: 'Quadra (4 acertos)',
    subtitulo: 'Jogos da Mega-Sena e Quina com mais quadras em Melhor Marca e Último Conc.',
    totalConfirmados: quadraConfirmedRaw.length,
    totalJogosAvaliados: mqPool.length,
    itens: quadraConfirmedRaw
      .slice(0, limitPerGroup)
      .map((i) => mapItem(i, 'quadra', 4, maxQuadraBest, true)),
    proximosCandidatos: quadraFallbackRaw
      .slice(0, 4)
      .map((i) => mapItem(i, 'quadra', undefined, maxQuadraBest, false)),
  };

  const quina: HistoricalSuggestionGroup = {
    id: 'quina',
    titulo: 'Quina (5 acertos)',
    subtitulo: 'Jogos da Mega-Sena e Quina que alcançaram 5 acertos no histórico ou último conc.',
    totalConfirmados: quinaConfirmedRaw.length,
    totalJogosAvaliados: mqPool.length,
    itens: quinaConfirmedRaw
      .slice(0, limitPerGroup)
      .map((i) => mapItem(i, 'quina', 5, maxQuinaBest, true)),
    proximosCandidatos: quinaFallbackRaw
      .slice(0, 4)
      .map((i) => mapItem(i, 'quina', undefined, maxQuinaBest, false)),
  };

  const sena: HistoricalSuggestionGroup = {
    id: 'sena',
    titulo: 'Sena (6 acertos)',
    subtitulo: 'Jogos da Mega-Sena que cravaram os 6 números em Melhor Marca ou Último Conc.',
    totalConfirmados: senaConfirmedRaw.length,
    totalJogosAvaliados: msPool.length,
    itens: senaConfirmedRaw
      .slice(0, limitPerGroup)
      .map((i) => mapItem(i, 'sena', 6, maxSenaBest, true)),
    proximosCandidatos: senaFallbackRaw
      .slice(0, 4)
      .map((i) => mapItem(i, 'sena', undefined, maxSenaBest, false)),
  };

  const lotofacil: HistoricalSuggestionGroup = {
    id: 'lotofacil',
    titulo: 'Lotofácil (11 a 15 pts)',
    subtitulo: 'Jogos da Lotofácil ranqueados por maior Melhor Marca (15→11 pts) e Último Conc.',
    totalConfirmados: lfConfirmedRaw.length,
    totalJogosAvaliados: lfPool.length,
    itens: lfConfirmedRaw
      .slice(0, limitPerGroup)
      .map((i) => mapItem(i, 'lotofacil', undefined, maxLfBest, true)),
    proximosCandidatos: lfFallbackRaw
      .slice(0, 4)
      .map((i) => mapItem(i, 'lotofacil', undefined, maxLfBest, false)),
  };

  const grupos = [quadra, quina, sena, lotofacil];
  const totalSugestoesHistoricas =
    quadra.totalConfirmados +
    quina.totalConfirmados +
    sena.totalConfirmados +
    lotofacil.totalConfirmados;

  return {
    quadra,
    quina,
    sena,
    lotofacil,
    totalSugestoesHistoricas,
    grupos,
  };
}

