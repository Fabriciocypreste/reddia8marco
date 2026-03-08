# Auditoria — LiveTV: Navegação por Controle Remoto

**Data:** Março 2025  
**Foco:** Página LiveTV (`/canais`) — navegação completa por D-Pad/controle remoto em TV Box

**Status:** ✅ Correções aplicadas (Março 2025)

---

## 1. RESUMO EXECUTIVO

| Área | Status | Prioridade |
|------|--------|------------|
| Bridge `__dispatchTVKey__` | ✅ Integrado | — |
| Fluxo principal (categorias ↔ canais) | ✅ Corrigido | — |
| EPG (guia de programação) | ✅ Corrigido (Left navega na grade) | — |
| Teclado de busca | ✅ Funcional | — |
| Modal senha adultos | ✅ Corrigido (Back fecha modal) | — |
| ChannelUp/ChannelDown | ✅ Implementado | — |
| Teclas numéricas (0–9) | ✅ Implementado | — |
| Listener (capture) | ✅ Com capture: true | — |

---

## 2. ARQUITETURA DE NAVEGAÇÃO

### 2.1 Áreas de foco (`focusArea`)

```
guide → search → channels
   ↑       ↑         ↑
   └───────┴─────────┴── categories (sidebar esquerda)
```

- **guide**: Botão "Guia" (abre EPG overlay)
- **search**: Campo de busca (abre teclado virtual)
- **channels**: Lista de canais da categoria aberta
- **categories**: Lista de categorias na sidebar

### 2.2 Fluxo de teclas reconhecidas

| Tecla | Bridge (index.html) | MainActivity | LiveTV handler |
|-------|---------------------|--------------|----------------|
| ArrowUp/Down/Left/Right | ✅ | ✅ | ✅ |
| Enter, Space, OK, Select | ✅ | ✅ (Enter) | ✅ |
| Escape, Backspace, Back | ✅ | ✅ (Back→Backspace) | ✅ |
| ChannelUp, ChannelDown | ✅ | ❌ não mapeado | ❌ não tratado |
| 0–9 | ✅ | ❌ não mapeado | ❌ não tratado |

---

## 3. BUGS CRÍTICOS

### 3.1 EPG: Left sempre fecha o overlay (linhas 357–361)

**Problema:** Quando o guia de programação está aberto, **qualquer** pressionamento de Left fecha o overlay. O usuário não consegue navegar para a esquerda dentro da grade de programas (entre blocos de horário).

**Causa:** O bloco `if (showGuideOverlay && isLeft)` (357–361) é executado **antes** do bloco que trata navegação no EPG (367–388). Assim, `isLeft && focusedEpgCol > 0` nunca é alcançado.

**Comportamento esperado:**
- `focusedEpgCol > 0`: Left deve mover para o bloco anterior (esquerda)
- `focusedEpgCol === 0`: Left deve fechar o overlay

**Correção sugerida:** Remover o bloco 357–361 e tratar Left dentro do bloco do EPG:

```tsx
} else if (isLeft && focusedEpgCol > 0) {
  setFocusedEpgCol((c) => c - 1);
} else if (isLeft && focusedEpgCol === 0) {
  setShowGuideOverlay(false);
}
```

---

### 3.2 Modal senha adultos: Back sai da página (linhas 333–356)

**Problema:** Com o modal de senha aberto, Back/Escape fecha a LiveTV e volta para a home em vez de fechar o modal.

**Causa:** O bloco `if (isBack)` não verifica `showAdultPasswordModal`. O fluxo cai em `onBack()` ou `navigate('/')`.

**Correção sugerida:** Incluir o modal no início do bloco Back:

```tsx
if (isBack) {
  e.preventDefault();
  e.stopPropagation();
  if (showAdultPasswordModal) {
    handleAdultPasswordCancel();
    return;
  }
  if (showSearchKeyboard) { ... }
  // ...
}
```

---

## 4. TECLAS NÃO IMPLEMENTADAS

### 4.1 ChannelUp / ChannelDown

O bridge em `index.html` envia `ChannelUp` e `ChannelDown`, mas o LiveTV não trata essas teclas. Em controles com botões Canal+/Canal−, nada acontece.

**Sugestão:** Mapear no MainActivity (KeyCode 166/167) e no LiveTV:
- **ChannelUp**: próximo canal na lista
- **ChannelDown**: canal anterior na lista

### 4.2 Teclas numéricas (0–9)

O bridge suporta números, mas o LiveTV não usa para troca direta de canal (ex.: 101 → canal 101). Implementação opcional, mas comum em players IPTV.

---

## 5. INCONSISTÊNCIAS E EDGE CASES

### 5.1 Primeira tecla após menu oculto (linhas 427–429)

Quando `uiState !== 'menu'` (menu escondido), o handler faz `setFocusArea('categories')` e retorna **sem** processar a tecla. O menu reaparece (`setUiState('menu')` na linha 364), mas a primeira tecla não move o foco.

**Impacto:** O usuário precisa pressionar duas vezes: uma para mostrar o menu e outra para navegar.

**Sugestão:** Avaliar se a primeira tecla deve já mover o foco (ex.: Up no primeiro canal ir para a última categoria).

### 5.2 Listener sem `capture: true`

O LiveTV usa `window.addEventListener('keydown', handleKeyDown)` sem capture. Em modais/overlays com foco em inputs, o evento pode ser tratado por outro elemento antes de chegar ao handler.

**Sugestão:** Usar `{ capture: true }` para garantir prioridade:

```tsx
window.addEventListener('keydown', handleKeyDown, { capture: true });
```

### 5.3 Categoria vazia ou sem canais

Se `channelList` estiver vazio (ex.: busca sem resultados), `chanIndex` fica 0 e `channelList[0]` é `undefined`. O código chama `setFocusedChannel(ch.id)` com `ch` undefined em alguns fluxos. Há proteção com `if (ch)`, mas vale revisar todos os caminhos.

### 5.4 Duplicação de condição em `isUp` (linhas 418–422 e 423–429)

Existem dois blocos com `focusArea === 'channels' && channelList.length > 0`:
- Primeiro: channels → search (Up sobe para o campo de busca)
- Segundo: channels → canal anterior (Up no canal)

O primeiro bloco é sempre executado quando em `channels`, então o segundo nunca roda. O segundo bloco é código morto. O comportamento atual (Up em channels → search) está correto; o bloco morto pode ser removido.

---

## 6. FLUXO DETALHADO POR TECLA

### 6.1 Back (Escape, Backspace, Back)

1. Teclado de busca aberto → fecha teclado, foco em channels
2. `focusArea === 'search'` (sem teclado) → foco em channels
3. EPG overlay aberto → fecha overlay
4. Modal senha adultos → **BUG**: deveria fechar modal, hoje sai da página
5. Caso contrário → `onBack()` ou `navigate('/')`

### 6.2 Up

| focusArea | Ação |
|-----------|------|
| guide | Nenhuma (já no topo) |
| search | guide |
| channels | search |
| categories | categoria anterior (wrap) |

### 6.3 Down

| focusArea | Ação |
|-----------|------|
| guide | search |
| search | channels (foco no primeiro canal) |
| channels | próximo canal (wrap) |
| categories | próxima categoria (wrap) |

### 6.4 Right

| focusArea | Ação |
|-----------|------|
| guide | categories |
| categories | abre categoria, foco em channels (exceto adulto sem senha) |
| channels | — (não tratado) |

### 6.5 Left

| focusArea | Ação |
|-----------|------|
| search | categories |
| channels | categories |
| categories | guide |
| guide | `setIsSidebarHovered(false)` (inicia timer para ocultar) |
| **EPG overlay** | **BUG**: sempre fecha; deveria navegar à esquerda quando `focusedEpgCol > 0` |

### 6.6 Enter

| focusArea | Ação |
|-----------|------|
| guide | abre EPG overlay |
| search | abre teclado virtual |
| channels | seleciona canal (toca) |
| categories | abre categoria (ou modal senha se adulto) |

---

## 7. SINCRONIZAÇÃO DE FOCO (useEffect 531–545)

O `useEffect` que sincroniza o foco com o DOM chama `scrollIntoView` e `focus()` nos elementos. Pontos de atenção:

- **guide**: `livetv-guide-btn`
- **search**: `livetv-search-btn`
- **categories**: `cat-${focusedCategory}`
- **channels**: `chan-${focusedChannel}`

Se o elemento não existir (ex.: categoria fechada, lista vazia), o foco pode ficar indefinido. O código usa `?.` para evitar erros, mas não há fallback explícito.

---

## 8. CHECKLIST DE VALIDAÇÃO (TV Box)

- [ ] **Categorias**: Up/Down navegam, Right abre, Left volta para guide
- [ ] **Canais**: Up vai para search, Down para próximo canal, Enter seleciona
- [ ] **Busca**: Enter abre teclado, Back fecha
- [ ] **Teclado virtual**: setas navegam, Enter confirma tecla, Back fecha
- [ ] **EPG overlay**: Up/Down entre canais, Left/Right entre blocos, Left na coluna 0 fecha
- [ ] **Modal senha**: Back fecha modal (não sai da página)
- [ ] **Back geral**: fecha overlays em camadas, depois sai da LiveTV

---

## 9. ARQUIVOS RELEVANTES

| Arquivo | Função |
|---------|--------|
| `pages/LiveTV.tsx` | Handler de teclas, fluxo de foco |
| `index.html` | Bridge `__dispatchTVKey__` |
| `android/.../MainActivity.java` | Mapeamento KeyCode → nome |

---

## 10. RECOMENDAÇÕES PRIORITÁRIAS

| # | Ação | Prioridade |
|---|------|------------|
| 1 | Corrigir Left no EPG (navegar antes de fechar) | Alta |
| 2 | Tratar Back no modal de senha adultos | Alta |
| 3 | Adicionar `{ capture: true }` no listener de teclas | Média |
| 4 | Implementar ChannelUp/ChannelDown no LiveTV e MainActivity | Média |
| 5 | Remover bloco morto em `isUp` (linhas 423–429) | Baixa |
| 6 | (Opcional) Teclas 0–9 para troca direta de canal | Baixa |
