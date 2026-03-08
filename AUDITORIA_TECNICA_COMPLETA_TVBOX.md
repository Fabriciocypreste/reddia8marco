# AUDITORIA TÉCNICA COMPLETA — REACT / VITE / TV BOX

**Data:** 03/03/2026  
**Escopo:** `src_clean` (App principal)

---

## 1. ROTAS DUPLICADAS OU CONFLITANTES

### 1.1 Rotas no App.tsx (OK)

| Rota | Componente | Observação |
|------|------------|------------|
| `/admin` ... `/admin/access-codes` | Admin* | OK |
| `/search` | LegacyApp | OK |
| `/canais` | LiveTVWithChannelParam | OK |
| `/futebol` | FutebolStandaloneRoute | OK |
| `/futebol/time/:teamId` | FutebolTeamStandaloneRoute | OK |
| `/time/:id` | FutebolTeamStandaloneRoute | **Mesmo componente que /futebol/time/:teamId** |
| `/debug` | DebugPage | OK |
| `/*` | LegacyApp | Fallback — OK |

### 1.2 ROTA INEXISTENTE — MediaCard navega para `/watch`

**Arquivo:** `components/MediaCard.tsx` linha 172

```tsx
navigate(`/watch/${media.type === 'series' ? 'tv' : 'movie'}/${tmdb_id || media.id}`);
```

**Problema:** Não existe rota `/watch/*` no App.tsx. A URL `/watch/movie/123` cai no fallback `/*` → LegacyApp. O LegacyApp usa `PATH_TO_PAGE` que não inclui `/watch`. O `currentPage` não é atualizado. O usuário permanece na página atual com URL alterada — comportamento incorreto.

**Quando ocorre:** Quando `onPlay` não é passado ao MediaCard. Na prática, Home/Movies/Series passam `onPlayMedia`, então `onPlay` existe. Porém, se em algum uso do MediaCard `onPlay` for omitido, a navegação para `/watch` falha.

**Correção recomendada:** Remover navegação para `/watch` ou usar `onClick` (ir para Details) quando `onPlay` não existir:

```tsx
// ANTES
if (onPlay) { onPlay(); return; }
navigate(`/watch/${media.type === 'series' ? 'tv' : 'movie'}/${media.tmdb_id || media.id}`);

// DEPOIS — usar onClick (Details) como fallback
if (onPlay) { onPlay(); return; }
onClick(); // ou navigate para Details via callback
```

---

## 2. COMPONENTES DUPLICADOS

### 2.1 Estrutura de pastas (OK)

O app principal usa:
- `pages/Details.tsx` — único Details no fluxo principal
- `pages/Login.tsx` — único Login
- `pages/WhoIsWatching.tsx` — único WhoIsWatching

As pastas `appandroid/`, `mobileapp/`, `tv/`, `como/` são projetos/variantes separados, não carregados pelo App principal.

### 2.2 Fallbacks duplicados (baixo impacto)

| Componente | Uso |
|------------|-----|
| `LazyFallback` | App.tsx, LegacyApp (interno) |
| `DetailsLoadingFallback` | Suspense de Details |
| `PreparingOverlay` | Overlay "Preparando..." |

São variantes com propósito distinto — OK.

---

## 3. EVENTOS DE TECLADO — LISTENERS MÚLTIPLOS

### 3.1 Listeners `keydown` ativos simultaneamente

| Arquivo | Listener | Capture | Quando ativo |
|---------|----------|---------|--------------|
| `hooks/useSpatialNavigation.tsx` | keydown | **true** | Sempre (SpatialNavProvider) |
| `LegacyApp.tsx` | keydown | false | Sempre (Escape/Back/Backspace) |
| `pages/Details.tsx` | keydown | **true** | Em Details |
| `pages/Player.tsx` | keydown | false | Em Player |
| `pages/Player.tsx` | keydown (onFirstInteraction) | **true** | Em Player |
| `pages/LiveTV.tsx` | keydown | **true** | Em LiveTV |
| `pages/Profiles.tsx` | keydown | false | Em Profiles |
| `pages/Search.tsx` | keydown | false | Em Search |
| `pages/Settings.tsx` | keydown | false | Em Settings |
| `components/Navigation.tsx` | keydown (document) | false | Sempre |

### 3.2 Risco de conflito

- **useSpatialNavigation** (capture): trata setas, Escape, Backspace. Roda primeiro.
- **LegacyApp** (bubble): trata Escape/Back/Backspace → `handleTVBack`.
- **Details** (capture): trata Back, setas.

Se `useSpatialNavigation` ou `Details` chamarem `preventDefault` e `stopPropagation`, o LegacyApp pode não receber o evento. O fluxo atual depende da ordem e do uso de `preventDefault`. Em TV Box, o `__dispatchTVKey__` do `index.html` injeta eventos; múltiplos handlers podem reagir ao mesmo evento.

### 3.3 Correção recomendada

Garantir que apenas um handler trate cada tecla por contexto. Ex.: em Details, o handler de Back deve chamar `preventDefault` e `stopPropagation` para que o LegacyApp não execute `handleTVBack` em duplicidade. Verificar se `Details` já faz isso.

---

## 4. EVENTO `redx-native-back` — MÚLTIPLOS LISTENERS

### 4.1 Listeners ativos por contexto

| Contexto | Arquivo | Handler |
|----------|---------|---------|
| Rota /canais | App.tsx → LiveTVWithChannelParam | navigate('/') |
| LegacyApp principal | LegacyApp.tsx | handleTVBack |
| DetailsLoadingFallback | LegacyApp.tsx | onBack |
| PlayerWithBackHandler | LegacyApp.tsx | onClose |
| LiveTV | pages/LiveTV.tsx | handleNativeBack |

### 4.2 Comportamento

O `redx-native-back` é um `CustomEvent` com `cancelable: true`. O primeiro listener que chama `preventDefault()` impede o comportamento padrão. Vários listeners podem rodar; o que importa é que pelo menos um chame `preventDefault` para evitar que o app minimize.

**Risco:** Se dois handlers chamarem `handleBackToPrevious` ou `navigate`, pode haver dupla navegação. Na prática, cada um chama `preventDefault` e executa sua ação. Se ambos navegarem, pode haver flicker ou estado inconsistente.

**Recomendação:** Manter um único ponto central de decisão para Back (ex.: LegacyApp) e os demais apenas chamarem `preventDefault` e delegarem via callback. A estrutura atual já faz isso em boa parte.

---

## 5. RENDER DUPLO — React.StrictMode

**Arquivo:** `index.tsx` linhas 18–21

```tsx
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**Efeito:** Em desenvolvimento, StrictMode monta, desmonta e remonta componentes para detectar efeitos colaterais. Isso pode causar:
- Dupla execução de `useEffect`
- Dupla renderização
- Sensação de “página antiga” antes da correta

**Correção recomendada:** Para TV Box/APK, considerar desativar StrictMode em produção (já não roda em prod) ou removê-lo temporariamente para validar se os sintomas desaparecem:

```tsx
// Opção: desabilitar em Capacitor/TV Box
const isTV = typeof (window as any).Capacitor !== 'undefined';
root.render(isTV ? <App /> : <React.StrictMode><App /></React.StrictMode>);
```

---

## 6. FOCO E NAVEGAÇÃO (TV BOX)

### 6.1 Uso de `focus()` e `querySelector`

| Arquivo | Código | Risco |
|---------|--------|-------|
| `pages/WhoIsWatching.tsx` | `document.querySelector('[data-nav-col="0"]')?.focus()` | Baixo — optional chaining |
| `pages/Details.tsx` | `playButtonRef.current?.focus()` | Baixo |
| `pages/Player.tsx` | `retryButtonRef.current?.focus()` | Baixo |
| `pages/LiveTV.tsx` | `document.getElementById('livetv-back-btn')?.focus()` | Baixo — IDs devem existir |
| `hooks/useSpatialNavigation.tsx` | `element.focus({ preventScroll: true })` | Médio — `element` pode ser null em transições |

### 6.2 Possível crash por foco

Em `useSpatialNavigation.tsx`, funções como `nextFocusGroup`/`prevFocusGroup` obtêm elementos via `querySelector`. Se o DOM mudar durante animação ou Suspense, o elemento pode ser `null`. Verificar se há checagem antes de `focus()`.

---

## 7. CAUSA PROVÁVEL DO CRASH AO USAR SETAS

### 7.1 Hipóteses

1. **Múltiplos handlers de keydown** — Vários componentes tratam setas; um pode navegar ou alterar foco de forma que outro tente acessar elemento inexistente.
2. **Foco em elemento desmontado** — Durante transição de página, `useSpatialNavigation` pode tentar focar elemento que já não existe.
3. **Back sem handler** — Em algumas rotas (ex.: durante Suspense), o listener de `redx-native-back` pode não estar montado, e o app minimiza ou sai.

### 7.2 Arquivos prioritários para revisão

- `hooks/useSpatialNavigation.tsx` — lógica de foco e setas
- `LegacyApp.tsx` — handler de Back e keydown
- `index.html` — `__dispatchTVKey__` e injeção de teclas

---

## 8. CÓDIGO QUE DEVE SER REMOVIDO OU AJUSTADO

### 8.1 MediaCard — navegação para `/watch`

**Arquivo:** `components/MediaCard.tsx`  
**Linha:** 172  

**Código atual:**
```tsx
navigate(`/watch/${media.type === 'series' ? 'tv' : 'movie'}/${media.tmdb_id || media.id}`);
```

**Ação:** Remover ou substituir por fallback que use `onClick` (Details) quando `onPlay` não existir.

### 8.2 StrictMode (opcional)

**Arquivo:** `index.tsx`  
**Linhas:** 18–21  

**Ação:** Considerar desativar em builds TV/APK para reduzir render duplo em dev.

---

## 9. CORREÇÕES RECOMENDADAS

### 9.1 MediaCard — fallback quando `onPlay` não existe

```tsx
// ANTES
const goToWatch = useCallback((e?: React.MouseEvent) => {
  e?.stopPropagation();
  if (onPlay) { onPlay(); return; }
  navigate(`/watch/${media.type === 'series' ? 'tv' : 'movie'}/${media.tmdb_id || media.id}`);
}, [navigate, media, onPlay]);

// DEPOIS
const goToWatch = useCallback((e?: React.MouseEvent) => {
  e?.stopPropagation();
  if (onPlay) { onPlay(); return; }
  onClick(); // Fallback: ir para Details em vez de rota inexistente
}, [onClick, onPlay]);
```

### 9.2 useSpatialNavigation — guard para `focus()`

Garantir que `element` exista antes de chamar `focus()`:

```tsx
if (element && typeof element.focus === 'function') {
  element.focus({ preventScroll: true });
}
```

### 9.3 StrictMode condicional (opcional)

```tsx
const isTV = typeof window !== 'undefined' && typeof (window as any).Capacitor !== 'undefined';
root.render(
  isTV ? <App /> : <React.StrictMode><App /></React.StrictMode>
);
```

---

## 10. RESUMO EXECUTIVO

| Prioridade | Problema | Arquivo | Ação |
|------------|----------|---------|------|
| 1 | Crash/saída ao usar setas | useSpatialNavigation, LegacyApp | Revisar handlers e guards de foco |
| 2 | Página antiga antes da correta | StrictMode, lazy loading | Avaliar StrictMode em TV |
| 3 | Rota `/watch` inexistente | MediaCard.tsx | Trocar por fallback para Details |
| 4 | Múltiplos listeners keydown | Vários | Garantir preventDefault/stopPropagation por contexto |

---

## 11. ROTAS E NAVEGAÇÃO — MAPEAMENTO

```
PATH_TO_PAGE (LegacyApp):
  '/'       → HOME
  '/filmes' → MOVIES
  '/series' → SERIES
  '/kids'   → KIDS
  '/lista'  → MY_LIST
  '/busca'  → SEARCH
  '/search' → SEARCH
  '/canais' → LIVE (via rota separada no App)
  '/futebol'→ FUTEBOL (via rota separada)

NÃO MAPEADO: /watch/* → cai em /* mas não altera currentPage
```
