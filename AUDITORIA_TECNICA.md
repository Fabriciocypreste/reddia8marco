# Auditoria Técnica Completa — Redflix Streaming

**Data:** Março 2025  
**Escopo:** Projeto `src_clean` (React + Capacitor + Android TV Box)

---

## 1. Resumo Executivo

| Categoria        | Status | Prioridade |
|------------------|--------|------------|
| Segurança        | ⚠️ Atenção | Alta |
| Tratamento de erros | ⚠️ Atenção | Média |
| Performance      | ✅ OK | Baixa |
| Navegação TV Box | ✅ OK | — |
| Código morto / imports | ⚠️ Atenção | Baixa |

---

## 2. Erros e Problemas Encontrados

### 2.1 Segurança

| # | Problema | Local | Severidade |
|---|----------|------|------------|
| 1 | **AdminRoute bypass em dev** — Em `import.meta.env.DEV` ou `localhost`, o admin é acessível sem autenticação. Se o build de produção for feito com `DEV=true` ou o hostname for `localhost`, qualquer usuário acessa `/admin`. | `components/AdminRoute.tsx:11-16` | 🔴 Alta |
| 2 | **PIN adulto padrão `0000`** — `config/env.ts` usa fallback `'0000'` quando `VITE_ADULT_PIN` não está definido. PIN fraco em produção. | `config/env.ts:26` | 🟡 Média |
| 3 | **Variáveis de ambiente no bundle** — `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TMDB_READ_TOKEN` são embutidas no bundle (comportamento esperado do Vite). Garantir que `.env` não seja commitado. | — | 🟡 Média |

**Recomendações:**
- Remover bypass de admin em dev ou usar variável explícita `VITE_ADMIN_BYPASS` (nunca em produção).
- Exigir `VITE_ADULT_PIN` em produção ou validar que não seja `0000`/`1234`.
- Verificar `.gitignore` para `.env` e `.env.local`.

---

### 2.2 Tratamento de Erros

| # | Problema | Local | Severidade |
|---|----------|------|------------|
| 1 | **`catch { }` vazio** — Erros engolidos sem log ou recuperação. | `LegacyApp.tsx:63`, `deviceSecurity.ts:42`, `AuthContext.tsx:94` | 🟡 Média |
| 2 | **`logger.error` sem feedback ao usuário** — Erros logados mas sem toast/mensagem. | Vários serviços | 🟡 Média |
| 3 | **ErrorBoundary genérico** — Fallback não diferencia erro de rede, auth, config. Mensagem única. | `components/ErrorBoundary.tsx` | 🟢 Baixa |
| 4 | **streamService retorna `null`** — `getStreamUrl` retorna `null` quando não confiável; nem sempre há feedback claro na UI. | `services/streamService.ts` | 🟡 Média |

**Recomendações:**
- Em `catch` vazios, adicionar `logger.warn('...', e)` ou `// noop intencional`.
- Para erros críticos (stream, auth), usar `useToast` ou estado de erro na UI.
- ErrorBoundary: mapear tipos de erro (config, rede, auth) para mensagens específicas.

---

### 2.3 Código e Estrutura

| # | Problema | Local | Severidade |
|---|----------|------|------------|
| 1 | **VOD.tsx imports relativos** — Usa `../../layouts/AdminLayout` e `../../services/...`. Funciona, mas inconsistente com `@/` usado em outros arquivos. | `pages/admin/VOD.tsx` | 🟢 Baixa |
| 2 | **deviceSecurity checkRoot** — Loop em `rootIndicators` com `try/catch` vazio; nunca retorna `true`. Função sempre retorna `false`. | `utils/deviceSecurity.ts:38-42` | 🟡 Média |
| 3 | **AntiDebug desabilitado** — Comentário indica que foi desabilitado por performance em TV Box. Código morto parcial. | `utils/antiReverse.ts:58-60` | 🟢 Baixa |

---

### 2.4 Dependências e Build

| # | Problema | Local | Severidade |
|---|----------|------|------------|
| 1 | **vite.config envDir** — `envDir: path.resolve(__dirname, '..')` aponta para pasta pai. Garantir que `.env` esteja no lugar correto. | `vite.config.ts:7` | 🟢 Baixa |
| 2 | **sourcemap: false** — Dificulta debug em produção. Considerar `sourcemap: true` para builds de staging. | `vite.config.ts:15` | 🟢 Baixa |

---

## 3. Melhorias Sugeridas

### 3.1 Segurança

1. **AdminRoute**
   - Usar `VITE_ADMIN_BYPASS` explícito (ex: `"true"` em dev) em vez de `import.meta.env.DEV`.
   - Em CI/CD, garantir que builds de release não tenham `VITE_ADMIN_BYPASS`.

2. **PIN adulto**
   - Validar em `config/env.ts`: se `adultPin === '0000'` e `!import.meta.env.DEV`, logar warning ou falhar.

3. **securityGate**
   - `REQUIRED_KEYS` inclui `init`, `auth`, `runtime`. Verificar se `native` é necessário em builds web (pode bloquear uso em browser).

---

### 3.2 Performance

1. **Lazy loading** — Já usado em `App.tsx` e `LegacyApp.tsx`. ✅
2. **manualChunks** — `vendor`, `supabase`, `motion` já configurados. ✅
3. **react-window** — Usado para listas longas. Verificar se `ChannelList` e listas de filmes/séries usam virtualização onde aplicável.

---

### 3.3 Navegação TV Box

- `MainActivity.dispatchKeyEvent` consome D-pad/Back. ✅
- `__dispatchTVKey__` no `index.html` envia eventos ao JS. ✅
- `LiveTV` e `Player` tratam setas e Back corretamente. ✅
- `useSpatialNav` desabilitado em LiveTV (`setEnabled(false)`). ✅

---

### 3.4 Manutenibilidade

1. **Padronizar imports** — Usar `@/` em todos os arquivos (ex: `@/layouts/AdminLayout`).
2. **Tipos** — `Media`, `UserProfile`, `Channel` bem definidos em `types`. Manter cobertura.
3. **Logger** — Centralizado em `utils/logger`. Evitar `console.log` direto em produção.

---

## 4. Checklist de Ação

| Ação | Prioridade | Status |
|------|------------|--------|
| Corrigir bypass de admin em AdminRoute | 🔴 Alta | ✅ Feito |
| Validar PIN adulto em produção | 🟡 Média | ✅ Feito |
| Adicionar logs em `catch` vazios críticos | 🟡 Média | ✅ Feito |
| Padronizar imports com `@/` em VOD e admin | 🟢 Baixa | ✅ Feito |
| Revisar `checkRoot` em deviceSecurity (implementar ou remover) | 🟡 Média | ✅ Feito |
| Documentar variáveis de ambiente em `.env.example` | 🟢 Baixa | ✅ Feito |

---

## 5. Arquivos Revisados

- `App.tsx`, `LegacyApp.tsx`
- `components/AdminRoute.tsx`, `ErrorBoundary.tsx`, `LiveTVVideo.tsx`
- `contexts/AuthContext.tsx`
- `config/env.ts`
- `services/supabaseService.ts`, `streamService.ts`
- `utils/deviceSecurity.ts`, `securityGate.ts`, `antiReverse.ts`
- `pages/LiveTV.tsx`, `pages/admin/VOD.tsx`
- `layouts/AdminLayout.tsx`
- `vite.config.ts`
- `package.json`, `tsconfig.json`
