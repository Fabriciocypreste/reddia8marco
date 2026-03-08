import React, { useEffect, useRef } from 'react';

/**
 * VinhetaPreloader — Carrega vinheta.mp4 na raiz do app
 * Assim que o usuário clicar em Assistir, a vinheta já está em cache
 * e pode tocar imediatamente enquanto o conteúdo principal carrega.
 */
const VinhetaPreloader: React.FC = () => {
  const preloadRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    // Apenas prefetching usando fetch ou image preloader (nativa tag causa black screen em algumas TV Box)
    // Já temos <link rel="preload" href="/vinheta.mp4"> no index.html.
  }, []);

  return null;
};

export default VinhetaPreloader;
