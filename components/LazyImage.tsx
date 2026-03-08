import React, { useState, useRef, useEffect } from 'react';
import { extractOriginalUrl } from '../utils/imageProxy';

const PLACEHOLDER_SVG = 'data:image/svg+xml;base64,' + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">' +
  '<rect fill="#16161e" width="400" height="600"/>' +
  '<rect fill="#1e1e2e" x="150" y="240" width="100" height="120" rx="10"/>' +
  '</svg>'
);

const ERROR_SVG = 'data:image/svg+xml;base64,' + btoa(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">' +
  '<rect fill="#1a1a2e" width="400" height="600"/>' +
  '<text fill="#444" font-family="Arial" font-size="14" text-anchor="middle" x="200" y="310">Imagem Indisponível</text>' +
  '</svg>'
);

export interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectRatio?: string;
  fallbackSrc?: string;
  showSkeleton?: boolean;
  objectFit?: 'cover' | 'contain' | 'fill';
  eager?: boolean;
  style?: React.CSSProperties;
  onLoad?: () => void;
}

const LazyImage: React.FC<LazyImageProps> = React.memo(({
  src,
  alt,
  className = '',
  aspectRatio,
  fallbackSrc,
  showSkeleton = true,
  objectFit = 'cover',
  eager = false,
  style,
  onLoad: onLoadProp,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const triedOriginalRef = useRef(false);

  const LOAD_TIMEOUT_MS = 8000;

  // Reset states when src changes
  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    triedOriginalRef.current = false;
  }, [src]);

  // Timeout: se a imagem não carregar em 8s, forçar fallback (evita cards pretos eternos)
  useEffect(() => {
    if (isLoaded || hasError) return;
    const t = setTimeout(() => {
      setHasError(true);
      if (imgRef.current && fallbackSrc) imgRef.current.src = fallbackSrc;
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [src, isLoaded, hasError, fallbackSrc]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoadProp?.();
  };

  const handleError = () => {
    if (!triedOriginalRef.current && (src.includes('images.weserv.nl') || src.includes('/img-proxy/'))) {
      // Proxy WebP falhou — tentar URL TMDB original como fallback
      triedOriginalRef.current = true;
      const originalUrl = extractOriginalUrl(src);
      if (originalUrl && originalUrl !== src && imgRef.current) {
        if (import.meta.env.DEV) {
          console.warn('[LazyImage] Proxy WebP falhou, fallback TMDB:', originalUrl);
        }
        imgRef.current.src = originalUrl;
        return;
      }
    }
    setHasError(true);
    if (imgRef.current && fallbackSrc) {
      imgRef.current.src = fallbackSrc;
    }
  };

  // Determine source to use
  const finalSrc = hasError ? (fallbackSrc || ERROR_SVG) : src;

  const fallbackUrl = fallbackSrc || ERROR_SVG;
  const showFallback = !isLoaded || hasError;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        aspectRatio: aspectRatio || undefined,
        ...style,
      }}
    >
      {/* Fallback obrigatório — evita background preto do card quando imagem não carrega */}
      {showFallback && (
        <img
          src={fallbackUrl}
          alt=""
          aria-hidden
          className="absolute inset-0 w-full h-full object-cover z-[0]"
          style={{ objectFit }}
        />
      )}
      {/* Skeleton animado (opcional) — pulse durante load */}
      {showFallback && showSkeleton && !hasError && (
        <div className="absolute inset-0 z-[1] animate-pulse bg-white/5 pointer-events-none" />
      )}

      <img
        ref={imgRef}
        src={finalSrc}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={handleLoad}
        onError={handleError}
        className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-out z-[2] ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ objectFit }}
        draggable={false}
      />
    </div>
  );
});

LazyImage.displayName = 'LazyImage';
export default LazyImage;
export { PLACEHOLDER_SVG, ERROR_SVG };
