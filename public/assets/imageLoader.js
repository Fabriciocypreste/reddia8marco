/**
 * imageLoader.js - Gerenciador de cache de imagens com quota handling
 * Implementa LRU eviction, fallback para localStorage, e quota monitoring
 * @version 2.0 - Com quota handling completo
 */

(function() {
  'use strict';

  const CACHE_CONFIG = {
    DB_NAME: 'redx-image-cache-v2',
    STORE_NAME: 'images',
    QUOTA_THRESHOLD: 0.85, // 85% de uso = iniciar eviction
    MAX_CACHE_SIZE: 50 * 1024 * 1024, // 50MB max
    LRU_BATCH_SIZE: 10, // Remove 10 itens por vez
  };

  class ImageCacheManager {
    constructor() {
      this.db = null;
      this.useIndexedDB = true;
      this.memoryCache = new Map();
      this.lruQueue = []; // [{ key, timestamp, size }]
      this.isInitialized = false;
      this.init();
    }

    /**
     * Inicializa IndexedDB com fallback para localStorage
     */
    async init() {
      try {
        if (!('indexedDB' in window)) {
          console.warn('[ImageLoader] IndexedDB não suportado, usando localStorage');
          this.useIndexedDB = false;
          return;
        }

        const dbRequest = indexedDB.open(CACHE_CONFIG.DB_NAME, 1);

        dbRequest.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(CACHE_CONFIG.STORE_NAME)) {
            const store = db.createObjectStore(CACHE_CONFIG.STORE_NAME, { keyPath: 'key' });
            store.createIndex('timestamp', 'timestamp', { unique: false });
            store.createIndex('size', 'size', { unique: false });
          }
        };

        dbRequest.onsuccess = () => {
          this.db = dbRequest.result;
          this.isInitialized = true;
          this.startQuotaMonitoring();
        };

        dbRequest.onerror = () => {
          console.warn('[ImageLoader] Erro ao abrir IndexedDB, using localStorage fallback');
          this.useIndexedDB = false;
          this.isInitialized = true;
        };
      } catch (err) {
        console.warn('[ImageLoader] Exception ao inicializar IndexedDB:', err.message);
        this.useIndexedDB = false;
        this.isInitialized = true;
      }
    }

    /**
     * Monitora quota de storage a cada 30 segundos
     */
    startQuotaMonitoring() {
      if (!navigator.storage?.estimate) return;

      setInterval(async () => {
        try {
          const { usage, quota } = await navigator.storage.estimate();
          const percentUsed = (usage / quota) * 100;

          if (percentUsed > CACHE_CONFIG.QUOTA_THRESHOLD * 100) {
            console.warn(`[ImageLoader] Storage quota em ${percentUsed.toFixed(1)}%, iniciando eviction`);
            await this.evictLRU(CACHE_CONFIG.LRU_BATCH_SIZE);
          }
        } catch (err) {
          console.warn('[ImageLoader] Erro ao monitorar quota:', err.message);
        }
      }, 30000); // 30 segundos
    }

    /**
     * Evict (remove) os itens menos recentemente usados (LRU)
     */
    async evictLRU(count) {
      if (!this.useIndexedDB) {
        // localStorage fallback - remove strings aleatoriamente
        const keys = Object.keys(localStorage);
        const cacheKeys = keys.filter(k => k.startsWith('img-cache-'));
        for (let i = 0; i < Math.min(count, cacheKeys.length); i++) {
          localStorage.removeItem(cacheKeys[i]);
        }
        return;
      }

      try {
        const tx = this.db.transaction(CACHE_CONFIG.STORE_NAME, 'readwrite');
        const store = tx.objectStore(CACHE_CONFIG.STORE_NAME);
        const index = store.index('timestamp');
        
        // Buscar os itens mais antigos
        const oldestItems = [];
        const range = IDBKeyRange.lowerBound(0);
        
        await new Promise((resolve, reject) => {
          let itemCount = 0;
          const request = index.openCursor(range);
          
          request.onsuccess = (e) => {
            const cursor = e.target.result;
            if (cursor && itemCount < count) {
              oldestItems.push(cursor.value.key);
              itemCount++;
              cursor.continue();
            } else {
              resolve();
            }
          };
          
          request.onerror = () => reject(request.error);
        });

        // Deletar os itens mais antigos
        for (const key of oldestItems) {
          store.delete(key);
          this.lruQueue = this.lruQueue.filter(item => item.key !== key);
        }

        console.log(`[ImageLoader] LRU Eviction: ${oldestItems.length} itens removidos`);
      } catch (err) {
        console.error('[ImageLoader] Erro ao fazer LRU eviction:', err.message);
      }
    }

    /**
     * Salva imagem em cache com quota checking
     */
    async saveToCache(key, imageData) {
      if (!this.isInitialized) {
        console.warn('[ImageLoader] Cache não inicializado');
        return false;
      }

      const size = imageData.length;

      // Verificar quota antes de salvar
      if (navigator.storage?.estimate) {
        try {
          const { usage, quota } = await navigator.storage.estimate();
          if (usage + size > quota * CACHE_CONFIG.QUOTA_THRESHOLD) {
            console.warn('[ImageLoader] Quota insuficiente, evictando LRU antes de salvar');
            await this.evictLRU(CACHE_CONFIG.LRU_BATCH_SIZE);
          }
        } catch (err) {
          console.warn('[ImageLoader] Erro ao estimar quota:', err.message);
        }
      }

      // Tentar salvar em IndexedDB
      if (this.useIndexedDB) {
        try {
          await new Promise((resolve, reject) => {
            const tx = this.db.transaction(CACHE_CONFIG.STORE_NAME, 'readwrite');
            const store = tx.objectStore(CACHE_CONFIG.STORE_NAME);
            const entry = {
              key,
              data: imageData,
              timestamp: Date.now(),
              size,
            };

            const request = store.put(entry);
            request.onsuccess = () => {
              this.lruQueue.push({ key, timestamp: Date.now(), size });
              resolve();
            };
            request.onerror = () => reject(request.error);
          });
          return true;
        } catch (err) {
          if (err.name === 'QuotaExceededError') {
            console.warn('[ImageLoader] QuotaExceededError, fallback para localStorage');
            this.useIndexedDB = false;
          } else {
            console.error('[ImageLoader] Erro ao salvar em IndexedDB:', err.message);
            this.useIndexedDB = false;
          }
        }
      }

      // Fallback para localStorage
      try {
        localStorage.setItem(`img-cache-${key}`, imageData);
        return true;
      } catch (err) {
        if (err.name === 'QuotaExceededError') {
          console.error('[ImageLoader] localStorage quota exceeded');
          // Remover itens antigos do localStorage
          const keys = Object.keys(localStorage);
          const cacheKeys = keys.filter(k => k.startsWith('img-cache-')).slice(0, 5);
          cacheKeys.forEach(k => localStorage.removeItem(k));
          try {
            localStorage.setItem(`img-cache-${key}`, imageData);
            return true;
          } catch {
            // Usar memory cache como último recurso
            this.memoryCache.set(key, imageData);
            return false;
          }
        }
        console.error('[ImageLoader] Erro ao salvar em localStorage:', err.message);
        return false;
      }
    }

    /**
     * Carrega imagem do cache
     */
    async loadFromCache(key) {
      if (!this.isInitialized) return null;

      // Verificar memory cache primeiro
      if (this.memoryCache.has(key)) {
        return this.memoryCache.get(key);
      }

      // Tentar IndexedDB
      if (this.useIndexedDB && this.db) {
        try {
          return await new Promise((resolve, reject) => {
            const tx = this.db.transaction(CACHE_CONFIG.STORE_NAME, 'readonly');
            const store = tx.objectStore(CACHE_CONFIG.STORE_NAME);
            const request = store.get(key);

            request.onsuccess = () => {
              const result = request.result;
              if (result) {
                // Update timestamp para LRU
                this.lruQueue = this.lruQueue.map(item =>
                  item.key === key ? { ...item, timestamp: Date.now() } : item
                );
                resolve(result.data);
              } else {
                resolve(null);
              }
            };
            request.onerror = () => reject(request.error);
          });
        } catch (err) {
          console.warn('[ImageLoader] Erro ao carregar do IndexedDB:', err.message);
        }
      }

      // Fallback para localStorage
      try {
        const data = localStorage.getItem(`img-cache-${key}`);
        if (data) {
          // Update memory cache
          this.memoryCache.set(key, data);
          // Limitar memory cache a 100 itens
          if (this.memoryCache.size > 100) {
            const firstKey = this.memoryCache.keys().next().value;
            this.memoryCache.delete(firstKey);
          }
        }
        return data;
      } catch (err) {
        console.warn('[ImageLoader] Erro ao carregar do localStorage:', err.message);
        return null;
      }
    }

    /**
     * Limpa cache completo
     */
    async clearCache() {
      // Limpar memory cache
      this.memoryCache.clear();

      // Limpar localStorage
      const keys = Object.keys(localStorage);
      keys.filter(k => k.startsWith('img-cache-')).forEach(k => localStorage.removeItem(k));

      // Limpar IndexedDB
      if (this.useIndexedDB && this.db) {
        try {
          await new Promise((resolve, reject) => {
            const tx = this.db.transaction(CACHE_CONFIG.STORE_NAME, 'readwrite');
            const store = tx.objectStore(CACHE_CONFIG.STORE_NAME);
            const request = store.clear();
            request.onsuccess = resolve;
            request.onerror = () => reject(request.error);
          });
        } catch (err) {
          console.error('[ImageLoader] Erro ao limpar IndexedDB:', err.message);
        }
      }

      this.lruQueue = [];
      console.log('[ImageLoader] Cache limpo com sucesso');
    }

    /**
     * Retorna estatísticas de cache
     */
    async getStats() {
      const stats = {
        memoryItems: this.memoryCache.size,
        localStorageItems: Object.keys(localStorage).filter(k => k.startsWith('img-cache-')).length,
        indexedDBItems: 0,
        usingIndexedDB: this.useIndexedDB && this.db !== null,
      };

      if (navigator.storage?.estimate) {
        try {
          const { usage, quota } = await navigator.storage.estimate();
          stats.storageUsage = `${(usage / 1024 / 1024).toFixed(2)}MB`;
          stats.storageQuota = `${(quota / 1024 / 1024).toFixed(2)}MB`;
          stats.percentUsed = `${((usage / quota) * 100).toFixed(1)}%`;
        } catch (err) {
          console.warn('[ImageLoader] Erro ao obter storage stats:', err.message);
        }
      }

      return stats;
    }
  }

  // Instancia global
  if (!window.__IMAGE_CACHE_MANAGER) {
    window.__IMAGE_CACHE_MANAGER = new ImageCacheManager();
  }

  // Exporta para uso
  window.ImageCacheManager = ImageCacheManager;
})();
