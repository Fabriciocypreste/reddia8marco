/**
 * features/livetv/tv/liveTVFocusEngine.ts
 * Motor de foco D-Pad para a página LiveTV (controle remoto TV Box)
 */

export type DPadKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export type LiveTVFocusArea = 'sidebar' | 'header' | 'channels' | 'epg';

export interface LiveTVFocusState {
  area: LiveTVFocusArea;
  sidebarIndex: number;
  headerIndex: number;
  channelIndex: number;
  epgIndex: number;
}

interface FocusBounds {
  categoriesCount: number;
  headerCount: number;
  channelsCount: number;
  epgItemsCount: number;
}

/**
 * Calcula o próximo estado de foco baseado na tecla D-Pad pressionada.
 */
export function getNextLiveTVFocus(
  current: LiveTVFocusState,
  key: DPadKey,
  bounds: FocusBounds,
): LiveTVFocusState {
  const { area, sidebarIndex, headerIndex, channelIndex } = current;
  const { categoriesCount, headerCount, channelsCount, epgItemsCount } = bounds;
  const next = { ...current };

  switch (area) {
    case 'sidebar': {
      if (key === 'ArrowUp') {
        // Permite ir ao botão voltar (index -1)
        next.sidebarIndex = Math.max(-1, sidebarIndex - 1);
      } else if (key === 'ArrowDown') {
        if (sidebarIndex < categoriesCount - 1) {
          next.sidebarIndex = sidebarIndex + 1;
        } else if (channelsCount > 0) {
          // No fim da sidebar, ArrowDown vai para channels
          next.area = 'channels';
          next.channelIndex = Math.min(channelIndex, channelsCount - 1);
        }
      } else if (key === 'ArrowRight') {
        next.area = channelsCount > 0 ? 'channels' : 'header';
      } else if (key === 'ArrowLeft') {
        // ArrowLeft na sidebar: mantém na sidebar (usar ArrowRight para ir aos canais)
      }
      break;
    }
    case 'header': {
      if (key === 'ArrowLeft') {
        if (headerIndex > 0) {
          next.headerIndex = headerIndex - 1;
        } else {
          next.area = 'sidebar';
        }
      } else if (key === 'ArrowRight') {
        if (headerIndex < headerCount - 1) {
          next.headerIndex = headerIndex + 1;
        } else if (channelsCount > 0) {
          // No fim do header, ArrowRight vai para channels
          next.area = 'channels';
          next.channelIndex = Math.min(channelIndex, channelsCount - 1);
        }
      } else if (key === 'ArrowDown') {
        if (channelsCount > 0) {
          next.area = 'channels';
          next.channelIndex = Math.min(channelIndex, channelsCount - 1);
        }
      } else if (key === 'ArrowUp') {
        // ArrowUp no header: vai para sidebar
        next.area = 'sidebar';
        next.sidebarIndex = Math.min(sidebarIndex, categoriesCount - 1);
      }
      break;
    }
    case 'channels': {
      if (key === 'ArrowUp') {
        if (channelIndex > 0) {
          next.channelIndex = channelIndex - 1;
        }
        // No topo da lista: mantém posição (não vai para header)
      } else if (key === 'ArrowDown') {
        next.channelIndex = Math.min(channelsCount - 1, channelIndex + 1);
      } else if (key === 'ArrowLeft') {
        next.area = 'sidebar';
      } else if (key === 'ArrowRight') {
        if (epgItemsCount > 0) {
          next.area = 'epg';
          next.epgIndex = 0;
        }
      }
      break;
    }
    case 'epg': {
      if (key === 'ArrowUp') {
        next.epgIndex = Math.max(0, (current.epgIndex ?? 0) - 1);
      } else if (key === 'ArrowDown') {
        next.epgIndex = Math.min(epgItemsCount - 1, (current.epgIndex ?? 0) + 1);
      } else if (key === 'ArrowLeft') {
        next.area = 'channels';
      } else if (key === 'ArrowRight') {
        // ArrowRight no EPG: mantém posição (não há área à direita)
      }
      break;
    }
  }

  return next;
}
