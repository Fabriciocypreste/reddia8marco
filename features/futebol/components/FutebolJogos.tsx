import React, { memo, useMemo } from 'react';
import { FutebolEvento } from '@/features/futebol/services/futebolService';
import { JogoTransmissaoView } from '@/features/futebol/services/jogosTransmissoesService';
import { useBroadcasters } from '@/features/futebol/hooks/useBroadcasters';
import { playSelectSound } from '@/utils/soundEffects';
import { extractChannelNameFromEpg } from '@/features/futebol/utils/channelLogoLookup';

type JogoItem = FutebolEvento | (JogoTransmissaoView & { idEvent?: string });

interface FutebolJogosProps {
  jogos: JogoItem[];
  loadingJogos: boolean;
  getBadge: (teamName: string | null, explicitBadge?: string | null) => string;
  getChannelLogo?: (epgCanal: string | null | undefined) => string | null;
  onSelectTeam: (teamName: string | null, explicitId?: string | null) => void;
  onSelectChannel?: (canal: string) => void;
}

interface JogoView {
  jogo: JogoItem;
  weekday: string;
  time: string;
}

function toTimestamp(jogo: JogoItem): number {
  const date = (jogo.dateEvent || '').trim();
  if (!date) return 0;

  const rawTime = (jogo.strTime || '').trim();
  const hhmm = rawTime.match(/^(\d{2}:\d{2})/);
  const normalizedTime = hhmm ? `${hhmm[1]}:00` : '00:00:00';
  const parsed = Date.parse(`${date}T${normalizedTime}`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatSlot(jogo: JogoItem): { weekday: string; time: string } {
  const ts = toTimestamp(jogo);
  if (!ts) return { weekday: '---', time: '--:--' };
  const d = new Date(ts);
  return {
    weekday: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase(),
    time: d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}

const SkeletonCard: React.FC = () => (
  <article className="fut-vision-card rounded-3xl p-5 flex flex-col gap-4 animate-pulse">
    <div className="h-3 w-24 bg-white/10 rounded" />
    <div className="flex items-center justify-between">
      <div className="flex flex-col items-center gap-2 w-[40%]">
        <div className="size-12 rounded-xl bg-white/10 border border-white/10 p-2" />
        <div className="h-3 w-16 bg-white/10 rounded" />
      </div>
      <div className="h-3 w-4 bg-white/10 rounded" />
      <div className="flex flex-col items-center gap-2 w-[40%]">
        <div className="size-12 rounded-xl bg-white/10 border border-white/10 p-2" />
        <div className="h-3 w-16 bg-white/10 rounded" />
      </div>
    </div>
    <div className="pt-2 border-t border-white/10">
      <div className="h-2 w-24 bg-white/10 rounded" />
      <div className="mt-2 h-3 w-28 bg-white/10 rounded" />
    </div>
  </article>
);

const FutebolJogosComponent: React.FC<FutebolJogosProps> = ({
  jogos,
  loadingJogos,
  getBadge,
  getChannelLogo,
  onSelectTeam,
  onSelectChannel,
}) => {
  const { lookup: broadcastLookup } = useBroadcasters(jogos as FutebolEvento[]);

  const jogosView = useMemo<JogoView[]>(
    () =>
      jogos.map((jogo) => {
        const slot = formatSlot(jogo);
        return { jogo, weekday: slot.weekday, time: slot.time };
      }),
    [jogos]
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {jogosView.map(({ jogo, weekday, time }, idx) => {
        const jogoId = (jogo as { idEvent?: string }).idEvent ?? String(idx);
        const rawBroadcast = broadcastLookup[jogoId]?.channel || jogo.strTVStation || (jogo as JogoTransmissaoView).canal || 'Transmissão não confirmada';
        const broadcast = rawBroadcast;
        const displayName = extractChannelNameFromEpg(broadcast) || broadcast;
        const channelLogo = getChannelLogo?.(broadcast) ?? null;
        const hasCanal = Boolean(broadcast && broadcast !== 'Transmissão não confirmada');
        return (
          <article
            key={String(jogoId)}
            data-nav-item
            data-nav-col={idx % 4}
            className="fut-vision-card rounded-3xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-white/60 font-bold">
              <span>{weekday}</span>
              <span className="text-[#a855f7]">{time}</span>
            </div>

            <div className="flex items-center justify-between">
              <button type="button" onClick={() => onSelectTeam(jogo.strHomeTeam, (jogo as any).idHomeTeam)} className="flex flex-col items-center gap-2 w-[40%]">
                <div className="size-12 rounded-xl bg-white/5 border border-white/10 p-2">
                  <img
                    src={getBadge(jogo.strHomeTeam, jogo.strHomeTeamBadge)}
                    alt={jogo.strHomeTeam || 'Mandante'}
                    className="w-full h-full object-contain"
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/logored.webp'; }}
                  />
                </div>
                <span className="text-xs font-bold text-center">{(jogo.strHomeTeam || 'Mandante').slice(0, 12)}</span>
              </button>

              <span className="text-xs font-black text-white/30 italic">VS</span>

              <button type="button" onClick={() => onSelectTeam(jogo.strAwayTeam, (jogo as any).idAwayTeam)} className="flex flex-col items-center gap-2 w-[40%]">
                <div className="size-12 rounded-xl bg-white/5 border border-white/10 p-2">
                  <img
                    src={getBadge(jogo.strAwayTeam, jogo.strAwayTeamBadge)}
                    alt={jogo.strAwayTeam || 'Visitante'}
                    className="w-full h-full object-contain"
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/logored.webp'; }}
                  />
                </div>
                <span className="text-xs font-bold text-center">{(jogo.strAwayTeam || 'Visitante').slice(0, 12)}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-white/75">
              <span className="font-bold text-white/45 uppercase tracking-[0.16em] text-[9px]">Transmissão:</span>
              {hasCanal && onSelectChannel ? (
                <button
                  type="button"
                  onClick={() => { playSelectSound(); onSelectChannel(displayName); }}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playSelectSound(); onSelectChannel(displayName); } }}
                  className="mt-1 flex items-center gap-2 font-semibold text-[#a855f7] hover:text-[#c084fc] underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-[#a855f7]/50 rounded"
                >
                  {channelLogo ? (
                    <img src={channelLogo} alt="" className="w-6 h-6 object-contain rounded" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : null}
                  <span>{displayName}</span>
                </button>
              ) : (
                <p className="mt-1 flex items-center gap-2 font-semibold">
                  {channelLogo ? (
                    <img src={channelLogo} alt="" className="w-6 h-6 object-contain rounded" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : null}
                  <span>{displayName}</span>
                </p>
              )}
            </div>
          </article>
        );
      })}

      {!jogosView.length && loadingJogos ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : null}

      {!jogosView.length && !loadingJogos ? (
        <div className="col-span-full rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-white/70">
          Nenhum confronto encontrado.
        </div>
      ) : null}
    </div>
  );
};

export const FutebolJogos = memo(FutebolJogosComponent);
