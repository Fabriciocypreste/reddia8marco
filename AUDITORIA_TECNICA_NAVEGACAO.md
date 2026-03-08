# Auditoria Técnica — Navegação, Tremores e App Não Abre

**Data:** 03/03/2026  
**Sintomas reportados:** Ícones tremendo, seta saindo do app, navegação quebrada, app não abre

---

## 1. ERROS CRÍTICOS ENCONTRADOS

### 1.1 Auth Flow Bypassado para "Teste" (LegacyApp.tsx)

**Arquivo:** `LegacyApp.tsx` linhas 75, 126-156

**Problema:** O fluxo de autenticação foi **completamente desativado** com comentários "TEMPORARIAMENTE BYPASSADO PARA TESTE":

- `currentPage` inicia como `Page.HOME` (linha 75) em vez de `Page.LOGIN`
- O auth effect não verifica se `user` existe — pula direto para HOME
- Não verifica seleção de perfil
- Força `setCurrentPage(Page.HOME)` sempre que está em LOGIN/PROFILES/PLANS

**Impacto:**
- App abre direto na HOME sem login
- Sem `user` ou `activeProfile`, o catálogo pode não carregar corretamente
- `profileId` undefined → useCatalogLoader pode falhar ou retornar dados vazios
- Estado inconsistente causa re-renders em cascata
- **App pode não abrir** se houver erro em componente que depende de user/profile

**Correção:** Restaurar o fluxo de auth original (igual ao projeto de referência `src/`).

---

### 1.2 Animação Contínua dos Ícones de Plataforma (StreamingPlatforms.tsx)

**Arquivo:** `components/StreamingPlatforms.tsx` linhas 61-67

**Problema:** A faixa de logos das plataformas tem animação **infinita** de scroll horizontal:

```css
.platform-track {
  animation: scroll 40s linear infinite;
}
```

- A animação só pausa em `:hover` ou `:focus-within` ou `.platform-paused`
- **TV Box não tem hover** — animação nunca pausa
- O foco do controle remoto pode "pular" entre elementos, causando `focus-within` ligar/desligar rapidamente
- Resultado: **ícones tremendo/passando sem parar** — animação pausa/retoma em loop

**Impacto:** Ícones das plataformas (Netflix, Prime, etc.) passam continuamente na tela, causando "tremor" visual.

**Correção:** Pausar animação por padrão em TV Box, ou detectar foco e manter pausado até que o usuário navegue para a row.

---

### 1.3 Foco Saindo do App (useSpatialNavigation + Navigation)

**Arquivo:** `hooks/useSpatialNavigation.tsx` e `components/Navigation.tsx`

**Problemas identificados:**

1. **Navigation.tsx linha 144:**  
   `if (next <= navItems.length + 1)` — ao pressionar ArrowRight no último item (perfil), `next=9` e `9 <= 8` é false. Nada acontece. O foco pode permanecer no botão ou o navegador pode mover para outro elemento (ex.: link fora do app).

2. **useSpatialNavigation tryFocus (linhas 551-566):**  
   Executa `setPosition(rows[0], 0)` em 200ms, 600ms e 1200ms. Se o DOM mudar durante a renderização (lazy rows na Home), as rows podem mudar e o foco pode ir para elemento inexistente ou fora da área visível.

3. **Sem focus trap:**  
   Se não houver elemento `[data-nav-item]` focável na viewport, o foco pode ir para elementos nativos (body, links, etc.) e "sair" do app.

4. **getAllRows() usa `document` quando não há focus trap:**  
   Se não houver modal, `getActiveContainer()` retorna null e `getAllRows(null)` usa `document`. Isso pode incluir rows de componentes que ainda não renderizaram ou que estão em Suspense.

**Impacto:** A seta (indicador de foco) sai da área do app e vai para o sistema ou para elementos invisíveis.

**Correção:** Garantir focus trap em container principal, evitar `focusNavCol` com índice inválido, e limitar tryFocus para não rodar quando a página ainda está carregando.

---

### 1.4 LazyFallback com Background que Pode Causar "Tela Preta"

**Arquivo:** `LegacyApp.tsx` linhas 35-47

**Problema:** O LazyFallback tem `bg-linear-to-b from-black/80 to-transparent` — classe possivelmente inválida (Tailwind v4 usa `bg-gradient-to-b`). Se a classe não for aplicada, o fundo pode ficar preto.

**Além disso:** `animate-pulse-slow` e `animate-spin-slow` — se não estiverem definidas em `index.css` ou `animations.css`, o fallback pode usar animação padrão ou nenhuma.

**Correção:** Verificar classes CSS e garantir que as animações existam.

---

### 1.5 useRowWindowing Causando Re-renders em Cascata (Home.tsx)

**Arquivo:** `pages/Home.tsx` linhas 15-36

**Problema:** O hook `useRowWindowing` escuta `scroll` e atualiza `visibleRange` a cada evento. Em TV Box com scroll automático ou navegação, isso pode gerar muitos re-renders. Rows são montadas/desmontadas dinamicamente.

**Impacto:** Quando rows mudam, os `[data-nav-item]` mudam. O useSpatialNavigation pode tentar focar um item que foi desmontado, causando foco perdido ou comportamento errático.

**Correção:** Aumentar debounce no scroll handler ou usar IntersectionObserver com threshold menor para reduzir atualizações.

---

### 1.6 LiveTVPreloader Removido do App.tsx

**Arquivo:** `App.tsx`

**Problema:** O componente `LiveTVPreloader` foi removido (compare com versões anteriores). Pode haver dependência em outro lugar.

**Correção:** Verificar se a remoção foi intencional ou se deve ser restaurado.

---

### 1.7 Segurança Pode Bloquear Inicialização (App.tsx)

**Arquivo:** `App.tsx` linhas 82-101

**Problema:** `enforceSecurityPolicy()`, `initAntiReverse()`, `initAntiScraping()` rodam no `useEffect`. Se algum deles lançar exceção não tratada ou bloquear a UI (ex.: redirecionar, bloquear render), o app pode não abrir.

**Correção:** O try/catch já existe. Verificar se `enforceSecurityPolicy` pode fazer `window.location` ou `throw` em cenários de TV Box.

---

## 2. PLANO DE CORREÇÃO

### Fase 1 — Restaurar Auth Flow (Prioridade Máxima)

1. **LegacyApp.tsx**
   - Restaurar `currentPage` inicial: `Page.LOGIN` (ou `restoredProfile ? Page.HOME : Page.LOGIN` se houver sessão válida)
   - Descomentar e restaurar o bloco completo do auth effect (linhas 126-151)
   - Remover o bloco "Forçar ir para a HOME diretamente para o teste" (linhas 147-151)
   - Garantir que `isTrial` e `activateTrial` estejam no useAuth se o app usar trial

### Fase 2 — Corrigir Animação dos Ícones

2. **StreamingPlatforms.tsx**
   - Pausar animação por padrão em TV Box (detectar via `navigator.userAgent` ou `window.__TVBOX__`)
   - Ou: usar `animation-play-state: paused` por padrão e ativar apenas quando a row estiver focada
   - Ou: remover animação infinita e usar scroll manual/estático

### Fase 3 — Corrigir Navegação por Controle

3. **Navigation.tsx**
   - Corrigir `focusNavCol(next)` para não ultrapassar `navItems.length + 1` (índice máximo = 8)
   - Garantir que ArrowRight no último item faça wrap para o primeiro ou mantenha foco

4. **useSpatialNavigation.tsx**
   - No tryFocus: não executar se `rows.length === 0` ou se a página ainda não carregou
   - Adicionar `resetNavDebounce()` ao trocar de página
   - Considerar focus trap no container principal do LegacyApp

### Fase 4 — Estabilizar Home e LazyFallback

5. **Home.tsx**
   - Adicionar debounce no scroll handler do useRowWindowing (ex.: 100ms)
   - Ou aumentar VISIBLE_BUFFER para reduzir montagem/desmontagem

6. **LegacyApp.tsx / index.css**
   - Verificar se `animate-pulse-slow` e `animate-spin-slow` existem
   - Corrigir `bg-linear-to-b` para `bg-gradient-to-b` se necessário

### Fase 5 — Verificações Adicionais

7. **deviceSecurity.ts**
   - Garantir que `enforceSecurityPolicy` não bloqueie TV Box em cenários normais

8. **App.tsx**
   - Restaurar `LiveTVPreloader` se necessário para pré-carregar canais

---

## 3. ORDEM DE EXECUÇÃO RECOMENDADA

1. Restaurar auth flow (LegacyApp) — **resolve "app não abre"**
2. Pausar animação StreamingPlatforms em TV Box — **resolve "ícones tremendo"**
3. Corrigir Navigation focusNavCol — **resolve "seta sai do app"**
4. Ajustar useSpatialNavigation tryFocus — **estabiliza foco inicial**
5. Debounce useRowWindowing — **reduz re-renders**
6. Verificar classes CSS — **evita fallbacks visuais**

---

## 4. ARQUIVOS A MODIFICAR

| Arquivo | Alterações |
|---------|------------|
| `LegacyApp.tsx` | Restaurar auth flow, currentPage inicial |
| `StreamingPlatforms.tsx` | Pausar animação em TV Box |
| `Navigation.tsx` | Corrigir bounds de focusNavCol |
| `useSpatialNavigation.tsx` | tryFocus condicional, reset debounce |
| `Home.tsx` | Debounce no scroll handler |
| `index.css` ou `animations.css` | Garantir animate-pulse-slow, animate-spin-slow |

---

## 5. REFERÊNCIA PARA O FLUXO DE AUTH CORRETO

Consultar `src/LegacyApp.tsx` (projeto de referência) linhas 111-138 para o auth effect completo e linhas 83-89 para inicialização de currentPage/activeProfile.
