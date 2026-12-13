import React from 'react';
import { Lock, Ban, History } from 'lucide-react';
import {
  LOTOFACIL_META,
  LOTOFACIL_TOP10,
  LotteryType,
  MEGASENA_TOP10,
  QUINA_TOP10,
} from '../data/lotteryStats';
import { pad2 } from '../utils/lotteryEngine';

export type VolanteClickMode = 'fixa' | 'excluida' | 'anterior' | 'pool' | 'readonly';

interface VolanteGridProps {
  loteria: LotteryType;
  selectedPrimary?: number[]; // e.g., fixed or pool or game numbers
  excluded?: number[];
  concursoAnterior?: number[];
  highlighted?: number[]; // e.g., hits in simulator
  clickMode?: VolanteClickMode;
  onToggleNumber?: (num: number) => void;
  showTopIndicators?: boolean;
  compact?: boolean;
}

const LF_MOLDURA_SET = new Set(LOTOFACIL_META.moldura);
const LF_TOP10_SET = new Set(LOTOFACIL_TOP10.map((x) => x.dezena));
const QN_TOP10_SET = new Set(QUINA_TOP10.map((x) => x.dezena));
const MS_TOP10_SET = new Set(MEGASENA_TOP10.map((x) => x.dezena));

export const VolanteGrid: React.FC<VolanteGridProps> = ({
  loteria,
  selectedPrimary = [],
  excluded = [],
  concursoAnterior = [],
  highlighted = [],
  clickMode = 'readonly',
  onToggleNumber,
  showTopIndicators = true,
  compact = false,
}) => {
  const primarySet = new Set(selectedPrimary);
  const excludedSet = new Set(excluded);
  const prevSet = new Set(concursoAnterior);
  const hitSet = new Set(highlighted);

  const total = loteria === 'lotofacil' ? 25 : loteria === 'quina' ? 80 : 60;
  const cols = loteria === 'lotofacil' ? 5 : 10;
  const topSet =
    loteria === 'lotofacil'
      ? LF_TOP10_SET
      : loteria === 'quina'
      ? QN_TOP10_SET
      : MS_TOP10_SET;
  const isInteractive = clickMode !== 'readonly' && Boolean(onToggleNumber);

  const numbers = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <div className="w-full">
      <div
        className={`grid ${
          cols === 5 ? 'grid-cols-5 gap-2' : 'grid-cols-5 sm:grid-cols-10 gap-1.5'
        }`}
        role="group"
        aria-label={
          loteria === 'lotofacil'
            ? 'Volante Lotofácil 01 a 25'
            : loteria === 'quina'
            ? 'Volante Quina 01 a 80'
            : 'Volante Mega-Sena 01 a 60'
        }
      >
        {numbers.map((num) => {
          const isPrimary = primarySet.has(num);
          const isExcluded = excludedSet.has(num);
          const isPrev = prevSet.has(num);
          const isHit = hitSet.has(num);
          const isTop = showTopIndicators && topSet.has(num);
          const isMoldura = loteria === 'lotofacil' && LF_MOLDURA_SET.has(num);

          // Quadrant visual divider hint on Quina 8x10 or Mega-Sena 6x10 (desktop 10 cols)
          const row = Math.floor((num - 1) / 10);
          const col = (num - 1) % 10;
          const quadrantDivider =
            loteria !== 'lotofacil' && !compact
              ? `${col === 4 ? 'sm:mr-1.5' : ''} ${
                  (loteria === 'quina' && row === 3) || (loteria === 'megasena' && row === 2)
                    ? 'sm:mb-1.5'
                    : ''
                }`
              : '';

          let cellClasses =
            'bg-white text-slate-800 border-slate-200 hover:border-slate-400 hover:bg-slate-50';

          if (isHit) {
            cellClasses =
              loteria === 'megasena'
                ? 'bg-amber-600 text-white border-amber-700 font-semibold'
                : 'bg-emerald-700 text-white border-emerald-800 font-semibold';
          } else if (isPrimary) {
            cellClasses =
              loteria === 'lotofacil'
                ? 'bg-violet-700 text-white border-violet-800 font-semibold'
                : loteria === 'quina'
                ? 'bg-blue-700 text-white border-blue-800 font-semibold'
                : 'bg-emerald-700 text-white border-emerald-800 font-semibold';
          } else if (isExcluded) {
            cellClasses =
              'bg-slate-100 text-slate-400 border-slate-200 line-through';
          } else if (isPrev && clickMode === 'anterior') {
            cellClasses =
              'bg-amber-100 text-amber-900 border-amber-400 font-semibold';
          } else if (isMoldura && !compact) {
            cellClasses =
              'bg-slate-50/70 text-slate-800 border-slate-300 hover:border-slate-400';
          }

          return (
            <button
              key={num}
              type="button"
              disabled={!isInteractive}
              onClick={() => isInteractive && onToggleNumber?.(num)}
              title={`Dezena ${pad2(num)}${isTop ? ' · Top 10 histórica' : ''}${
                isMoldura ? ' · Moldura' : loteria === 'lotofacil' ? ' · Centro' : ''
              }${isPrev ? ' · Saiu no último concurso' : ''}`}
              className={`relative flex items-center justify-center rounded-md border font-mono tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                compact ? 'h-8 text-xs' : loteria === 'lotofacil' ? 'h-12 text-sm' : 'h-10 text-xs sm:text-sm'
              } ${isInteractive ? 'cursor-pointer' : 'cursor-default'} ${cellClasses} ${quadrantDivider}`}
            >
              <span>{pad2(num)}</span>

              {/* Functional state indicator icon (never color alone) */}
              {isPrimary && clickMode === 'fixa' && !compact && (
                <Lock className="absolute top-1 right-1 h-2.5 w-2.5 opacity-90" aria-hidden="true" />
              )}
              {isExcluded && !compact && (
                <Ban className="absolute top-1 right-1 h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
              )}
              {isPrev && clickMode !== 'anterior' && !compact && (
                <span
                  className={`absolute bottom-0.5 right-1 text-[9px] font-sans leading-none ${
                    isPrimary || isHit ? 'text-white/85' : 'text-amber-700'
                  }`}
                  aria-label="Último sorteio"
                >
                  ant
                </span>
              )}
              {isTop && !isExcluded && !compact && (
                <span
                  className={`absolute top-0.5 left-1 text-[9px] font-sans leading-none ${
                    isPrimary || isHit ? 'text-white/85' : 'text-slate-500'
                  }`}
                  aria-label="Top 10 histórica"
                >
                  ★
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!compact && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-sm ${
                loteria === 'lotofacil'
                  ? 'bg-violet-700'
                  : loteria === 'quina'
                  ? 'bg-blue-700'
                  : 'bg-emerald-700'
              }`}
            />
            {clickMode === 'pool' ? 'Selecionada na matriz' : 'Selecionada / Fixa'}
          </span>
          {excluded.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Ban className="h-3 w-3 text-slate-400" />
              Excluída
            </span>
          )}
          {concursoAnterior.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <History className="h-3 w-3 text-amber-700" />
              Último concurso (<span className="font-mono">ant</span>)
            </span>
          )}
          {showTopIndicators && (
            <span className="inline-flex items-center gap-1">
              <span className="font-mono text-slate-600">★</span> Top 10 mais sorteadas
            </span>
          )}
          {loteria === 'lotofacil' && (
            <span>Borda realçada: Moldura (16 dez.)</span>
          )}
          {loteria === 'quina' && (
            <span>Divisão em 4 quadrantes (8×10)</span>
          )}
          {loteria === 'megasena' && (
            <span>Divisão em 4 quadrantes (6×10)</span>
          )}
        </div>
      )}
    </div>
  );
};
