export type LotteryType = 'lotofacil' | 'quina' | 'megasena';

export interface NumberFrequency {
  dezena: number;
  aparicoes?: number;
  frequencia?: number; // percentage 0..100
  ranking?: number;
  categoria: 'top10' | 'menos_sorteada' | 'intermediaria';
  nota?: string;
}

export const LOTOFACIL_META = {
  nome: 'Lotofácil',
  totalConcursos: 3845,
  atualizacao: 'Dezembro de 2026',
  universo: 25,
  dezenasPorJogo: 15,
  probabilidadeSimples: '1 em 3.268.760',
  valorApostaSimples: 3.0, // R$ 3,00 (padrão referência Caixa)
  gridCols: 5,
  gridRows: 5,
  moldura: [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25],
  centro: [7, 8, 9, 12, 13, 14, 17, 18, 19],
  primos: [2, 3, 5, 7, 11, 13, 17, 19, 23],
  fibonacci: [1, 2, 3, 5, 8, 13, 21],
  somaMinPossivel: 120,
  somaMaxPossivel: 270,
  somaIdealMin: 171,
  somaIdealMax: 220,
  imparesIdeais: [7, 8, 9],
  molduraIdealMin: 9,
  molduraIdealMax: 11,
  repeticaoIdealMin: 8,
  repeticaoIdealMax: 10,
  primosIdealMin: 4,
  primosIdealMax: 6,
  fibonacciIdealMin: 3,
  fibonacciIdealMax: 5,
  // Concurso base padrão (editável pelo usuário no volante ou via planilha)
  concursoExemploAnterior: [1, 3, 4, 6, 9, 10, 11, 13, 14, 17, 19, 20, 22, 24, 25],
};

export const LOTOFACIL_TOP10: NumberFrequency[] = [
  { ranking: 1, dezena: 20, aparicoes: 2395, frequencia: 62.28, categoria: 'top10' },
  { ranking: 2, dezena: 25, aparicoes: 2388, frequencia: 62.10, categoria: 'top10' },
  { ranking: 3, dezena: 10, aparicoes: 2384, frequencia: 62.00, categoria: 'top10' },
  { ranking: 4, dezena: 11, aparicoes: 2364, frequencia: 61.48, categoria: 'top10' },
  { ranking: 5, dezena: 13, aparicoes: 2346, frequencia: 61.01, categoria: 'top10' },
  { ranking: 6, dezena: 24, aparicoes: 2339, frequencia: 60.83, categoria: 'top10' },
  { ranking: 7, dezena: 1, aparicoes: 2327, frequencia: 60.52, categoria: 'top10' },
  { ranking: 8, dezena: 4, aparicoes: 2325, frequencia: 60.46, categoria: 'top10' },
  { ranking: 9, dezena: 14, aparicoes: 2322, frequencia: 60.39, categoria: 'top10' },
  { ranking: 9, dezena: 3, aparicoes: 2322, frequencia: 60.39, categoria: 'top10' },
];

export const LOTOFACIL_MENOS_SORTEADAS: NumberFrequency[] = [
  { ranking: 25, dezena: 16, aparicoes: 2201, frequencia: 57.24, categoria: 'menos_sorteada' },
  { ranking: 24, dezena: 8, aparicoes: 2230, frequencia: 58.00, categoria: 'menos_sorteada' },
];

export const QUINA_META = {
  nome: 'Quina',
  totalConcursos: 7177,
  atualizacao: 'Dezembro de 2026',
  universo: 80,
  dezenasPorJogo: 5,
  probabilidadeSimples: '1 em 24.040.016',
  valorApostaSimples: 2.5, // R$ 2,50 (padrão referência Caixa)
  gridCols: 10,
  gridRows: 8,
  somaMediaEsperada: 202.5,
  somaIdealMin: 140,
  somaIdealMax: 265,
  repeticaoIdealMax: 1,
  duplaRecordista: { dezenas: [9, 24], aparicoes: 39 },
  trincaRecordista: { dezenas: [9, 24, 63], aparicoes: 7 },
  // Concurso base padrão (editável pelo usuário no volante ou via planilha)
  concursoExemploAnterior: [7, 19, 34, 52, 68],
};

export const QUINA_TOP10: NumberFrequency[] = [
  { ranking: 1, dezena: 4, aparicoes: 511, frequencia: 7.12, categoria: 'top10' },
  { ranking: 2, dezena: 26, aparicoes: 499, frequencia: 6.95, categoria: 'top10' },
  { ranking: 3, dezena: 52, aparicoes: 492, frequencia: 6.85, categoria: 'top10' },
  { ranking: 4, dezena: 44, aparicoes: 489, frequencia: 6.81, categoria: 'top10' },
  { ranking: 5, dezena: 49, aparicoes: 488, frequencia: 6.80, categoria: 'top10' },
  { ranking: 6, dezena: 16, aparicoes: 483, frequencia: 6.73, categoria: 'top10' },
  { ranking: 7, dezena: 29, aparicoes: 482, frequencia: 6.72, categoria: 'top10' },
  { ranking: 8, dezena: 31, aparicoes: 480, frequencia: 6.69, categoria: 'top10' },
  { ranking: 9, dezena: 53, aparicoes: 479, frequencia: 6.67, categoria: 'top10' },
  { ranking: 10, dezena: 5, aparicoes: 478, frequencia: 6.66, categoria: 'top10' },
];

export const QUINA_MENOS_SORTEADAS: NumberFrequency[] = [
  { ranking: 80, dezena: 47, aparicoes: 398, frequencia: 5.55, categoria: 'menos_sorteada' },
  { ranking: 79, dezena: 3, aparicoes: 402, frequencia: 5.60, categoria: 'menos_sorteada' },
  { ranking: 78, dezena: 48, aparicoes: 408, frequencia: 5.68, categoria: 'menos_sorteada' },
];

export interface DesdobramentoPreco {
  dezenas: number;
  apostasEquivalentes: number;
}

export const LOTOFACIL_MULTIPLOS: DesdobramentoPreco[] = [
  { dezenas: 15, apostasEquivalentes: 1 },
  { dezenas: 16, apostasEquivalentes: 16 },
  { dezenas: 17, apostasEquivalentes: 136 },
  { dezenas: 18, apostasEquivalentes: 816 },
  { dezenas: 19, apostasEquivalentes: 3876 },
  { dezenas: 20, apostasEquivalentes: 15504 },
];

export const QUINA_MULTIPLOS: DesdobramentoPreco[] = [
  { dezenas: 5, apostasEquivalentes: 1 },
  { dezenas: 6, apostasEquivalentes: 6 },
  { dezenas: 7, apostasEquivalentes: 21 },
  { dezenas: 8, apostasEquivalentes: 56 },
  { dezenas: 9, apostasEquivalentes: 126 },
  { dezenas: 10, apostasEquivalentes: 252 },
  { dezenas: 11, apostasEquivalentes: 462 },
  { dezenas: 12, apostasEquivalentes: 792 },
  { dezenas: 13, apostasEquivalentes: 1287 },
  { dezenas: 14, apostasEquivalentes: 2002 },
  { dezenas: 15, apostasEquivalentes: 3003 },
];

export const PILARES_LOTOFACIL = [
  {
    titulo: 'Pares e Ímpares',
    faixaIdeal: '7 a 9 ímpares',
    ocorrencia: '~80% dos sorteios',
    descricao:
      'Como o volante possui 13 ímpares e 12 pares, a maior concentração combinatória ocorre em 8 ímpares / 7 pares, 7 ímpares / 8 pares e 9 ímpares / 6 pares.',
  },
  {
    titulo: 'Repetição do Anterior',
    faixaIdeal: '8 a 10 dezenas',
    ocorrencia: '~80% dos sorteios',
    descricao:
      'Sorteando 60% do volante (15 de 25), a média matemática é repetir 9 dezenas do concurso anterior. Nunca zere as dezenas do último resultado.',
  },
  {
    titulo: 'Moldura vs. Centro',
    faixaIdeal: '9 a 11 na moldura',
    ocorrencia: '~78% dos sorteios',
    descricao:
      '16 números formam a borda externa (moldura) e 9 formam o miolo. O padrão campeão é 10 na moldura e 5 no centro (~31,7% de ocorrência).',
  },
  {
    titulo: 'Soma das 15 Dezenas',
    faixaIdeal: '171 a 220',
    ocorrencia: 'Curva normal central',
    descricao:
      'Entre a soma mínima (120) e máxima (270), a grande maioria dos concursos vencedores concentra-se na faixa entre 171 e 220.',
  },
  {
    titulo: 'Primos e Fibonacci',
    faixaIdeal: '4–6 Primos · 3–5 Fibonacci',
    ocorrencia: 'Filtro complementar',
    descricao:
      'Manter entre 4 e 6 números primos (2,3,5,7,11,13,17,19,23) e 3 a 5 de Fibonacci (1,2,3,5,8,13,21) evita combinações periféricas.',
  },
];

export const PILARES_QUINA = [
  {
    titulo: 'Pares e Ímpares',
    faixaIdeal: '3P/2I ou 2P/3I',
    ocorrencia: '>65% dos sorteios',
    descricao:
      'O arranjo 3 pares e 2 ímpares (32,7%) e 2 pares e 3 ímpares dominam mais de 65% dos resultados. Extremos (5/0 ou 0/5) ocorrem em menos de 3% cada.',
  },
  {
    titulo: 'Soma das 5 Dezenas',
    faixaIdeal: '140 a 265',
    ocorrencia: 'Média esperada: 202,5',
    descricao:
      'A soma esperada de 5 números em 80 é 202,5. Filtros profissionais restringem o bilhete à zona central entre 140 e 265.',
  },
  {
    titulo: 'Repetição do Anterior',
    faixaIdeal: '0 ou no máximo 1 dezena',
    ocorrencia: '97,1% dos sorteios',
    descricao:
      'Não repetir nenhuma dezena do concurso anterior ocorre em 72,1% dos sorteios; repetir 1 dezena ocorre em 25,0%.',
  },
  {
    titulo: 'Fuga de Datas e Quadrantes',
    faixaIdeal: 'Dezenas > 31 e 4 quadrantes',
    ocorrencia: 'Maximização de prêmio',
    descricao:
      'Evite concentrar apostas entre 01 e 31 (datas de aniversário) ou linhas retas no volante 8x10 para não dividir o prêmio com dezenas de apostadores.',
  },
];

export const MEGASENA_META = {
  nome: 'Mega-Sena',
  atualizacao: 'Dezembro de 2026',
  universo: 60,
  dezenasPorJogo: 6,
  probabilidadeSimples: '1 em 50.063.860',
  valorApostaSimples: 6.0, // R$ 6,00 (valor oficial Caixa)
  gridCols: 10,
  gridRows: 6,
  somaMediaEsperada: 183,
  somaIdealMin: 130,
  somaIdealMax: 236,
  repeticaoIdealMax: 1,
  concursoExemploAnterior: [5, 10, 27, 37, 43, 53],
};

export const MEGASENA_TOP10: NumberFrequency[] = [
  { ranking: 1, dezena: 10, categoria: 'top10', nota: 'Líder geral (>360 aparições) e da Mega da Virada' },
  { ranking: 2, dezena: 53, categoria: 'top10', nota: 'Presença constante no Top 3 histórico' },
  { ranking: 3, dezena: 5, categoria: 'top10', nota: 'Forte incidência geral e em concursos especiais' },
  { ranking: 4, dezena: 27, categoria: 'top10', nota: 'Líder frequente no 3º quadrante superior' },
  { ranking: 5, dezena: 37, categoria: 'top10', nota: 'Acima de 31 · evita zona de datas' },
  { ranking: 6, dezena: 38, categoria: 'top10', nota: 'Acima de 31 · equilíbrio no quadrante Q4' },
  { ranking: 7, dezena: 17, categoria: 'top10', nota: 'Dezena ímpar recorrente na 2ª linha' },
  { ranking: 8, dezena: 30, categoria: 'top10', nota: 'Fechamento da 3ª linha do volante' },
  { ranking: 9, dezena: 33, categoria: 'top10', nota: 'Divide a liderança histórica da Mega da Virada' },
  { ranking: 10, dezena: 43, categoria: 'top10', nota: 'Acima de 31 · dezena central inferior' },
];

export const MEGASENA_MENOS_SORTEADAS: NumberFrequency[] = [
  { ranking: 60, dezena: 26, categoria: 'menos_sorteada', nota: 'Menor frequência histórica acumulada' },
  { ranking: 59, dezena: 21, categoria: 'menos_sorteada', nota: 'Entre as de menor incidência geral' },
  { ranking: 58, dezena: 55, categoria: 'menos_sorteada', nota: 'Baixa recorrência na última linha' },
];

export const MEGASENA_MULTIPLOS: DesdobramentoPreco[] = [
  { dezenas: 6, apostasEquivalentes: 1 },
  { dezenas: 7, apostasEquivalentes: 7 },
  { dezenas: 8, apostasEquivalentes: 28 },
  { dezenas: 9, apostasEquivalentes: 84 },
  { dezenas: 10, apostasEquivalentes: 210 },
  { dezenas: 11, apostasEquivalentes: 462 },
  { dezenas: 12, apostasEquivalentes: 924 },
  { dezenas: 13, apostasEquivalentes: 1716 },
  { dezenas: 14, apostasEquivalentes: 3003 },
  { dezenas: 15, apostasEquivalentes: 5005 },
  { dezenas: 16, apostasEquivalentes: 8008 },
  { dezenas: 17, apostasEquivalentes: 12376 },
  { dezenas: 18, apostasEquivalentes: 18564 },
  { dezenas: 19, apostasEquivalentes: 27132 },
  { dezenas: 20, apostasEquivalentes: 38760 },
];

export const PILARES_MEGASENA = [
  {
    titulo: 'Pares e Ímpares',
    faixaIdeal: '3P/3I, 4P/2I ou 2P/4I',
    ocorrencia: '~81,4% das combinações',
    descricao:
      'Em 60 números (30 pares e 30 ímpares), a distribuição 3/3 (~33,0%) somada a 4/2 e 2/4 responde por mais de 81% de todo o espaço combinatório.',
  },
  {
    titulo: 'Soma das 6 Dezenas',
    faixaIdeal: '130 a 236',
    ocorrencia: 'Média esperada: 183',
    descricao:
      'Entre a soma mínima (21) e a máxima (345), a média matemática exata é 183. A faixa central entre 130 e 236 concentra a grande maioria dos sorteios.',
  },
  {
    titulo: 'Repetição do Anterior',
    faixaIdeal: '0 ou no máximo 1 dezena',
    ocorrencia: '~90,7% dos sorteios',
    descricao:
      'Sorteando 6 dezenas em 60 (10% do volante), a repetição média é de apenas 0,6 dezena. Em mais de 90% dos concursos repete-se 0 ou 1 número.',
  },
  {
    titulo: 'Fuga de Datas (01–31)',
    faixaIdeal: 'Pelo menos 2 dezenas > 31',
    ocorrencia: 'Maximização de prêmio',
    descricao:
      'Evite concentrar as 6 apostas entre 01 e 31 (datas de aniversário) para não dividir o prêmio com milhares de apostadores caso a combinação saia.',
  },
  {
    titulo: 'Quadrantes e Linhas (6×10)',
    faixaIdeal: '3 a 4 quadrantes · máx. 2 por linha',
    ocorrencia: 'Dispersão espacial',
    descricao:
      'Espalhar o jogo pelos 4 quadrantes do volante e evitar sequências (ex: 04-05-06) ou linhas retas elimina padrões populares de baixa cobertura.',
  },
];

