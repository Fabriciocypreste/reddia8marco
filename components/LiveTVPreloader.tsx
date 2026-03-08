import React, { useEffect } from 'react';
import { channelsService } from '@/services/channelsService';
import { ensureLiveTVEPGReady } from '@/features/livetv/services/epgFacade';
import { logger } from '@/utils/logger';

/**
 * LiveTVPreloader — Pré-carrega canais e EPG em background.
 * Canais: cache em RAM; EPG: grades XMLTV para exibição na LiveTV.
 * A tag <video> nativa foi REMOVIDA DAQUI pois containers injetados fora de tela
 * causavam "GPU Surface Crash" na Android TV.
 */
const LiveTVPreloader: React.FC = () => {
  useEffect(() => {
    let mounted = true;
    channelsService.loadChannels().then((channels) => {
      if (!mounted) return;
      if (channels?.length && import.meta.env.DEV) {
        logger.log('[LiveTVPreloader] Canais cacheados em memória.');
      }
    }).catch((err) => logger.warn('[LiveTVPreloader] Falha ao carregar canais:', err));
    ensureLiveTVEPGReady().catch((err) => logger.warn('[LiveTVPreloader] EPG falhou:', err));
    return () => {
      mounted = false;
    };
  }, []);

  return null;
};

export default LiveTVPreloader;
