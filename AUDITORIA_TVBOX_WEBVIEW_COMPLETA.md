# Auditoria Técnica Completa — TV Box, WebView e Estabilidade

**Data:** Março 2025  
**Objetivo:** Identificar erros que podem atrapalhar o funcionamento do app na TV Box, WebView e sugerir melhorias.

---

## 1. Navegação D-Pad / Controle Remoto

### 1.1 Bridge de Teclas (`__dispatchTVKey__`)

**Arquivo:** [index.html](index.html) (linhas 18-49)

**Fluxo atual:**
- `MainActivity.java` intercepta teclas D-Pad e chama `window.__dispatchTVKey__(keyName)`
- O bridge decide onde enviar o evento: `window` ou `el` (elemento focado)

**Páginas com flags explícitas:**
| Página | Flag | Status |
|--------|------|--------|
| Login | `__loginActive` | ✅ Implementado |
| LiveTV | `__livetvActive` | ✅ Implementado |
| Details | `__detailsActive` | ✅ Implementado |
| Player | `__playerActive` | ✅ Implementado |

**Páginas SEM flag explícita:**
| Página | Comportamento | Risco |
|--------|---------------|-------|
| WhoIsWatching | Usa `isFocusable` → dispatch em `el` | BAIXO — elementos têm `data-nav-item` |
| Profiles | Idem | BAIXO |
| Home, Movies, Series, Kids | Idem | BAIXO |
| Settings | Idem | BAIXO |

**Sugestão:** Adicionar `__whoIsWatchingActive` e `__profilesActive` se houver relatos de D-Pad não funcionando nessas telas (prioridade baixa).

---

### 1.2 useSpatialNavigation — INPUT/TEXTAREA

**Arquivo:** [hooks/useSpatialNavigation.tsx](hooks/useSpatialNavigation.tsx) (linhas 612-616)

**Correção já aplicada:** Setas (ArrowUp/Down/Left/Right) são permitidas em INPUT/TEXTAREA para navegação no Login quando o foco está em email/senha.

**Debounce:** [utils/dpadDebounce.ts](utils/dpadDebounce.ts) — 120ms entre navegações. Controles baratos enviam eventos repetidos; o debounce evita pular linhas.

---

### 1.3 Teclas de TV Boxes brasileiras

**Arquivo:** [android/MainActivity.java](android/app/src/main/java/com/redx/tvbox/MainActivity.java)

- Suporta keycodes alternativos (260, 262, 160, 166, 167) para STBs
- Se um controle remoto não for reconhecido, o keycode pode não estar mapeado

**Sugestão:** Adicionar log de keycodes desconhecidos para facilitar debug em novos dispositivos:
```java
} else {
  android.util.Log.w("RED-X", "Key não mapeada: " + keyCode);
}
```

---

## 2. WebView / Capacitor

### 2.1 ExoPlayer nativo

**Arquivo:** [services/nativePlayerService.ts](services/nativePlayerService.ts)

- WebView Android não suporta HLS via `<video>` nativo em muitos dispositivos
- O app usa ExoPlayer nativo para LiveTV e VOD
- `playNative()` retorna 0 em caso de erro; o `.catch()` em LiveTVVideo já registra o erro

### 2.2 AudioContext

**Arquivo:** [utils/soundEffects.ts](utils/soundEffects.ts)

- `audioCtx.resume().catch(() => {})` — catch vazio
- Em WebView, autoplay pode falhar; o contexto fica suspenso até a primeira interação
- Sons estão desativados (`playNavigateSound` etc. são silenciosos)

**Sugestão:** Manter como está; se reativar sons, adicionar `logger.warn` no catch.

---

## 3. Performance — TV Box / Dispositivos fracos

### 3.1 backdrop-filter / blur

**Problema:** `backdrop-filter` e `filter: blur` são custosos em GPU e podem causar lag em TV Boxes antigos.

**Arquivos afetados:**
- [pages/Login.tsx](pages/Login.tsx): `backdrop-blur-[30px]`
- [pages/WhoIsWatching.tsx](pages/WhoIsWatching.tsx): `backdrop-blur-[30px]`
- [pages/LiveTV.tsx](pages/LiveTV.tsx): múltiplos `backdrop-blur-*`
- [pages/Details.tsx](pages/Details.tsx): `backdrop-blur-xl`, `backdrop-blur-2xl`

**Solução já aplicada:** Classe `.vision-glass` em [index.css](index.css) (linha 577) usa `background` linear em vez de `backdrop-filter` para TV Box.

**Sugestão:** Criar classe utilitária `tv-safe-glass` e usar em páginas críticas (Login, WhoIsWatching) quando detectar TV Box:
```css
@media (prefers-reduced-motion: reduce) or (pointer: coarse) {
  .backdrop-blur-\[30px\] { backdrop-filter: none; }
}
```
Ou detectar via `navigator.userAgent` / Capacitor e aplicar classe condicional.

### 3.2 AnimatedBackground

**Arquivo:** [components/AnimatedBackground.tsx](components/AnimatedBackground.tsx)

- Já está estático (sem Framer Motion)
- Usa gradientes e blur fixos — adequado para TV Box

---

## 4. Promises e Tratamento de Erros

### 4.1 Catches vazios

Vários `.catch(() => {})` escondem erros e dificultam debug:

| Arquivo | Linha | Chamada | Sugestão |
|---------|-------|---------|----------|
| LiveTVPreloader | 21 | `ensureLiveTVEPGReady()` | `logger.warn('[EPG] Falha:', err)` |
| LiveTV | 278 | `ensureLiveTVEPGReady()` | Idem |
| channelsService | 95 | `maybeRefreshInBackground` | `logger.warn('[Channels] Refresh falhou:', err)` |
| MediaCard | 61 | `userService.checkStatus` | Manter silencioso (não crítico) |
| VideoCard | 137 | Idem | Idem |
| Player | 116, 137, 146, 246, 264 | `getProgress`, `getTrailer`, etc. | `logger.warn` para falhas de rede |
| HeroBanner | 348 | fetch | `logger.warn` |
| Details | 243 | `fetchSeasonEpisodes` | `logger.warn` para falhas de carregamento |

**Prioridade:** Média — não quebra o app, mas melhora diagnóstico

### 4.2 Promises sem .catch()

| Arquivo | Chamada | Status |
|---------|---------|--------|
| Subscribers | `getAllPlans().then(setPlans)` | ✅ Corrigido |
| LiveTVPreloader | `channelsService.loadChannels()` | ✅ Corrigido |
| LiveTVVideo | `playNative()` | ✅ Corrigido |

---

## 5. IndexedDB e Storage

### 5.1 IndexedDB em WebView

**Arquivos:** [utils/epgIdbStorage.ts](utils/epgIdbStorage.ts), [services/channelsService.ts](services/channelsService.ts), [public/assets/imageLoader.js](public/assets/imageLoader.js)

- Alguns WebViews antigos têm problemas com IndexedDB
- `imageLoader.js` já faz fallback para localStorage
- `channelsService` verifica `idbAvailable` e usa localStorage como fallback

**Sugestão:** Garantir que `epgIdbStorage` tenha fallback em memória se IndexedDB falhar (ex.: em modo privado).

### 5.2 localStorage em build

**Arquivo:** [index.html](index.html) (linhas 133-144)

- Em build novo, limpa sessionStorage e IndexedDB EPG
- Remove chaves do localStorage exceto `redx-catalog-cache`
- Pode causar logout em atualizações — comportamento esperado para forçar re-login

---

## 6. Variáveis de Ambiente

**Arquivo:** [config/env.ts](config/env.ts)

- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` são obrigatórias
- Se faltarem, o app lança erro na inicialização
- [vite.config.ts](vite.config.ts) define fallbacks, mas `env.ts` usa `requireEnv` e pode lançar antes

**Sugestão:** Garantir que `.env` ou fallbacks no build estejam configurados antes do deploy.

---

## 7. Outros Pontos de Atenção

### 7.1 Teclado virtual no Login

**Arquivo:** [pages/Login.tsx](pages/Login.tsx) (linhas 288-322)

- Overlay do teclado não tem `data-nav-row`/`data-nav-item`
- Botões respondem apenas a clique/Enter
- Não há navegação D-Pad entre teclas do teclado

**Sugestão:** Adicionar `data-nav-item` nos botões do teclado para permitir navegação por setas (prioridade baixa — TV Box geralmente usa controle remoto para digitar).

### 7.2 Focus inicial

**Arquivo:** [pages/Login.tsx](pages/Login.tsx) (linhas 36-44)

- `__loginActive` é setado no mount
- `focusToFirstRow` é chamado com delay de 100ms

**WhoIsWatching:** Usa `setTimeout` + `querySelector('[data-nav-col="0"]')` para focar — pode falhar se o elemento não existir ou tiver outro nome.

### 7.3 Error Boundary

**Arquivo:** [components/ErrorBoundary.tsx](components/ErrorBoundary.tsx)

- Envolve o conteúdo principal
- Exibe mensagem amigável em caso de crash
- Diferencia erro de config (Supabase) de erro genérico

---

## 8. Resumo de Melhorias — IMPLEMENTADAS (Mar 2025)

| Prioridade | Categoria | Ação | Status |
|------------|-----------|------|--------|
| Alta | Performance | Reduzir uso de `backdrop-filter` em TV Box | ✅ deviceDetector adiciona `tv-box-mode`, CSS desabilita blur |
| Média | Debug | Adicionar `logger.warn` em catches vazios | ✅ LiveTVPreloader, LiveTV, channelsService, HeroBanner, Details, Player |
| Média | TV Box | Log de keycodes não mapeados no MainActivity | ✅ `Log.w("RED-X", "Key nao mapeada: " + keyCode)` |
| Baixa | Navegação | `__whoIsWatchingActive` e `__profilesActive` | ✅ Implementado em WhoIsWatching, Profiles, index.html |
| Baixa | Teclado | Navegação D-Pad no teclado virtual | ✅ data-nav-row/col, onFocus setPosition, focus no abrir |
| Baixa | IndexedDB | Fallback em memória em epgIdbStorage | Pendente |

---

## 9. Checklist de Validação TV Box

- [ ] Login: D-Pad navega entre email, senha, botão Entrar
- [ ] WhoIsWatching: D-Pad entre perfis e botões
- [ ] Home: D-Pad entre seções e cards
- [ ] LiveTV: D-Pad no menu de canais
- [ ] Details: D-Pad navega entre elementos
- [ ] Player: Back fecha o player
- [ ] Sem lag ou travamentos em telas com blur
- [ ] Vídeo reproduz (ExoPlayer nativo para HLS)
