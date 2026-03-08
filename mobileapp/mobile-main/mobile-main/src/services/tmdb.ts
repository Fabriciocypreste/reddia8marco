const API_KEY = import.meta.env.VITE_TMDB_API_KEY || '4b12d53d4c9a299cd1b5b425ee26336a';
const BASE_URL = 'https://api.themoviedb.org/3';

export const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
export const IMAGE_ORIGINAL_URL = 'https://image.tmdb.org/t/p/original';

const fetchFromTMDB = async (endpoint: string, params: Record<string, string> = {}) => {
  const queryParams = new URLSearchParams({
    api_key: API_KEY,
    language: 'pt-BR',
    ...params,
  });

  const response = await fetch(`${BASE_URL}${endpoint}?${queryParams}`);
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.statusText}`);
  }
  return response.json();
};

export const getTrending = () => fetchFromTMDB('/trending/all/day');
export const getPopularMovies = () => fetchFromTMDB('/movie/popular');
export const getPopularSeries = () => fetchFromTMDB('/tv/popular');
export const getKidsMovies = () => fetchFromTMDB('/discover/movie', { with_genres: '16', certification_country: 'BR', certification: 'L' });
export const getDetails = (type: string, id: string) => fetchFromTMDB(`/${type}/${id}`);
export const getImages = (type: string, id: string) => fetchFromTMDB(`/${type}/${id}/images`, { include_image_language: 'pt,en,null' });
export const getCredits = (type: string, id: string) => fetchFromTMDB(`/${type}/${id}/credits`);
export const getSimilar = (type: string, id: string) => fetchFromTMDB(`/${type}/${id}/similar`);
export const getSeasonDetails = (id: string, seasonNumber: number) => fetchFromTMDB(`/tv/${id}/season/${seasonNumber}`);
