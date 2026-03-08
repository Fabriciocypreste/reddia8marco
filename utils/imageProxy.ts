/**
 * imageProxy.ts
 *
 * Converte URLs de imagens TMDB para WebP otimizado via proxy weserv.nl.
 * Usado em TODOS os pontos de geração de URL (runtime) e insert/update (banco).
 *
 * REGRAS:
 *  - Só converte URLs do domínio image.tmdb.org
 *  - Logos NÃO são convertidas (PNG transparente degrada em WebP)
 *  - URLs já otimizadas (weserv.nl, supabase.co, .webp) são retornadas sem alteração
 *  - Se URL é inválida/vazia/placeholder → retorna sem alterar
 *
 * Tamanhos máximos (otimização TV Box):
 *  - poster:  500px de largura
 *  - backdrop: 1280px de largura
 *
 * Qualidade WebP: 80 (bom equilíbrio tamanho/qualidade)
 */

const PROXY_BASE = import.meta.env.DEV ? '/img-proxy/' : 'https://images.weserv.nl/';
const WEBP_QUALITY = 80;

const MAX_WIDTHS: Record<string, number> = {
  poster: 500,
  backdrop: 1280,
};

/**
 * Converte URL de imagem TMDB para WebP via proxy weserv.nl.
 *
 * @param url - URL original da imagem (pode ser TMDB, Supabase, local, etc.)
 * @param imageType - 'poster' ou 'backdrop' (define largura máxima)
 * @returns URL otimizada em WebP ou URL original se não aplicável
 */
export function toWebP(
  url: string | null | undefined,
  imageType: 'poster' | 'backdrop' = 'poster'
): string {
  if (!url || url.length < 10) return url || '';

  // Já é URL otimizada — não reprocessar
  if (url.includes('images.weserv.nl') || url.includes('/img-proxy/')) return url;
  if (url.includes('supabase.co/storage')) return url;
  if (url.toLowerCase().endsWith('.webp')) return url;

  // Só converte URLs do TMDB
  if (!url.includes('image.tmdb.org')) return url;

  // Placeholders / data URIs — ignorar
  if (url.startsWith('data:')) return url;

  // Extrair URL sem protocolo (weserv.nl não aceita https:// no parâmetro url)
  const cleanUrl = url.replace(/^https?:\/\//, '');

  const maxWidth = MAX_WIDTHS[imageType] || 500;

  return `${PROXY_BASE}?url=${encodeURIComponent(cleanUrl)}&output=webp&q=${WEBP_QUALITY}&w=${maxWidth}&we`;
}

/**
 * Extrai a URL TMDB original de uma URL proxy weserv.nl.
 * Útil para fallback quando o proxy está offline.
 *
 * @param proxyUrl - URL do proxy weserv.nl
 * @returns URL TMDB original ou a própria URL se não for proxy
 */
export function extractOriginalUrl(proxyUrl: string | null | undefined): string {
  if (!proxyUrl) return '';
  if (!proxyUrl.includes('images.weserv.nl') && !proxyUrl.includes('/img-proxy/')) return proxyUrl;

  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const parsed = new URL(proxyUrl, base);
    const originalPath = parsed.searchParams.get('url');
    if (originalPath) {
      return `https://${decodeURIComponent(originalPath)}`;
    }
  } catch {
    // URL malformada — retornar original
  }
  return proxyUrl;
}

/**
 * Aplica toWebP() nos campos poster e backdrop de um objeto.
 * Útil para sanitizar payloads antes de insert/update no banco.
 *
 * @param data - Objeto com campos poster/backdrop opcionais
 * @returns Mesmo objeto com poster/backdrop convertidos para WebP
 */
export function optimizeImageFields<T extends Record<string, any>>(data: T): T {
  const result: Record<string, any> = { ...data };
  if (result.poster && typeof result.poster === 'string') {
    result.poster = toWebP(result.poster, 'poster');
  }
  if (result.backdrop && typeof result.backdrop === 'string') {
    result.backdrop = toWebP(result.backdrop, 'backdrop');
  }
  return result as T;
}
