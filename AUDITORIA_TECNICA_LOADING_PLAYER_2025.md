# Auditoria Técnica Completa — Loading, Tela Preta e Crash ao Assistir

**Data:** 03/03/2025  
**Escopo:** Tela de carregamento, Player, crash ao abrir vídeo

---

## 1. ONDE A LOGO ESTÁ SENDO RENDERIZADA

### Estado atual (após correções anteriores)

| Arquivo | Componente | Linhas | Logo | Duplicada? |
|---------|-------------|--------|------|------------|
| App.tsx | LazyFallback | 65 | 1 logo acima do spinner | Não |
| LegacyApp.tsx | LazyFallback | 39 | 1 logo + svg | Não |
| LegacyApp.tsx | Carregando catálogo | 447 | 1 logo + svg | Não |
| appandroid/LegacyApp.tsx | LazyFallback | 38 | 1 logo + svg | Não |
| appandroid/LegacyApp.tsx | Carregando catálogo | 431 | 1 logo + svg | Não |
| pages/Details.tsx | Loading state | 447 | 1 logo + circle/spinner | Não |
| appandroid/pages/Details.tsx | Loading state | 436 | 1 logo + spinner | Não |

**Conclusão:** A logo não está mais duplicada nos blocos de loading principais. Cada tela de loading exibe **uma única logo** acima do spinner/círculo.

---

## 2. COMPONENTES DE LOADING — POSSÍVEL DUPLICAÇÃO EM CASCATA

### Fluxo de carregamento ao abrir o app

```
App.tsx (Route /*)
  └── React.Suspense fallback={<LazyFallback />}  ← TELA 1
        └── LegacyApp (lazy)
              [LegacyApp carregando...] → mostra LazyFallback do App
              
LegacyApp monta
  └── renderPage() → case Page.LOGIN (ou PROFILES)
        └── React.Suspense fallback={<LazyFallback />}  ← TELA 2
              └── Login (lazy) ou WhoIsWatching (lazy)
                    [Login carregando...] → mostra LazyFallback do LegacyApp
```

**Problema:** Duas telas de loading em sequência com **estilos diferentes**:
- **Tela 1** (App.tsx): `bg-[#0B0B0F]`, logo h-12, spinner/círculo
- **Tela 2** (LegacyApp.tsx): `bg-[#0B0618]`, logo h-14, gradiente, spinner

O usuário pode perceber "duas telas" ou "logo mudando" porque os dois LazyFallback têm aparência distinta.

### Arquivos afetados

| Arquivo | Linhas | Componente |
|---------|--------|-------------|
| App.tsx | 56-81 | LazyFallback |
| LegacyApp.tsx | 36-49 | LazyFallback |

### Correção recomendada

Unificar o visual dos dois LazyFallback (mesmo bg, mesmo tamanho de logo) ou extrair um componente `LoadingScreen` compartilhado.

---

## 3. POR QUE A TELA PRETA ACONTECE

### Sequência ao clicar em Assistir

1. **handlePlayMedia** (LegacyApp.tsx ~268-306): valida `stream_url`, chama `openPlayer` apenas com URL válida
2. **setCurrentPage(Page.PLAYER)** → Player monta
3. **Player** (pages/Player.tsx):
   - `showIntro=true` → **vinheta** (/vinheta.mp4) em tela cheia com `background: #000`
   - Se vinheta falhar (404): `onError` chama `skipIntro` → pula
   - Após `skipIntro`: `showIntro=false`
4. **TV Box (isNativePlatform):**
   - Linhas 643-648: renderiza **div preta intencional** (`background: #000`) enquanto ExoPlayer Activity abre
   - `playNative()` inicia ExoPlayerActivity
   - Período entre fim da vinheta e ExoPlayer aparecer = **tela preta**
5. **Se `activeUrl` for null/undefined:**
   - Linhas 679-696: fallback "Conteúdo Indisponível" ou "Erro no Stream"

### Causas da tela preta prolongada

| Causa | Arquivo | Linhas | Descrição |
|-------|---------|--------|-----------|
| Vinheta com fundo preto | Player.tsx | 619-639 | Vídeo em tela cheia; fundo #000 |
| Div preta entre vinheta e ExoPlayer | Player.tsx | 643-648 | Intencional |
| ExoPlayer demora a carregar | ExoPlayerActivity.java | — | Stream lento ou URL inacessível |
| URL inválida | Player.tsx | 679-696 | Fallback "Conteúdo Indisponível" |

---

## 4. CAUSA DO CRASH AO ABRIR VÍDEO

### Correções já aplicadas (commit anterior)

| Item | Arquivo | Status |
|------|---------|--------|
| try/catch em ExoPlayerActivity | ExoPlayerActivity.java | Implementado |
| RESULT_CANCELED no Activity | ExoPlayerActivity.java | Implementado |
| Reject PluginCall em cancelamento | NativePlayerPlugin.java | Implementado |
| Validação URL antes de playNative | Player.tsx | 418-419: trim, length >= 10 |

### Possíveis causas residuais

| # | Causa | Arquivo | Evidência |
|---|-------|---------|-----------|
| 1 | **ExoPlayerActivity** crash com URL malformada | ExoPlayerActivity.java | Uri.parse pode lançar em URLs inválidas; buildMediaItem tem try/catch |
| 2 | **PluginCall** pendente se Activity crashar antes de finish | NativePlayerPlugin.java | Se crash nativo, handleOnActivityResult não roda |
| 3 | **Memória** em TV Box | — | ExoPlayer + WebView; sistema pode matar processo |
| 4 | **handlePlayPrimary** com stream_url vazio | Details.tsx | 347: `ep.stream_url || media.stream_url || ''` pode ser ''; handlePlayMedia tenta getStreamUrl |

### Fluxo de validação

```
handlePlayMedia(media)
  ├── media.stream_url? → openPlayer (só se não vazio)
  ├── getEpisodeStreamUrl / getStreamUrl
  └── Se não encontrar → Toast + return (não abre Player)

Player recebe media com stream_url
  ├── activeUrl = alternativeUrl || media.stream_url
  ├── Se !activeUrl → fallback "Conteúdo Indisponível"
  └── playNative: guard url.length >= 10, !youtube, !streamError
```

---

## 5. CÓDIGO QUE DEVE SER CORRIGIDO

### 5.1 Unificar LazyFallback (App e LegacyApp)

**Arquivo:** App.tsx e LegacyApp.tsx  
**Problema:** Dois LazyFallback com estilos diferentes causam percepção de "duas telas".

**Sugestão:** Extrair componente compartilhado ou garantir que ambos usem as mesmas classes:

```tsx
// Exemplo: ambos usar bg-[#0B0B0F], logo h-12, mesmo spinner
```

### 5.2 appandroid — StrictMode

**Arquivo:** appandroid/src/main.tsx linha 19  
**Problema:** `React.StrictMode` ativo em appandroid pode causar render duplo.

```tsx
// Atual
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Sugestão (se appandroid for usado em TV Box)
const isTV = typeof (window as any).Capacitor !== 'undefined';
root.render(isTV ? <App /> : <React.StrictMode><App /></React.StrictMode>);
```

### 5.3 Player — Fallback quando activeUrl vazio mas media recebida

**Arquivo:** pages/Player.tsx  
**Linhas:** 679-696  
**Status:** Já existe fallback para `!activeUrl`. Garantir que o usuário não fique em tela preta antes do fallback aparecer — o componente renderiza o fallback imediatamente quando `!activeUrl`.

### 5.4 Details — handlePlayPrimary com episódio sem URL

**Arquivo:** pages/Details.tsx linhas 353-361  
**Código:** Se `firstPlayable` tem `stream_url` vazio, `buildEpisodePlaybackMedia` retorna `stream_url: ''`. O `handlePlayMedia` em LegacyApp não chama `openPlayer` com URL vazia — tenta `getEpisodeStreamUrl`. Se não encontrar, mostra toast. **Comportamento correto.**

---

## 6. PATCH DE CORREÇÃO (Resumo)

| Prioridade | Arquivo | Alteração |
|------------|---------|-----------|
| 1 | App.tsx | LazyFallback: alinhar estilo com LegacyApp (ou extrair componente) |
| 2 | LegacyApp.tsx | LazyFallback: usar mesmo bg e tamanho que App.tsx |
| 3 | appandroid/src/main.tsx | Desativar StrictMode em TV Box (se aplicável) |
| 4 | (já feito) | ExoPlayerActivity, NativePlayerPlugin, Player.tsx |

---

## 7. VERIFICAÇÃO DE ROTAS E NAVEGAÇÃO

- **Player:** Não usa rotas React Router. `LegacyApp` usa `Page.PLAYER` e `setCurrentPage(Page.PLAYER)`.
- **navigate("/player")**, **navigate("/watch")**: Não encontrados no código principal.
- **MediaCard:** `goToWatch` usa `onPlay()` ou `onClick()` (Details) — sem navegação para rota inexistente.

---

## 8. RESUMO EXECUTIVO

| Problema | Status | Observação |
|----------|--------|------------|
| Logo duplicada | Corrigido | Uma logo por tela de loading |
| Loading duplicados | Parcial | Dois LazyFallback em cascata com estilos diferentes |
| Tela preta | Esperado | Período entre vinheta e ExoPlayer; fallback quando sem URL |
| Crash ao assistir | Mitigado | try/catch, validação URL, RESULT_CANCELED |
| StrictMode | Corrigido (root) | Desativado em TV Box no index.tsx |

---

## 9. REGRAS RESPEITADAS

- Não inventar código
- Não criar páginas novas
- Não alterar layout do app
- Apenas identificar problemas e sugerir correções seguras
