/**
 * useDominantColor — Extrai a cor dominante de uma imagem para usar no background.
 * Usado na página Details para harmonizar o AnimatedBackground com a capa do filme/série.
 */

import { useState, useEffect } from 'react';

const DEFAULT_COLOR = '#6D28D9'; // Roxo padrão REDx

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

/**
 * Extrai a cor dominante de uma URL de imagem usando canvas.
 * Evita cores muito escuras ou muito claras para melhor contraste no background.
 */
export function useDominantColor(imageUrl: string | null | undefined): string | null {
  const [color, setColor] = useState<string | null>(null);

  useEffect(() => {
    if (!imageUrl || imageUrl.length < 10 || imageUrl.startsWith('data:')) {
      setColor(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    // Só crossOrigin para same-origin — imagens externas (TMDB) causam tainted canvas
    if (typeof window !== 'undefined' && (imageUrl.startsWith('/') || imageUrl.startsWith(window.location.origin))) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        const size = 64; // Amostra pequena para performance
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        // Agrupar pixels em buckets de cor (quantização simples)
        const buckets: Record<string, { r: number; g: number; b: number; count: number }> = {};
        const step = 4;
        for (let i = 0; i < data.length; i += step * 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 128) continue;

          // Ignorar pixels muito escuros ou muito claros
          const brightness = (r + g + b) / 3;
          if (brightness < 30 || brightness > 240) continue;

          const key = `${Math.floor(r / 32)}-${Math.floor(g / 32)}-${Math.floor(b / 32)}`;
          if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, count: 0 };
          buckets[key].r += r;
          buckets[key].g += g;
          buckets[key].b += b;
          buckets[key].count++;
        }

        const entries = Object.values(buckets);
        if (entries.length === 0) return;

        const dominant = entries.reduce((a, b) => a.count > b.count ? a : b);
        const count = dominant.count;
        const hex = rgbToHex(dominant.r / count, dominant.g / count, dominant.b / count);
        setColor(hex);
      } catch {
        setColor(null);
      }
    };

    img.onerror = () => {
      if (!cancelled) setColor(null);
    };

    img.src = imageUrl;

    return () => {
      cancelled = true;
      img.src = '';
    };
  }, [imageUrl]);

  return color;
}

export { DEFAULT_COLOR };
