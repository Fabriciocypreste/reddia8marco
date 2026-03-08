╔════════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║               📚 GUIA TÉCNICO - NOVOS MÓDULOS & CORREÇÕES                  ║
║                    RED X TV BOX - Auditoria Técnica v2026                   ║
║                                                                              ║
╚════════════════════════════════════════════════════════════════════════════════╝


════════════════════════════════════════════════════════════════════════════════
📖 ÍNDICE
════════════════════════════════════════════════════════════════════════════════

1. Visão Geral
2. Novos Módulos JavaScript
3. Service Worker v3 - Melhorias
4. Modificações de Configuração
5. Como Usar Cada Módulo
6. Troubleshooting
7. Performance Tips


════════════════════════════════════════════════════════════════════════════════
1️⃣ VISÃO GERAL
════════════════════════════════════════════════════════════════════════════════

OBJETIVO: Otimizar streaming de TV Box com controle remoto, melhorar cache,
          reduzir lag na navegação, e suporte adaptativo para conexões variáveis.

PRINCIPAIS MUDANÇAS:
├─ 3 novos módulos JavaScript para performance
├─ Service Worker v3 com ETag validation
├─ Ordem corrigida de carregamento de scripts
├─ SRI hashes para segurança de CDN
└─ Suporte completo para device detection

TECNOLOGIAS UTILIZADAS:
├─ HLS.js para streaming adaptativo
├─ IndexedDB para cache distribuído
├─ Service Workers para cache offline
├─ Storage Quota API para monitoramento
└─ Navigator.connection para detecção de bandwidth


════════════════════════════════════════════════════════════════════════════════
2️⃣ NOVOS MÓDULOS JAVASCRIPT
════════════════════════════════════════════════════════════════════════════════

_______________________________
📦 1. ImageLoader.js (370 linhas)
_______________________________

LOCALIZAÇÃO: public/assets/imageLoader.js

OBJETIVO:
└─ Gerenciar cache de imagens com intelligência de quota
└─ Evitar QuotaExceededError do navegador
└─ Fallback automático entre 3 camadas de storage

FUNCIONALIDADES:
├─ class ImageCacheManager
├─ Storage com 3 camadas:
│  ├─ Tier 1: Memory cache (rápido, limitado)
│  ├─ Tier 2: localStorage (médio, ~5MB limite)
│  └─ Tier 3: IndexedDB (lento mas grande, 50MB+)
├─ LRU (Least Recently Used) eviction automática
├─ storage.estimate() monitoring a cada 30s
├─ Tratamento de QuotaExceededError
└─ stats() para debug e monitoramento

USO BÁSICO:
───────────
```javascript
// Instância global já criada automaticamente
const manager = window.__IMAGE_CACHE_MANAGER;

// Salvar imagem
await manager.saveToCache('image-id-123', imageBlob);

// Carregar imagem
const cached = await manager.loadFromCache('image-id-123');
if (cached) {
  // usar cached
}

// Obter estatísticas
const stats = await manager.getStats();
console.log(stats);
// {
//   memoryItems: 5,
//   localStorageItems: 20,
//   indexedDBItems: 45,
//   usingIndexedDB: true,
//   storageUsage: "24.56MB",
//   storageQuota: "60.00MB",
//   percentUsed: "40.9%"
// }

// Limpar tudo
await manager.clearCache();
```

COMPORTAMENTO AUTOMÁTICO:
├─ Monitor de quota a cada 30 segundos
├─ Se ≥ 85% storage usado → remove 10 itens LRU
├─ Automático fallback localStorage se IndexedDB falha
├─ Automático Memory cache limit de 100 itens
└─ Logs no console para debugging


_______________________________
📦 2. AdaptivePlayer.js (430 linhas)
_______________________________

LOCALIZAÇÃO: public/assets/adaptivePlayer.js

OBJETIVO:
└─ Streaming adaptativo com retry automático
└─ Detecção de bandwidth e qualidade automática
└─ Timeout configurável baseado em tipo de conexão
└─ Backoff exponencial para retries com jitter

FUNCIONALIDADES:
├─ class AdaptivePlayer
├─ Timeout adaptativo:
│  ├─ 4G: 20s
│  ├─ 3G: 30s
│  ├─ 2G/Slow: 40s
│  └─ Unknown: 40s
├─ Retry automático:
│  ├─ Máximo: 5 tentativas
│  ├─ Backoff: 1s → 2s → 4s → 8s → 16s → 30s
│  ├─ Jitter: ±20%
│  └─ Total max: ~45s
├─ Adaptive bitrate:
│  ├─ Detecção automática via navigator.connection
│  ├─ Seleção de qualidade: minimum/low/normal/maximum
│  ├─ Buffer size adaptável: 20s (fast) ~ 30s (slow)
│  └─ CMCD enabled (Common Media Client Data)
├─ HLS.js integration
├─ Event listening e error handling
└─ Network detection contínuo a cada 10s

USO BÁSICO:
───────────
```javascript
// Criar instância
const player = new AdaptivePlayer(
  document.getElementById('video-container'),
  { /* options */ }
);

// Carregar stream (com retry automático)
const success = await player.load('https://example.com/stream.m3u8');
if (success) {
  console.log('Stream carregado com sucesso');
} else {
  console.log('Erro após 5 tentativas de retry');
}

// Controles
player.play();
player.pause();
player.setVolume(0.8);

// Estatísticas
const stats = player.getStats();
console.log(stats);
// {
//   bandwidth: 2000,
//   networkType: "4g",
//   quality: "normal",
//   isPlaying: true,
//   currentTime: 125.5,
//   duration: 3600,
//   buffered: 1
// }

// Destruir quando não mais necessário
player.destroy();
```

CONFIGURAÇÕES PERSONALIZADAS:
─────────────────────────────
```javascript
const player = new AdaptivePlayer(container, {
  TIMEOUT_NORMAL: 25000,  // 25s para 4G
  TIMEOUT_SLOW: 35000,    // 35s para 3G
  TIMEOUT_VERY_SLOW: 45000, // 45s para 2G
  MAX_RETRIES: 5,
  RETRY_DELAY_BASE: 1000,
  RETRY_DELAY_MAX: 30000,
});
```


_______________________________
📦 3. DeviceDetector.js (240 linhas)
_______________________________

LOCALIZAÇÃO: public/assets/deviceDetector.js

OBJETIVO:
└─ Detectar tipo de device (TV Box, Firestick, Smart TV, etc)
└─ Detectar versão Android e features disponíveis
└─ Fornecer recomendações de player baseado em device
└─ Lazy loading de propriedades para performance

FUNCIONALIDADES:
├─ class DeviceDetector
├─ Auto-init em DOMContentLoaded
├─ Detecção de:
│  ├─ Device type: firestick, tv_box, samsung_tv, lg_tv, etc
│  ├─ Android version: 8, 9, 10, 11, 12+
│  ├─ TV type: firetv, android_tv, leanback, tizen, webos
│  ├─ Leanback (Android TV interface)
│  ├─ Screen resolution
│  └─ DPI density
├─ Lazy properties (calculadas sob demanda)
├─ Helper methods: isTV(), isFirestick(), isSmartTV(), isTVBox()
├─ getRecommendations() para otimizações
└─ Fallback robusto se Android não injeta config

USO BÁSICO:
───────────
```javascript
// Instância global já disponível
const detector = window.__DEVICE_DETECTOR;

// Config completo
const config = detector.getConfig();
console.log(config);
// {
//   deviceType: "firestick",
//   androidVersion: 10,
//   tvType: "firetv",
//   isLeanback: true,
//   screenWidth: 1920,
//   screenHeight: 1080,
//   dpiDensity: 1.5,
//   ...
// }

// Verificar tipo de device
if (detector.isFirestick()) {
  // Otimizações específicas para Firestick
}

if (detector.isSmartTV()) {
  // Otimizações para Samsung/LG/Sony
}

if (detector.isTVBox()) {
  // Otimizações para TV Box genérica
}

// Obter recomendações
const recommendations = detector.getRecommendations();
// {
//   player: "hls",
//   bufferSize: 30,
//   videoCodec: "h264",
//   enableHW: false
// }
```

LAZY PROPERTIES:
────────────────
```javascript
// Não são calculadas até primeira acesso
config.deviceType; // Interpretação de userAgent sob demanda
config.androidVersion; // Regex parsing em lazy
config.tvType; // Parsing sob demanda
config.isLeanback; // Teste regex sob demanda

// Melhor performance no load inicial
```


_______________________________
👺 4. Resumo dos Módulos
_______________________________

┌──────────────────────────────────────────────────┐
│ Module | Função | Load Time | Runtime Overhead │
├──────────────────────────────────────────────────┤
│ ImageLoader | Cache + Quota | ~50ms | ~20ms/op |
│ AdaptivePlayer | Streaming | ~150ms | ~5ms/op |
│ DeviceDetector | Device Info | ~20ms | ~1ms/lazy |
│ dpadHandler | D-Pad Nav | ~10ms | ~2ms/keypress |
│ SW v3 | Cache Strategy | ~200ms init | negligible |
└──────────────────────────────────────────────────┘


════════════════════════════════════════════════════════════════════════════════
3️⃣ SERVICE WORKER V3 - MELHORIAS
════════════════════════════════════════════════════════════════════════════════

ARQUIVO: public/sw.js

VERSÃO ANTERIOR (v2):
├─ Cache TTL: 10s para HLS
├─ Sem ETag validation
├─ StaleWhileRevalidate para manifests
└─ Cleanup a cada 10 min

NOVA VERSÃO (v3):
├─ Cache TTL: 15s para HLS com validação
├─ ETag + Last-Modified support
├─ NetworkFirst com HEAD request para validação
├─ Cleanup a cada 30 min
├─ Force cache busting (v2 → v3)
└─ Logging de cleanup events

ESTRATÉGIAS:
────────────
┌─ .m3u8 Manifests ─────────────────────────────┐
│ Estratégia: NetworkFirst + ETag Validation    │
│ Flow:                                         │
│  1. Tentar rede                               │
│  2. Se falhar, usar cache se não expirado     │
│  3. Se cache expirado, validar com ETag       │
│  4. 304 = cache ainda válido, use cache       │
│  5. 200 = novo manifesto disponível           │
│  6. Se offline, usar cache stale              │
│ TTL: 15s                                      │
└──────────────────────────────────────────────┘

┌─ Imagens (WebP proxy, TMDB) ───────────────────┐
│ Estratégia: CacheFirst                        │
│ Flow:                                         │
│  1. Procurar cache                            │
│  2. Se encontrado e válido, retornar          │
│  3. Se não, tentar rede                       │
│  4. Guardar na cache                          │
│  5. Se offline, retornar cache stale          │
│ TTL: 7 dias                                   │
└──────────────────────────────────────────────┘

┌─ API TMDB ─────────────────────────────────────┐
│ Estratégia: StaleWhileRevalidate              │
│ Flow:                                         │
│  1. Se cache válido, retornar imediatamente   │
│  2. Validar em background                     │
│  3. Se não há cache, esperar rede             │
│  4. Se offline, retornar cache stale          │
│ TTL: 1 hora                                   │
└──────────────────────────────────────────────┘

├─ Segmentos .ts (HLS chunks) →  NetworkOnly (não cache)


════════════════════════════════════════════════════════════════════════════════
4️⃣ MODIFICAÇÕES DE CONFIGURAÇÃO
════════════════════════════════════════════════════════════════════════════════

____________________________________________
📝 index.html - Ordem de Scripts Corrigida
____________________________________________

ANTES (com problema):
```html
<script src="main.js"></script> <!-- Tenta usar Hls que não existe -->
<script src="hls.min.js"></script> <!-- Carregado after main.js tenta usar -->
```

AGORA (corrigido):
```html
<!-- 1. Device Detection PRIMEIRO -->
<script src="/assets/deviceDetector.js" defer></script>

<!-- 2. HLS.js (com CDN + fallback local) -->
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest" 
        integrity="sha384-v7LH0D6yStebb5XRN3g+O7JZVuSocXKb0oJa9IknnVm..." 
        defer 
        onerror="fallbackHlsLoader()"></script>

<!-- 3. Adaptive Player (precisa de HLS.js) -->
<script src="/assets/adaptivePlayer.js" defer></script>

<!-- 4. Image Loader -->
<script src="/assets/imageLoader.js" defer></script>

<!-- 5. D-Pad Handler -->
<script src="/assets/dpadHandler.js" defer></script>
```

BENEFÍCIOS:
├─ Device config injetado ANTES de qualquer outro script tentar usar
├─ HLS.js disponível quando Player tenta usar
├─ Fallback CDN carrega automaticamente se jsdelivr falhar
├─ SRI hashes previnem MITM attacks no CDN
└─ Ordem garantida elimina race conditions


____________________________________________
⚙️ capacitor.config.json
____________________________________________

Mudanças (já implementadas em Fase 1):
├─ webViewDebuggingEnabled: true (development)
├─ mediaPlaybackRequiresUserGesture: false
├─ autoplay whitelist configurável
└─ Melhor suporte para Android TV


════════════════════════════════════════════════════════════════════════════════
5️⃣ COMO USAR CADA MÓDULO (Exemplos Práticos)
════════════════════════════════════════════════════════════════════════════════

CASO DE USO 1: Carregar Imagem com Cache
──────────────────────────────────────────
```javascript
async function loadImageCached(imageUrl, cacheKey) {
  // 1. Procurar no cache
  const cached = await window.__IMAGE_CACHE_MANAGER.loadFromCache(cacheKey);
  if (cached) {
    return createObjectURL(cached); // Usar cache imediatamente
  }
  
  // 2. Buscar do servidor
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  
  // 3. Guardar no cache
  await window.__IMAGE_CACHE_MANAGER.saveToCache(cacheKey, blob);
  
  // 4. Retornar URL
  return createObjectURL(blob);
}

// Usando
img.src = await loadImageCached('https://image.com/pic.webp', 'movie-123');
```

CASO DE USO 2: Stream Adaptativo com UI
──────────────────────────────────────────
```javascript
class StreamViewer {
  constructor() {
    this.player = new AdaptivePlayer(document.getElementById('player'));
  }
  
  async loadStream(streamUrl) {
    const loadingUI = document.getElementById('loading');
    loadingUI.style.display = 'block';
    
    const success = await this.player.load(streamUrl);
    
    if (success) {
      loadingUI.style.display = 'none';
      this.updateQualityUI();
    } else {
      loadingUI.textContent = 'Erro ao carregar stream após 5 retries';
    }
  }
  
  updateQualityUI() {
    const stats = this.player.getStats();
    const qualityText = {
      minimum: '480p',
      low: '720p',
      normal: '1080p',
      maximum: '4K'
    }[stats.quality];
    
    document.getElementById('quality-badge').textContent = qualityText;
  }
}
```

CASO DE USO 3: Otimização por Device
───────────────────────────────────────
```javascript
function optimizeForDevice() {
  const config = window.__DEVICE_DETECTOR.getConfig();
  const recs = window.__DEVICE_DETECTOR.getRecommendations();
  
  if (config.androidVersion < 8) {
    // TV Box muito antiga
    // Desabilitar efeitos visuais
    document.body.classList.add('low-end-device');
  }
  
  if (config.isFirestick) {
    // Específico para Firestick
    // Aumentar size de botões para melhor UX com controle remoto
    document.body.classList.add('firestick-optimized');
  }
  
  // Aplicar recomendações do player
  const player = new AdaptivePlayer(container, {
    BUFFER_LENGTH_SLOW: recs.bufferSize
  });
}

optimizeForDevice();
```

CASO DE USO 4: Monitorar Performance
──────────────────────────────────────
```javascript
async function monitorPerformance() {
  setInterval(async () => {
    // Imagem cache stats
    const imgStats = await window.__IMAGE_CACHE_MANAGER.getStats();
    console.log('Storage usage:', imgStats.percentUsed);
    
    // Player stats
    const playerStats = window.__CURRENT_PLAYER?.getStats();
    console.log('Streaming quality:', playerStats?.quality);
    
    // Device info
    const device = window.__DEVICE_DETECTOR.getConfig();
    console.log('Device type:', device.deviceType);
  }, 10000); // A cada 10s
}
```


════════════════════════════════════════════════════════════════════════════════
6️⃣ TROUBLESHOOTING
════════════════════════════════════════════════════════════════════════════════

PROBLEMA: Imagem não carrega
─────────────────────────────
Causa Provável: Storage quota completa
Verificação:
  ```javascript
  const stats = await window.__IMAGE_CACHE_MANAGER.getStats();
  console.log('Storage:', stats.percentUsed); // Se > 85%
  ```
Solução:
  1. Abrir DevTools > Application > Storage
  2. Clear All
  3. Recarregar página

Alternativa: Aumentar limitações
  ```javascript
  // Em imageLoader.js, aumentar MAX_CACHE_SIZE
  MAX_CACHE_SIZE: 100 * 1024 * 1024 // 100MB
  ```


PROBLEMA: D-Pad não responsivo
────────────────────────────────
Causa Provável: dpadHandler.js não carregou
Verificação:
  - Verificar console para erros
  - window.__dispatchTVKey__ existe?
Solução:
  1. Verificar se dpadHandler.js está sendo carregado
  2. Verificar se MainActivity.onKeyDown() está injetando eventos
  3. Testar: window.__dispatchTVKey__('ArrowUp')


PROBLEMA: Stream não toca
──────────────────────────
Causa Provável: Timeout muito curto ou stream inválido
Verificação:
  ```javascript
  // Verificar se player faz retries
  // Abrir DevTools > Network e procurar requests .ts
  ```
Solução:
  1. Aumentar TIMEOUT_VERY_SLOW em adaptivePlayer
  2. Verificar se URL stream é válida
  3. Testar em outro browser


PROBLEMA: App lento ao scrollar
────────────────────────────────
Causa Provável: IndexedDB operations bloqueando UI
Verificação:
  - DevTools > Performance > Record durante scroll
  - Procurar long tasks (> 50ms)
Solução:
  1. Implementar Web Workers para imageLoader (próxima iteração)
  2. Reduzir quantidade de imagens na viewport
  3. Usar intersection observer para lazy-loading


════════════════════════════════════════════════════════════════════════════════
7️⃣ PERFORMANCE TIPS
════════════════════════════════════════════════════════════════════════════════

✅ RECOMENDADO:
└─ Usar ImageCacheManager para TODAS as imagens
└─ Deixar AdaptivePlayer fazer lazy-loading de qualidades
└─ Monitorar getStats() periodicamente (cada 10-30s)
└─ Usar DeviceDetector.getRecommendations() para otimizações
└─ Aproveitar SW v3 caching - não fazer requests desnecessárias

❌ NÃO FAZER:
└─ Não manualmente fazer fetch de HLS manifests (deixar SW cache)
└─ Não criar múltiplas instâncias de AdaptivePlayer
└─ Não ignorar erros do imageLoader - indicam problemas storage
└─ Não modificar TTLs do SW sem entender impacto
└─ Não desabilitar service worker por problemas de debugging

⚡ OTIMIZAÇÕES EXTRAS:
└─ Usar requestIdleCallback() para cache cleanup
└─ Pre-fetch critical images usando ImageCacheManager
└─ Usar compression para imagens (WebP)
└─ Implementar gesture-based preload de próximo conteúdo
└─ Monitorar network type mudanças para ajustar qualidade


════════════════════════════════════════════════════════════════════════════════

Para mais informações ou suporte, consultar:
├─ AUDITORIA_TECNICA_COMPLETA.md - Lista de 14 problemas
├─ RESUMO_AUDITORIA_FINAL.md - Sumário de correções
├─ CHECKLIST_VALIDACAO_AUDITORIA.md - Testes e validação
└─ PLANO_EXECUCAO_AUDITORIA.md - Plano de trabalho


Última atualização: 2026-02-28
Versão: 2.0 (Auditoria Técnica)
