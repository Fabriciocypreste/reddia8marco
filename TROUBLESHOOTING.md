# RED X TV BOX - Troubleshooting & FAQ

## 🎬 Player Issues

### Problema: Player não funciona em TV Box antiga
**Sintomas:** Vídeo não toca, tela preta, erro "Unsupported format"

**Solução:**
1. Verifique se API Level é >= 21: `console.log(window.__ANDROID_VERSION__)`
2. Verificar se stream é HLS válido
3. Testar em navegador: `ffmpeg -i stream.m3u8 -codec copy test.mp4`
4. Verificar logs: `adb logcat | grep RedX`

**Ações:**
```javascript
// Forçar strategy HTML5
const player = new AdaptivePlayer(video);
await player._loadHtml5(streamUrl);  // Bypass automático
```

---

### Problema: HLS funciona em Firestick mas não em TV Box
**Sintomas:** Firestick plays, TV Box não toca ou fica buffering

**Solução:**
1. Verificar se hls.js está carregado: `console.log(typeof Hls)`
2. Aumentar buffer: `player.config.playerConfig.bufferSize *= 2`
3. Testar stream com ffplay: `ffplay https://stream.m3u8`
4. Verificar se .m3u8 retorna CORS headers válidos

**Teste:**
```javascript
// Verificar suporte HLS
console.log({
  hlsSupported: window.supportsHLS(),
  playerStrategy: window.getPlayerStrategy(),
  hasHlsJs: typeof Hls !== 'undefined'
});
```

---

### Problema: Vídeo fica travado/buffering constante
**Sintomas:** Play funciona mas trava a cada 30s, loading infinito

**Solução:**
1. Reduzir buffer para TV Box antiga:
```javascript
window.DEVICE_CONFIG.playerConfig.bufferSize = 5 * 1024 * 1024; // 5MB
```

2. Aumentar timeout:
```javascript
window.DEVICE_CONFIG.playerConfig.hlsFragLoadingTimeoutMs = 30000; // 30s
```

3. Verificar bitrate do stream: stream muito alta para a TV?

4. Testar rede: `adb shell ping 8.8.8.8`

---

### Problema: Autoplay não funciona
**Sintomas:** Player carrega mas não toca automaticamente

**Solução:**
```javascript
// Criar player com autoplay
const player = new AdaptivePlayer(video, {
  autoplay: true  // ← Importante
});

// Ou fazer play manual após carregamento
player.loadStream(url, 'hls').then(() => {
  player.play();
});
```

**Nota:** Em TV Box, autoplay pode estar bloqueado por política. Usar click do usuário.

---

## 🖼️ Image Issues

### Problema: Ícones de canais não aparecem
**Sintomas:** Imagens vazias, placeholders cinzas

**Solução:**
1. Verificar CORS: `curl -i https://image.tmdb.org/t/p/w200/xxx.jpg`
2. Habilitar cache: `ImageLoader.enableLocalImageCache = true`
3. Usar placeholder customizado:
```javascript
window.ImageLoader.PLACEHOLDER = 'data:image/svg+xml,...';
```

4. Debug cache:
```javascript
// Listar imagens em cache
const db = await window.ImageLoader._openDB();
const tx = db.transaction('images', 'readonly');
const items = await tx.objectStore('images').getAll();
console.log('Cached images:', items.length);
```

---

### Problema: Imagens com erro 403 ou 404
**Sintomas:** Carregamento infinito ou erro de rede

**Solução:**
1. Verificar URL válida: `curl https://image.tmdb.org/...`
2. Aumentar retry:
```javascript
await ImageLoader.loadImage(url, {
  retries: 5,  // ← Tentar 5 vezes
  timeout: 10000
});
```

3. Usar proxy se necessário:
```javascript
const url = `https://images.weserv.nl/?url=${encodeURIComponent(originalUrl)}`;
const image = await ImageLoader.loadImage(url);
```

---

### Problema: Cache de imagens cheio/fora de espaço
**Sintomas:** IndexedDB quota exceeded, imagens antigas não removidas

**Solução:**
```javascript
// Limpar cache manualmente
await ImageLoader.clearCache();

// Ou reduzir TTL
window.DEVICE_CONFIG.imageCacheTTL = 3 * 24 * 60 * 60 * 1000; // 3 dias

// Verificar quota
navigator.storage.estimate().then(estimate => {
  console.log('Usage:', estimate.usage, 'bytes');
  console.log('Quota:', estimate.quota, 'bytes');
});
```

---

## 🎮 Navigation Issues

### Problema: D-Pad não responde
**Sintomas:** Controle remoto não navega, teclas não funcionam

**Solução:**
1. Verificar se handler está inicializado:
```javascript
console.log(window.__dpadHandler);
```

2. Ativar debug:
```javascript
window.DEVICE_CONFIG.debug.enabled = true;
window.DEVICE_CONFIG.debug.verbose = true;
```

3. Testar evento de teclado manualmente:
```javascript
// Simular ArrowUp
const event = new KeyboardEvent('keydown', {
  key: 'ArrowUp',
  code: 'ArrowUp',
  bubbles: true
});
document.dispatchEvent(event);
```

---

### Problema: D-Pad muito lento em TV Box antiga
**Sintomas:** Laggy navigation, delay entre toques

**Solução:**
1. Reduzir debounce:
```javascript
window.DEVICE_CONFIG.navigationConfig.dpadDebounce = 100; // Era 300
```

2. Acelerar animação de focus:
```javascript
window.DEVICE_CONFIG.navigationConfig.focusAnimationDuration = 100;
```

3. Desabilitar wrap-around se não precise:
```javascript
// Editar dpadHandler.js linha 150, remover wrap around
```

---

### Problema: Alguns botões não focam
**Sintomas:** ArrowKey não navega para certos elementos

**Solução:**
1. Adicionar atributo tabindex:
```html
<button tabindex="0">Focável</button>
```

2. Ou usar data-nav-item:
```html
<div data-nav-item>Menu Item</div>
```

3. Verificar se elemento está visível:
```javascript
const el = document.querySelector('button');
console.log({
  display: getComputedStyle(el).display,
  visibility: getComputedStyle(el).visibility,
  opacity: getComputedStyle(el).opacity,
  offsetParent: el.offsetParent
});
```

---

## 📡 Network Issues

### Problema: Streaming falha em conexão lenta
**Sintomas:** Conecta mas depois desconecta, tries 3x e para

**Solução:**
1. Aumentar connect timeout:
```javascript
window.DEVICE_CONFIG.networkConfig.connectTimeout = 30000; // 30s
```

2. Aumentar retries:
```javascript
window.DEVICE_CONFIG.networkConfig.retryCount = 5;
```

3. Testar velocidade: `ookla speedtest` no device
4. Verificar qualidade de stream: descer bitrate se < 2Mbps

---

### Problema: Supabase API não responde / timeout
**Sintomas:** Channels carregam lentamente ou com erro de timeout

**Solução:**
1. Verificar status de Supabase: https://status.supabase.com
2. Aumentar timeout em Service Worker (sw.js):
```javascript
const TTL_API_SUPABASE = 2 * 60 * 60 * 1000; // 2 horas
```

3. Cachear resposta localmente:
```javascript
// Em localStorage
localStorage.setItem('channels_cache', JSON.stringify(channels));
```

---

### Problema: CORS bloqueando requisições
**Sintomas:** Console error "Access to XMLHttpRequest blocked by CORS policy"

**Solução:**
1. Verificar capacitor.config.json:
```json
"allowMixedContent": true
```

2. Se API não retorna CORS headers, usar proxy:
```javascript
const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
const url = proxyUrl + encodeURIComponent(originalUrl);
```

3. Ou usar Service Worker para rewrite headers:
```javascript
// sw.js - adicionar header CORS
const response = await fetch(request);
const newHeaders = new Headers(response.headers);
newHeaders.set('Access-Control-Allow-Origin', '*');
return new Response(response.body, { ...response, headers: newHeaders });
```

---

## 🐛 Debug & Logs

### Habilitar logging completo
```javascript
// No console do device (adb shell)
window.DEVICE_CONFIG.debug.enabled = true;
window.DEVICE_CONFIG.debug.verbose = true;
window.DEVICE_CONFIG.debug.networkLogging = true;
window.DEVICE_CONFIG.debug.playerLogging = true;

// Ver logs em tempo real
// adb logcat | grep "RedX\|AdaptivePlayer\|D-Pad"
```

---

### Verificar Device Info
```javascript
// Device detection
console.log(window.__DEVICE_INFO__);

// Player strategy
console.log('Strategy:', window.getPlayerStrategy());

// Feature support
console.log({
  'HLS': window.supportsFeature('hls'),
  'MSE': window.supportsFeature('mse'),
  'ServiceWorker': window.supportsFeature('service-worker')
});
```

---

### Testar cada componente
```javascript
// 1. Device Detection
console.assert(window.DEVICE_CONFIG, 'Device config loaded');

// 2. Service Worker
console.assert('serviceWorker' in navigator, 'SW not supported');

// 3. ImageLoader
console.assert(window.ImageLoader, 'ImageLoader not loaded');

// 4. AdaptivePlayer
console.assert(window.AdaptivePlayer, 'AdaptivePlayer not loaded');

// 5. D-Pad Handler
console.assert(window.__dpadHandler, 'D-Pad handler not initialized');

// 6. HLS.js
console.assert(typeof Hls !== 'undefined', 'hls.js not loaded');
```

---

## 📱 Device-Specific Issues

### Samsung Smart TV
- **Problema:** Video codec não suportado
- **Solução:** Usar H.264 em vez de H.265 (VP9)
- **Test:** `ffmpeg -i video.mkv -codec:v libx264 -codec:a aac video.mp4`

### LG Smart TV
- **Problema:** Controle remoto não reconhece teclas especiais
- **Solução:** Mapear custom keys em dpadHandler.js
- **Test:** Conectar keyboard USB para testar

### Firestick 4K
- **Problema:** Throttling agressivo, buffer pequeno
- **Solução:** Reduzir bitrate, aumentar buffer
- **Test:** `adb shell dumpsys meminfo` para verificar RAM

### TV Box Genérica (MXQ, etc)
- **Problema:** Codecs limitados, pouca RAM
- **Solução:** Usar bitrate baixo, stream SD em vez de HD
- **Test:** `adb shell getprop ro.product.model` para identificar

---

## 📊 Performance Monitoring

### Medir buffer
```javascript
const player = window.__currentPlayer;
console.log('Buffered:', {
  ranges: player.videoElement.buffered.length,
  currentTime: player.videoElement.currentTime,
  duration: player.videoElement.duration,
  bufferEnd: player.videoElement.buffered.end(0)
});
```

### Medir FPS
```javascript
let frameCount = 0;
let lastTime = Date.now();

function measureFPS() {
  frameCount++;
  const now = Date.now();
  if (now - lastTime > 1000) {
    console.log('FPS:', frameCount);
    frameCount = 0;
    lastTime = now;
  }
  requestAnimationFrame(measureFPS);
}
measureFPS();
```

### Medir CPU/Memory
```bash
adb shell dumpsys meminfo com.redx.tvbox
adb shell top -n 1 | grep com.redx.tvbox
```

---

## ✅ Checklist de Teste

- [ ] Teste em Smart TV Samsung (API 21)
- [ ] Teste em Smart TV LG (API 21)
- [ ] Teste em Firestick 4K (API 21)
- [ ] Teste em TV Box genérica (API 21)
- [ ] Teste em Android TV 11+ (API 30)
- [ ] Teste HLS streaming
- [ ] Teste MP4 progressive
- [ ] Teste carregamento de imagens
- [ ] Teste navegação D-Pad
- [ ] Teste offline (Service Worker)
- [ ] Teste sem internet
- [ ] Teste com conexão lenta (2Mbps)
- [ ] Teste com rede instável
- [ ] Teste cache de imagens
- [ ] Teste cache de manifests HLS

---

## 📞 Contactar Suporte

Se o problema persistir:

1. Colete logs:
```bash
adb logcat -d > logs.txt
```

2. Capture o estado do app:
```javascript
const report = {
  device: window.__DEVICE_INFO__,
  config: window.DEVICE_CONFIG,
  player: window.getPlayerStrategy(),
  errors: window.__errors || []
};
console.log(JSON.stringify(report, null, 2));
```

3. Reporte com:
   - Device model e versão Android
   - Stack trace de erro
   - Stream URL que falha
   - Logs do adb logcat

---

**Last Updated:** 2026-02-26  
**Version:** 1.0.0 - Multi-Device Compatibility  

