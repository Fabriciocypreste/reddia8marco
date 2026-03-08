# Auditoria de Erros e Melhorias — Redflix

**Data:** 04/03/2026  
**Objetivo:** Identificar erros, validar funcionamento e sugerir melhorias

---

## 1. CORREÇÕES APLICADAS

### 1.1 LegacyApp.tsx

| Item | Problema | Correção |
|------|----------|----------|
| **handleTVBack deps** | `routeNavigate` no array de dependências sem uso | Removido da lista de deps |
| **Header gradient** | `bg-linear-to-b` (classe possivelmente inválida) | Alterado para `bg-gradient-to-b` |
| **Details sem media** | `selectedMedia!` poderia causar crash se null | Guard: se `!selectedMedia`, redireciona para Home/Kids |
| **Player sem media** | Mesmo risco com `selectedMedia!` | Guard idêntico antes de renderizar Player |

### 1.2 Login.tsx

| Item | Problema | Correção |
|------|----------|----------|
| **Gradientes** | `bg-linear-to-br` e `bg-linear-to-b` | Alterados para `bg-gradient-to-br` e `bg-gradient-to-b` |

---

## 2. AVISOS DE BUILD (NÃO CRÍTICOS)

| Aviso | Origem | Sugestão |
|-------|--------|----------|
| `Gradient has outdated direction syntax` | PostCSS/Tailwind — radial-gradient em CSS | Atualizar sintaxe em `index.css` (linha 167) e `redx-bg.css` se necessário |
| `The glob option "as" has been deprecated` | Vite — provavelmente import de assets | Verificar imports com `?url` e migrar para `query` |

---

## 3. VALIDAÇÃO

### Build
- ✅ `npm run build` concluído com sucesso
- ✅ Sem erros de TypeScript
- ✅ Sem erros de lint nos arquivos alterados

### Fluxos principais
- **Auth:** `currentPage` inicia em `Page.LOGIN`; effect redireciona conforme `user` e `isProfileSelected`
- **Navegação:** `navigate()` sempre define `selectedMedia` antes de ir para DETAILS/PLAYER
- **Guards:** Details e Player agora redirecionam se `selectedMedia` for null (edge case)

---

## 4. SUGESTÕES DE MELHORIA

### 4.1 Testes automatizados
- **Situação:** Não há arquivos `*.test.ts` ou `*.spec.ts`
- **Sugestão:** Adicionar Vitest + React Testing Library para:
  - Fluxo de login (mock Supabase)
  - Navegação entre páginas
  - Guards de `selectedMedia` em Details/Player

### 4.2 Tratamento de erros
- **Player:** ErrorBoundary já cobre crash e redireciona
- **Details:** Considerar ErrorBoundary em torno de Details para falhas de TMDB/API
- **useCatalogLoader:** Verificar se erros de rede são exibidos ao usuário (toast/fallback)

### 4.3 Acessibilidade
- **Exit confirm:** `aria-labelledby` e `role="dialog"` já presentes
- **Skip links:** Estilo definido em `index.css`; garantir que existam no DOM
- **Focus trap:** Modal de sair e modais de perfil — validar que o foco não escapa

### 4.4 Performance
- **useRowWindowing:** Debounce de 80ms já aplicado
- **Lazy loading:** Páginas carregadas sob demanda
- **LiveTVPreloader:** Pré-carrega canais na inicialização

### 4.5 Outros arquivos com `bg-linear-to-*`
Os seguintes arquivos ainda usam `bg-linear-to-*`. Se o Tailwind v4 do projeto não reconhecer, considerar migrar para `bg-gradient-to-*`:
- `pages/Home.tsx` (linha 105)
- `components/MediaCard.tsx` (linha 292)
- `components/TrailerBanner.tsx` (linha 74)
- `components/MediaRow.tsx` (linha 97)
- `features/livetv/components/ChannelList.tsx` (linha 157)
- Páginas admin (VOD, Ingestion, etc.)

---

## 5. CHECKLIST DE TESTES MANUAIS

Para validar em ambiente real (navegador ou TV Box):

- [ ] **Login:** E-mail + senha → redireciona para Who Is Watching
- [ ] **Perfis:** Selecionar perfil → redireciona para Home/Kids
- [ ] **Navegação:** Início, Filmes, Séries, etc. — troca de página sem erro
- [ ] **Detalhes:** Clicar em card → abre Details
- [ ] **Player:** Play em filme/série → abre Player (com ou sem stream_url)
- [ ] **Voltar:** Back/Escape em cada tela — comportamento esperado
- [ ] **Sair:** Na Home, Back 2x → modal "Tem certeza?" → Sim fecha app
- [ ] **TV Box:** D-pad navega corretamente; ícones de plataforma não tremem

---

## 6. RESUMO

| Categoria | Status |
|-----------|--------|
| Erros críticos corrigidos | ✅ |
| Build | ✅ OK |
| Guards contra null | ✅ Adicionados |
| Gradientes (LegacyApp, Login) | ✅ Corrigidos |
| Testes automatizados | ⚠️ Ausentes |
| Avisos de build | ⚠️ 2 não críticos |
