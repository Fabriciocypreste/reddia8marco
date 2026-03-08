/**
 * catalogUtils.ts — Utilitários compartilhados para processar listas de mídia do catálogo.
 * Centraliza funções que antes eram duplicadas entre LegacyApp.tsx e CatalogContext.tsx.
 */

import { Media } from '../types';

/**
 * Remove duplicatas de uma lista de mídia com base no tmdb_id.
 * Itens sem tmdb_id são sempre mantidos.
 */
export const removeDuplicates = (mediaList: Media[]): Media[] => {
  const seen = new Set();
  return mediaList.filter(m => {
    if (!m.tmdb_id) return true;
    if (seen.has(m.tmdb_id)) return false;
    seen.add(m.tmdb_id);
    return true;
  });
};

/**
 * Organiza uma lista de mídia por gênero num Map.
 * Gêneros com menos de 2 itens são ignorados.
 * O Map é ordenado por quantidade de itens (decrescente).
 */
export const organizeByGenre = (items: Media[]): Map<string, Media[]> => {
  const map = new Map<string, Media[]>();
  items.forEach(item => {
    if (Array.isArray(item.genre)) {
      item.genre.forEach(g => {
        const clean = g.trim();
        if (!clean || clean.length < 2) return;
        if (!map.has(clean)) map.set(clean, []);
        map.get(clean)!.push(item);
      });
    }
  });
  return new Map(
    Array.from(map.entries())
      .filter(([, genreItems]) => genreItems.length >= 2)
      .sort((a, b) => b[1].length - a[1].length)
  );
};

/**
 * Comparador para ordenar mídia por rating (decrescente).
 * Usado em Array.sort().
 */
export const sortByRating = (a: Media, b: Media): number => {
  const ra = parseFloat(String(a.rating || '0'));
  const rb = parseFloat(String(b.rating || '0'));
  return rb - ra;
};
