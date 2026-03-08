# 🔍 AUDITORIA COMPLETA DO PROJETO — RedFlix Streaming

**Data:** 26/02/2026
**Escopo:** Análise de todos os arquivos `.ts`/`.tsx` do projeto `src_clean`
**Ferramentas:** TypeScript compiler (`tsc --noEmit`), grep estático, análise manual

---

## 📊 RESUMO EXECUTIVO

| Categoria | Itens encontrados | Severidade |
|---|---|---|
| **🔴 Erros TypeScript** | 56 erros (53 em VOD.tsx + 3 em outros) | CRÍTICO |
| **🔴 Segurança** | 4 problemas graves | CRÍTICO |
| **🟠 Código morto/quebrado** | 5 arquivos | ALTO |
| **🟡 Bugs de lógica** | 7 problemas | MÉDIO |
| **🟡 Performance** | 8 oportunidades | MÉDIO |
| **🟢 Boas práticas** | 12 melhorias | BAIXO |

---

## 🔴 1. ERROS TYPESCRIPT (56 total — build quebra)

### 1.1 `pages/admin/VOD.tsx` — 53 erros (ARQUIVO QUEBRADO)

O arquivo referencia **30+ variáveis e funções que não existem**. Parece que uma refatoração removeu metade do código mas o JSX ficou referenciando:

| Variável/Função ausente | Linhas | O que deveria ser |
|---|---|---|
| `convertToWebP` | 140, 993, 1011 | Função para converter imagem para WebP no browser |
| `years`, `platforms`, `genres` | 346, 350, 354 | Arrays derivados (useMemo) dos filtros |
| `selectedIds`, `setSelectedIds` | 365, 369, 400, 418, 422 | useState<Set<string>> para seleção múltipla |
| `handleBulkDelete` | 375 | Callback para deletar itens selecionados |
| `handleSelectAll` | 399 | Callback para selecionar/deselecionar todos |
| `filteredItems` | 400, 417 | useMemo com items filtrados por search/type/year |
| `handleSelect` | 423 | Callback para toggle seleção individual |
| `handleEdit` | 493 | Callback para abrir modal de edição |
| `handleExportCSV` | 564 | Exportar catálogo como CSV |
| `handleBatchUpload` | 600 | Upload em massa de conteúdo |
| `handleImportFromUrl` | 643, 889 | Importar de URL M3U/JSON |
| `importKidsCount` | 684 | Contador de itens kids na importação |
| `importAvailableGenres` | 720 | Gêneros disponíveis no arquivo importado |
| `importMinYear`, `importMaxYear` | 726, 731 | Range de anos no arquivo importado |
| `importAvailableGroups` | 740 | Grupos disponíveis no arquivo importado |
| `selectOnlyFiltered`, `selectAllFiltered`, `deselectAllFiltered` | 766, 769, 772 | Callbacks de seleção no preview de importação |
| `filteredImportMovies`, `filteredImportSeries` | 795-828 | Arrays filtrados da importação |
| `togglePreviewSelect` | 801, 828 | Toggle seleção no preview |
| `formatBytes` | 868 | Formatar tamanho de arquivo |
| `handleImportParse` | 888 | Parsear arquivo importado |
| `handleImportInsert` | 890 | Inserir itens importados no banco |
| `isConvertibleImage` | 993, 1011 | Verificar se imagem pode ser convertida |
| `handleFileUpload` | 1141, 1152, 1163 | Upload de arquivo individual |
| `handleSave` | 1252 | Salvar edição |
| `handleDeleteConfirm` | 1271 | Confirmar exclusão |

**Causa raiz:** O arquivo foi editado parcialmente — a **lógica (useState, useCallback, useMemo, funções handler)** foi removida ou nunca foi adicionada, mas o **JSX continua referenciando tudo**. O VOD.tsx está renderizando ~1280 linhas de JSX que depende de ~30 funções/variáveis que não existem.

**Impacto:** ⚠️ A página Admin VOD **NÃO FUNCIONA** em produção. React vai dar crash ao tentar renderizar.

---

### 1.2 `components/Futebol/Hero.tsx` — Arquivo vazio (2 bytes)

```
components/Futebol/index.ts:1 → export { default as Hero } from './Hero';
```
O `index.ts` exporta `default` de `Hero.tsx`, mas o arquivo está vazio (só quebras de linha). Qualquer página que importe `Hero` de `@/components/Futebol` vai crashar.

**Impacto:** Página Futebol pode crashar se `Hero` for usado.

---

### 1.3 `components/QualitySelector.tsx` — Módulo inexistente

```typescript
import { QualityLevel, StreamStats, HlsStreamingManager } from '@/services/hlsStreamingService';
```
O arquivo `services/hlsStreamingService.ts` **não existe** no projeto. O `QualitySelector` importa tipos e classe de um módulo que nunca foi criado.

**Impacto:** Se QualitySelector for importado, build falha. Atualmente não é importado em nenhum lugar (código morto), então não impacta o app.

---

### 1.4 `components/VideoCard.tsx` — Prop inexistente

```typescript
<LazyImage ... rootMargin="400px" />
```
`LazyImageProps` não tem a prop `rootMargin`. TypeScript rejeita.

**Impacto:** Funciona em runtime (React ignora props extras em JSX), mas é type error no build.

---

## 🔴 2. SEGURANÇA (4 problemas graves)

### 2.1 🔴 `.env` com secrets REAIS commitado no repositório

O arquivo `.env` contém **chaves REAIS de produção**:

| Secret | Risco |
|---|---|
| `VITE_SUPABASE_ANON_KEY=eyJ...` | Chave real do Supabase (JWT) |
| `VITE_TMDB_API_KEY=ddb1bdf6...` | API key real do TMDB |
| `VITE_TMDB_READ_TOKEN=eyJ...` | Token real de leitura TMDB |
| `VITE_ADULT_PIN=1234` | PIN adulto em texto plano |

**Agravante:** Não existe `.gitignore` no projeto. O `.env` está sendo versionado.

**Risco:** Qualquer pessoa com acesso ao repo tem acesso total ao Supabase e TMDB.

**Ação urgente:**
1. Criar `.gitignore` com `.env`
2. Regenerar TODAS as chaves (Supabase, TMDB)
3. Usar `git filter-branch` ou `BFG Repo-Cleaner` para remover `.env` do histórico

---

### 2.2 🔴 Sem `.gitignore`

O projeto **não tem `.gitignore`**. Isso significa:
- `.env` é commitado (secrets expostos)
- `node_modules/` pode ser commitado (repo enorme)
- `dist/` pode ser commitado (builds desnecessários)
- Arquivos temporários e IDE ficam no repo

---

### 2.3 🟠 VITE_* secrets expostos no frontend bundle

Todas as variáveis `VITE_*` são incluídas no bundle JavaScript final pelo Vite. Isso é by design, mas significa que:
- `VITE_SUPABASE_ANON_KEY` — visível no browser (esperado para Supabase anon key, mas confirmar RLS)
- `VITE_TMDB_API_KEY` — visível no browser (pode ser abusada)
- `VITE_ADULT_PIN=1234` — **PIN adulto visível no código-fonte do browser** (qualquer usuário pode ver)

**Risco do PIN:** Qualquer pessoa pode abrir DevTools → Sources → buscar "1234" e desbloquear conteúdo adulto.

---

### 2.4 🟡 PIN adulto inseguro

```typescript
// AdultPinModal.tsx:16
const CORRECT_PIN = getAdultPin(); // Constante module-level
```
O PIN é carregado uma vez no módulo e fica em memória como string. Fácil de extrair via DevTools.

**Recomendação:** Validar PIN no backend (Supabase function) em vez de comparar no frontend.

---

## 🟠 3. CÓDIGO MORTO / QUEBRADO (5 itens)

### 3.1 `components/QualitySelector.tsx` — 357 linhas de código morto

Componente completo (357 linhas) que importa de `hlsStreamingService` que não existe. **Não é importado em nenhum outro arquivo.** Pode ser deletado com segurança.

### 3.2 `services/localBanners.ts` — Deprecated, retorna vazio

Marcado como `@deprecated`. Exporta arrays vazios. Nenhum código ativo depende dele (HeroBanner usa TMDB API agora). Pode ser deletado.

### 3.3 `components/Futebol/Hero.tsx` — Arquivo vazio

Apenas 2 bytes (duas quebras de linha). Exportado pelo `index.ts` mas conteúdo não existe.

### 3.4 `LegacyApp.tsx` — 16 imports, app legado inteiro

Arquivo grande com app legado completo. Se não é mais usado, adiciona peso desnecessário ao bundle se importado em algum lugar.

### 3.5 `services/p2pService.ts` — P2P não integrado

Serviço P2P completo com WebRTC/DataChannel, mas nenhum componente do app o utiliza ativamente. ~300 linhas de código não utilizado.

---

## 🟡 4. BUGS DE LÓGICA (7 itens)

### 4.1 `cacheService.ts` — setInterval sem cleanup

```typescript
// Linha 715 — setInterval global, nunca limpo
setInterval(() => {
  _instance?.cleanup().catch(() => {});
}, 10 * 60 * 1000);
```
Timer global que nunca é limpo. Em SPA com hot reload (dev), acumula timers.

### 4.2 `swRegister.ts` — setInterval dentro de Promise (sem cleanup)

```typescript
setInterval(() => reg.update(), 30 * 60 * 1000);
```
O `setInterval` é criado dentro de `.then()` e nunca é limpo. Se o SW for desregistrado ou a Promise for re-executada, acumula timers.

### 4.3 `LazyImage.tsx` — Usa `process.env.NODE_ENV` em vez de `import.meta.env.DEV`

```typescript
if (process.env.NODE_ENV !== 'production') {
```
O projeto usa Vite, que não define `process.env.NODE_ENV` por padrão. Deveria usar `import.meta.env.DEV`.

### 4.4 `VideoCard.tsx` — Passa prop `rootMargin` não suportada

```typescript
<LazyImage rootMargin="400px" />
```
`LazyImageProps` não aceita `rootMargin`. A prop é ignorada silenciosamente. Se a intenção era lazy loading com margem, precisa ser implementado no `LazyImage`.

### 4.5 `AdultPinModal.tsx` — Fallback PIN incorreto

```typescript
return String(0).padStart(4, '0'); // Retorna "0000"
```
Se `VITE_ADULT_PIN` não estiver configurado, o PIN default é "0000". Deveria ser documentado ou ter um fallback mais seguro.

### 4.6 `supabaseService.ts` — SELECT * em múltiplas queries

Várias queries ainda usam `SELECT *`:
- `getMoviesByGenre()`, `getSeriesByGenre()` — `.select('*')`
- `getChannelsByCategory()` — `.select('*')`
- `getMovieById()`, `getSeriesById()`, `getSeriesByTmdbId()` — `.select('*')`
- `getBannerSeries()` — `.select('*')`
- `getSeasons()`, `getEpisodes()` — `.select('*')`
- `getUserSettings()`, `getUserDevices()`, etc.

A query de `getAllChannels` já foi otimizada (sessão anterior), mas as demais ainda buscam todas as colunas.

### 4.7 Catch blocks vazios (27 instâncias em 9 arquivos)

```typescript
} catch {} // Silencia erros sem logging
```
Encontrados em: `LegacyApp.tsx` (5), `p2pService.ts` (5), `HeroBanner.tsx` (4), `cacheService.ts` (4), `errorStore.ts` (4), `VOD.tsx` (2), `ActionModal.tsx` (1), `Player.tsx` (1), `AdultPinModal.tsx` (1).

Erros silenciados dificultam debugging em produção.

---

## 🟡 5. PERFORMANCE (8 oportunidades)

### 5.1 `supabaseService.ts` — SELECT * generalizado

~15 queries usam `SELECT *`. Para tabelas com muitas colunas (movies, series), isso transfere dados desnecessários. Listar colunas explícitas reduz payload.

### 5.2 Uso excessivo de `any` (228 instâncias em 50 arquivos)

Arquivos com mais `any`:
- `supabaseService.ts` — 23
- `adminService.ts` — 17
- `tmdb.ts` — 17
- `VOD.tsx` — 16
- `Details.tsx` — 14
- `LegacyApp.tsx` — 13

`any` desabilita type-checking e pode esconder bugs silenciosamente.

### 5.3 Console.log direto em produção (15 instâncias)

Arquivos que usam `console.log/warn/error` direto (em vez do `logger` centralizado):
- `sportsApi.ts` — 5 chamadas
- `LiveTVVideo.tsx` — 2
- `swRegister.ts` — 2
- `LazyImage.tsx` — 1
- `FutebolPage.tsx` — 1

O projeto tem um `logger.ts` centralizado que silencia logs em produção. Esses arquivos não o utilizam.

### 5.4 TODO/FIXME não resolvidos (70 instâncias em 29 arquivos)

Top arquivos:
- `VOD.tsx` — 26 TODOs
- `Subscribers.tsx` — 5
- `IPTV.tsx` — 3
- `Ingestion.tsx` — 3
- `supabaseService.ts` — 3

### 5.5 Bundle size — Futebol/Brasileirão

O módulo Futebol tem 14 componentes + API service. Se não é feature ativa, adiciona peso ao bundle. Considerar lazy loading mais agressivo ou remoção.

### 5.6 `getMovieGenres()` / `getSeriesGenres()` — SELECT genre de TODOS os filmes

```typescript
const { data } = await supabase.from('movies').select('genre');
```
Busca **todos os filmes** só para extrair gêneros únicos. Com 10k+ filmes, é uma query pesada. Melhor usar `DISTINCT` ou cache.

### 5.7 `getChannelsByCategory()` — Ainda usa SELECT *

A query `getAllChannels` foi otimizada na sessão anterior, mas `getChannelsByCategory` ainda usa `SELECT *`.

### 5.8 Falta de virtualização na lista de canais (500+ itens)

Com 500+ canais, todos são renderizados no DOM simultaneamente. Em TV Box com pouca RAM, isso causa jank. Usar `react-virtuoso` ou `react-window`.

---

## 🟢 6. BOAS PRÁTICAS (12 melhorias)

| # | Item | Recomendação |
|---|---|---|
| 1 | **Criar `.gitignore`** | `.env`, `node_modules/`, `dist/`, `.DS_Store`, `*.log` |
| 2 | **Criar `.env.example`** já existe | Verificar se está atualizado com `VITE_ADULT_PIN` |
| 3 | **Tipar retornos de API** | Substituir `any` por interfaces tipadas (Media, Channel, etc.) |
| 4 | **Centralizar console.log** | Usar `logger.ts` em vez de `console.*` direto |
| 5 | **Remover código morto** | `QualitySelector.tsx`, `localBanners.ts`, `Futebol/Hero.tsx` vazio |
| 6 | **Adicionar `rootMargin` ao LazyImage** | Ou remover do VideoCard se não é necessário |
| 7 | **Limpar catch blocks vazios** | Adicionar `logger.warn` pelo menos |
| 8 | **Mover PIN para backend** | Validar no Supabase Edge Function em vez de comparar no frontend |
| 9 | **Resolver TODOs críticos** | 70 TODOs pendentes, priorizar os do admin |
| 10 | **Adicionar ESLint/Prettier** | Projeto tem Prettier no devDependencies mas sem config |
| 11 | **Testes** | Zero testes no projeto — adicionar ao menos para services críticos |
| 12 | **Error boundary** | Existe `ErrorBoundary.tsx` — verificar se cobre todas as rotas |

---

## 📋 PRIORIZAÇÃO DE AÇÕES

### 🔴 URGENTE (fazer agora)

| # | Ação | Esforço | Impacto |
|---|---|---|---|
| 1 | **Criar `.gitignore`** e parar de commitar `.env` | 2 min | Segurança |
| 2 | **Regenerar chaves** Supabase + TMDB (estão expostas) | 10 min | Segurança |
| 3 | **Corrigir `VOD.tsx`** — restaurar as ~30 funções/variáveis faltantes | 2-4h | Funcionalidade |

### 🟠 ALTO (fazer esta semana)

| # | Ação | Esforço | Impacto |
|---|---|---|---|
| 4 | **Mover PIN adulto para backend** | 30 min | Segurança |
| 5 | **Criar `Futebol/Hero.tsx`** com export default (ou remover do index) | 5 min | Estabilidade |
| 6 | **Deletar código morto** (QualitySelector, localBanners) | 5 min | Limpeza |
| 7 | **Fix LazyImage** — `process.env` → `import.meta.env` | 1 min | Bug |

### 🟡 MÉDIO (fazer quando possível)

| # | Ação | Esforço | Impacto |
|---|---|---|---|
| 8 | **Otimizar SELECT *** em queries Supabase | 30 min | Performance |
| 9 | **Substituir console.log direto por logger** | 15 min | Boas práticas |
| 10 | **Limpar catch blocks vazios** | 20 min | Debugging |
| 11 | **Adicionar rootMargin ao LazyImage** (ou remover do VideoCard) | 10 min | Type safety |

### 🟢 BAIXO (backlog)

| # | Ação | Esforço | Impacto |
|---|---|---|---|
| 12 | **Reduzir uso de `any`** (228 instâncias) | Contínuo | Type safety |
| 13 | **Resolver 70 TODOs** | Contínuo | Completude |
| 14 | **Virtualizar lista de canais** | 2-4h | Performance TV Box |
| 15 | **Adicionar testes** | Contínuo | Qualidade |
| 16 | **Configurar ESLint** | 30 min | Code quality |

---

## 📊 HEALTH SCORE DO PROJETO

| Dimensão | Score | Nota |
|---|---|---|
| **Segurança** | 3/10 | .env exposto, PIN no frontend, sem .gitignore |
| **TypeScript** | 5/10 | 56 erros, 228x `any`, mas maioria é VOD.tsx |
| **Funcionalidade** | 7/10 | App funciona exceto admin VOD e edge cases |
| **Performance** | 7/10 | Boas otimizações (SW, prefetch, WebP), mas SELECT * generalizado |
| **Code Quality** | 6/10 | Código bem organizado, mas código morto e catch vazios |
| **Testes** | 0/10 | Zero testes |
| **Geral** | **5.5/10** | Funcional mas com riscos de segurança e admin quebrado |
