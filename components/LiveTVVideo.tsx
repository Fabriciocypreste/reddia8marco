import React, { useEffect, useRef, useState } from 'react';
import { logger } from '@/utils/logger';

interface LiveTVVideoProps {
  streamUrl: string;
  channelName: string;
  logoUrl?: string;
  isYouTube?: boolean;
  onBack?: () => void;
  onStreamReady?: () => void;
  onStreamError?: () => void;
  style?: React.CSSProperties;
}

/**
 * Player LiveTV — HTML5 nativo
 * Usa apenas o elemento <video> nativo do navegador.
 */
const LiveTVVideo: React.FC<LiveTVVideoProps> = ({ streamUrl, isYouTube, onStreamReady, onStreamError, style }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasError, setHasError] = useState(false);

  // Estabilizar callbacks com ref — evita que arrow functions inline no pai
  // causem re-execução do efeito a cada render (que gerava o AbortError play/pause)
  const onStreamReadyRef = useRef(onStreamReady);
  const onStreamErrorRef = useRef(onStreamError);
  useEffect(() => { onStreamReadyRef.current = onStreamReady; }, [onStreamReady]);
  useEffect(() => { onStreamErrorRef.current = onStreamError; }, [onStreamError]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl || isYouTube) return;

    let cancelled = false;
    let readyCalled = false;
    // Guardar a promise do play() para cancelar corretamente no cleanup
    // sem gerar AbortError ao chamar pause() em cima de um play() pendente
    let playPromise: Promise<void> | undefined;

    setHasError(false);

    const notifyReady = () => {
      if (cancelled || readyCalled) return;
      readyCalled = true;
      onStreamReadyRef.current?.();
    };

    const notifyError = () => {
      if (cancelled) return;
      setHasError(true);
      onStreamErrorRef.current?.();
    };

    const onError = () => notifyError();

    if (streamUrl.includes('supabase')) video.crossOrigin = 'anonymous';
    else video.removeAttribute('crossorigin');

    logger.log('[LiveTV] Iniciando carregamento HTML5:', streamUrl);

    // Iniciar sempre mudo para garantir autoplay em Android WebView / TV Box
    // (browsers exigem muted=true para autoplay sem gesto do usuário)
    video.muted = true;
    video.src = streamUrl;
    video.load();

    // notifyReady no evento 'playing' — usa double-rAF para garantir que o 1°
    // frame de vídeo esteja PINTADO NA TELA antes de remover o overlay e ativar
    // o áudio. Em Android TV/TV Box, o decoder de hardware pode demorar 1-2 frames
    // adicionais após o evento 'playing' para renderizar o primeiro frame visível.
    // Sem o rAF, o usuário ouve áudio com tela preta (overlay removido mas frame
    // ainda não chegou na GPU).
    const onPlaying = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (cancelled) return; // Canal trocado antes do rAF — ignorar
          video.muted = false; // Restaura áudio após 2 frames de pipeline GPU
          notifyReady();
        });
      });
    };
    video.addEventListener('playing', onPlaying, { once: true });
    video.addEventListener('error', onError);

    playPromise = video.play();
    playPromise?.catch((e) => {
      if (cancelled) return; // Interrompido pelo cleanup — silenciar
      // AbortError = troca de canal em andamento (cleanup limpou src) — não é erro real
      if (e.name === 'AbortError') return;
      // NotAllowedError = política de autoplay — vídeo existe, apenas não pôde tocar sozinho
      logger.warn('[LiveTV] Autoplay bloqueado pela política do navegador:', e);
      notifyReady(); // Exibe o vídeo: usuário verá o frame e pode dar play manual
    });

    const fallbackTimer = setTimeout(() => {
      if (!readyCalled) {
        logger.warn('[LiveTV] Timeout de carregamento — forçando exibição');
        notifyReady();
      }
    }, 8000);

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      if (video) {
        video.removeEventListener('playing', onPlaying);
        video.removeEventListener('error', onError);
        // Silenciar a promise ANTES de abortar o load: evita que o catch acima
        // dispare com AbortError e tente re-play em um src já vazio/novo
        playPromise?.catch(() => {});
        // Limpeza SÍNCRONA — obrigatório antes do próximo efeito setar o novo src.
        // Usar .then() assíncrono causava race condition: o cleanup rodava depois
        // do novo efeito ter setado src=url2, e então sobrescrevia com src='',
        // gerando NotSupportedError e "Canal Indisponível" falso.
        video.pause();
        video.src = '';
        video.load();
      }
    };
  }, [streamUrl, isYouTube]); // onStreamReady/onStreamError removidos — lidos via ref

  if (isYouTube) return null;

  return (
    <video
      ref={videoRef}
      className="redx-live-video"
      playsInline
      autoPlay
      preload="auto"
      controls={false}
      style={{
        /* position/inset/width/height vêm do CSS class `.redx-live-video`
         * (position: absolute; inset: 0) — usar fixed causava tela preta em
         * TV Box Android WebView porque criava um layer de composição separado
         * com z-index: 0 que ficava atrás do conteúdo do WebView. */
        objectFit: 'cover',
        backgroundColor: 'black',
        background: 'black',
        /* Pai pode sobrescrever qualquer propriedade via style prop, EXCETO display:
         * display deve sempre ser controlado por hasError para ocultar o vídeo com erro.*/
        ...style,
        /* display APÓS ...style: garante que o hasError sempre tem precedência,
         * mesmo que o componente pai passe display:'block' no style prop. */
        display: hasError ? 'none' : 'block',
      }}
    />
  );
};

export default LiveTVVideo;
