import React, { memo } from 'react';
import { TabelaBrasileiraoRow } from '@/features/futebol/services/futebolService';

interface FutebolTabelaProps {
  tabela: TabelaBrasileiraoRow[];
  loadingTabela: boolean;
  onSelectTeam: (teamName: string | null, explicitId?: string | null) => void;
  getBadge: (teamName: string | null, explicitBadge?: string | null) => string;
}

const SkeletonRow: React.FC<{ idx: number }> = ({ idx }) => (
  <tr className={`fut-vision-card ${idx === 0 ? 'ring-1 ring-[#a855f7]/45' : ''} animate-pulse`}>
    <td className="px-4 py-3"><div className="h-5 w-8 bg-white/10 rounded" /></td>
    <td className="px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="size-7 rounded-lg bg-white/10" />
        <div className="h-4 w-24 bg-white/10 rounded" />
      </div>
    </td>
    <td className="px-4 py-3 text-center"><div className="h-4 w-6 bg-white/10 rounded mx-auto" /></td>
    <td className="px-4 py-3 text-center"><div className="h-4 w-6 bg-white/10 rounded mx-auto" /></td>
    <td className="px-4 py-3 text-center"><div className="h-4 w-6 bg-white/10 rounded mx-auto" /></td>
    <td className="px-4 py-3 text-center"><div className="h-4 w-6 bg-white/10 rounded mx-auto" /></td>
    <td className="px-4 py-3 text-center"><div className="h-4 w-8 bg-white/10 rounded mx-auto" /></td>
    <td className="px-4 py-3 text-right"><div className="h-4 w-8 bg-white/10 rounded ml-auto" /></td>
  </tr>
);

const FutebolTabelaComponent: React.FC<FutebolTabelaProps> = ({
  tabela,
  loadingTabela,
  onSelectTeam,
  getBadge,
}) => {
  return (
    <div className="fut-vision-panel rounded-[2rem] p-2 overflow-hidden">
      <table className="w-full text-left border-separate border-spacing-y-2">
        <thead>
          <tr className="text-white/45 text-[10px] uppercase tracking-[0.18em] font-black">
            <th className="px-4 py-3">Pos</th>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3 text-center">J</th>
            <th className="px-4 py-3 text-center">V</th>
            <th className="px-4 py-3 text-center">E</th>
            <th className="px-4 py-3 text-center">D</th>
            <th className="px-4 py-3 text-center">SG</th>
            <th className="px-4 py-3 text-right">Pts</th>
          </tr>
        </thead>
        <tbody>
          {tabela.map((row, idx) => (
            <tr key={`${row.nomeTime}-${idx}`} className={`fut-vision-card ${idx === 0 ? 'ring-1 ring-[#a855f7]/45' : ''}`}>
              <td className="px-4 py-3 font-black text-lg">{String(row.posicao ?? idx + 1).padStart(2, '0')}</td>
              <td className="px-4 py-3">
                <button type="button" onClick={() => onSelectTeam(row.nomeTime, row.teamId)} className="flex items-center gap-3">
                  <div className="size-7 rounded-lg bg-white/5 p-1">
                    <img
                      src={getBadge(row.nomeTime)}
                      alt={row.nomeTime}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <span className="font-bold">{row.nomeTime}</span>
                </button>
              </td>
              <td className="px-4 py-3 text-center text-white/70">{row.jogos ?? '-'}</td>
              <td className="px-4 py-3 text-center text-white/70">{row.vitorias ?? '-'}</td>
              <td className="px-4 py-3 text-center text-white/70">{row.empates ?? '-'}</td>
              <td className="px-4 py-3 text-center text-white/70">{row.derrotas ?? '-'}</td>
              <td className="px-4 py-3 text-center text-white/70">{row.saldoGols ?? '-'}</td>
              <td className="px-4 py-3 text-right font-black text-[#d8c3ff]">{row.pontos ?? '-'}</td>
            </tr>
          ))}

          {!tabela.length && loadingTabela ? (
            <>
              <SkeletonRow idx={0} />
              <SkeletonRow idx={1} />
              <SkeletonRow idx={2} />
              <SkeletonRow idx={3} />
              <SkeletonRow idx={4} />
              <SkeletonRow idx={5} />
            </>
          ) : null}

          {!tabela.length && !loadingTabela ? (
            <tr>
              <td colSpan={8} className="px-4 py-6 text-white/60">
                Tabela indisponivel no momento.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
};

export const FutebolTabela = memo(FutebolTabelaComponent);
