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

/** Normaliza gênero para chave única (remove acentos, lowercase, trim). */
const normalizeGenreKey = (g: string): string =>
  g.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Organiza uma lista de mídia por gênero num Map.
 * Gêneros duplicados (ex: "Ação" e "acao") são unificados e o conteúdo mesclado.
 * Gêneros com menos de 2 itens são ignorados.
 * O Map é ordenado por quantidade de itens (decrescente).
 */
export const organizeByGenre = (items: Media[]): Map<string, Media[]> => {
  const byNormalized = new Map<string, { displayName: string; itemIds: Set<string>; items: Media[] }>();

  items.forEach(item => {
    if (!Array.isArray(item.genre)) return;
    item.genre.forEach(g => {
      const clean = g.trim();
      if (!clean || clean.length < 2) return;
      const norm = normalizeGenreKey(clean);
      if (!norm) return;
      if (!byNormalized.has(norm)) {
        byNormalized.set(norm, { displayName: clean, itemIds: new Set(), items: [] });
      }
      const bucket = byNormalized.get(norm)!;
      if (!bucket.itemIds.has(item.id)) {
        bucket.itemIds.add(item.id);
        bucket.items.push(item);
      }
    });
  });

  return new Map(
    Array.from(byNormalized.entries())
      .map(([, { displayName, items }]) => [displayName, items] as [string, Media[]])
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
