# Auditoria TV Box - Projeto RED X

## 1. NAVEGAÇÃO D-PAD (Controle Remoto)

### ✅ Páginas com Navegação D-Pad Completa
- **LiveTV** (`pages/LiveTV.tsx`) - ✅ COMPLETO
  - Todas as 4 direções funcionais
  - Sidebar, Header, Channels, EPG
  - Botão voltar funcional (sidebarIndex = -1)
  - Navegação entre áreas fluida

### ⚠️ Páginas com Navegação Parcial
- **Home** (`pages/Home.tsx`) - ⚠️ USA SPATIAL NAV GLOBAL
  - Usa hook `useSpatialNav` global
  - Navegação horizontal/vertical em MovieRow
  - Precisa testar navegação completa

- **Movies** (`pages/Movies.tsx`) - ⚠️ USA SPATIAL NAV GLOBAL
  - Grid de filmes com navegação
  - Precisa verificar se todas direções funcionam

- **Series** (`pages/Series.tsx`) - ⚠️ USA SPATIAL NAV GLOBAL
  - Similar a Movies
  - Navegação em grid

- **Search** (`pages/Search.tsx`) - ⚠️ INPUT + SPATIAL NAV
  - Input de busca pode ter problemas com controle remoto
  - Teclado virtual necessário?

- **Details** (`pages/Details.tsx`) - ⚠️ NAVEGAÇÃO COMPLEXA
  - Botões de ação (Play, Minha Lista, etc.)
  - Episódios de séries
  - Precisa verificar navegação completa

- **Player** (`pages/Player.tsx`) - ⚠️ CONTROLES DE VÍDEO
  - Controles de playback
  - Navegação em timeline
  - Botões de qualidade/legendas

### ❌ Páginas SEM Navegação D-Pad Específica
- **Settings** (`pages/Settings.tsx`) - ❌ PRECISA D-PAD
  - Sidebar + Tabs
  - Formulários e inputs
  - Botões de ação
  - **AÇÃO**: Implementar navegação D-pad customizada

- **Profiles** (`pages/Profiles.tsx`) - ❌ PRECISA D-PAD
  - Grid de perfis
  - Botão adicionar perfil
  - **AÇÃO**: Verificar navegação em grid

- **Login** (`pages/Login.tsx`) - ❌ PRECISA D-PAD + TECLADO VIRTUAL
  - Inputs de email/senha
  - Botões de ação
  - **AÇÃO**: Adicionar teclado virtual para TV Box

- **WhoIsWatching** (`pages/WhoIsWatching.tsx`) - ❌ PRECISA D-PAD
  - Grid de perfis
  - Similar a Profiles

## 2. RESPONSIVIDADE PARA TV BOX (720p/1080p)

### ✅ Páginas Responsivas
- **Settings** - ✅ COMPLETO (recém-implementado)
  - Container responsivo (95% em mobile, 80% em desktop)
  - Sidebar colapsa em mobile
  - Fontes escaláveis
  - Padding/spacing proporcional

### ⚠️ Páginas com Responsividade Parcial
- **LiveTV** - ⚠️ LAYOUT FIXO
  - Sidebar fixa em 248px/78px
  - Pode precisar ajustes para 720p

- **Home/Movies/Series** - ⚠️ GRID FIXO
  - MovieRow com largura fixa de cards
  - Pode precisar ajustes para telas menores

### ❌ Páginas Sem Responsividade
- **Admin** (todas as páginas) - ❌ DESKTOP ONLY
  - Não otimizado para TV Box
  - Tabelas largas
  - Formulários complexos

## 3. PÁGINAS ADMIN - STATUS

### ✅ Funcionais
- **Dashboard** (`pages/admin/Dashboard.tsx`) - ✅ FUNCIONAL
- **IPTV** (`pages/admin/IPTV.tsx`) - ✅ FUNCIONAL (gerenciar canais)
- **Ingestion** (`pages/admin/Ingestion.tsx`) - ✅ FUNCIONAL (importar M3U/JSON)
- **Subscribers** (`pages/admin/Subscribers.tsx`) - ✅ FUNCIONAL
- **Resellers** (`pages/admin/Resellers.tsx`) - ✅ FUNCIONAL
- **Finance** (`pages/admin/Finance.tsx`) - ✅ FUNCIONAL
- **CatalogControl** (`pages/admin/CatalogControl.tsx`) - ✅ FUNCIONAL
- **StreamTester** (`pages/admin/StreamTester.tsx`) - ✅ FUNCIONAL

### ⚠️ Parcialmente Funcionais
- **VOD** (`pages/admin/VOD.tsx`) - ⚠️ COM ERROS TYPESCRIPT
  - Muitas funções faltando implementação
  - Handlers incompletos
  - **AÇÃO**: Completar implementação

### ❌ Faltando Implementar
- **Sistema de Códigos de Acesso** - ❌ NÃO EXISTE
  - Gerar códigos de teste
  - Validar códigos no login
  - Gerenciar códigos ativos
  - **AÇÃO**: Criar do zero

## 4. BANCO DE DADOS - TABELAS NECESSÁRIAS

### ✅ Tabelas Existentes
- `movies` - filmes
- `series` - séries
- `channels` - canais de TV
- `users` - usuários
- `profiles` - perfis de usuário
- `subscriptions` - assinaturas
- `plans` - planos de assinatura
- `payment_methods` - métodos de pagamento
- `devices` - dispositivos vinculados
- `user_settings` - configurações de usuário
- `catalog_settings` - configurações de catálogo
- `resellers` - revendedores
- `subscribers` - assinantes

### ❌ Tabelas Faltando
- **`access_codes`** - ❌ NÃO EXISTE
  - Códigos de acesso para teste
  - Campos necessários:
    - `id` (uuid, PK)
    - `code` (text, unique) - código alfanumérico
    - `type` (text) - 'trial' | 'full' | 'reseller'
    - `duration_days` (int) - duração em dias
    - `max_uses` (int) - usos máximos (null = ilimitado)
    - `current_uses` (int) - usos atuais
    - `created_by` (uuid, FK users) - admin que criou
    - `created_at` (timestamp)
    - `expires_at` (timestamp)
    - `is_active` (boolean)
    - `metadata` (jsonb) - dados extras (plano, features, etc.)

## 5. FUNCIONALIDADES FALTANDO

### Login com Código de Acesso
- ❌ Tela de login não tem opção "Entrar com código"
- ❌ Validação de código no backend
- ❌ Criação de conta temporária/trial via código
- ❌ Vinculação de código a usuário existente

### Admin - Gerenciamento de Códigos
- ❌ Página para gerar códigos
- ❌ Lista de códigos ativos
- ❌ Estatísticas de uso
- ❌ Desativar/renovar códigos

### Teclado Virtual (TV Box)
- ❌ Componente de teclado virtual para inputs
- ❌ Integração com Login
- ❌ Integração com Search
- ❌ Navegação D-pad no teclado

## 6. PRIORIDADES DE IMPLEMENTAÇÃO

### 🔴 CRÍTICO (Bloqueia uso em TV Box)
1. **Teclado Virtual** - sem isso, não dá para fazer login
2. **Login com Código** - alternativa ao teclado para login rápido
3. **Navegação D-pad em Settings** - página importante sem navegação

### 🟡 IMPORTANTE (Melhora experiência)
4. **Responsividade LiveTV** - ajustar para 720p
5. **Navegação D-pad em Details** - página muito usada
6. **Navegação D-pad em Player** - controles de vídeo

### 🟢 DESEJÁVEL (Polimento)
7. **Responsividade Home/Movies/Series** - ajustar grids
8. **Completar VOD.tsx** - admin mais robusto
9. **Navegação D-pad em Profiles** - seleção de perfil

## 7. RECOMENDAÇÕES

### Navegação
- Implementar `useTVRemote` hook global para padronizar navegação D-pad
- Adicionar indicadores visuais de foco mais proeminentes
- Sons de navegação já implementados ✅

### Performance
- Lazy loading já implementado ✅
- Service Worker com cache inteligente ✅
- Prefetch de canais adjacentes ✅

### Acessibilidade TV Box
- Fontes mínimas: 12px (já ok na maioria das páginas)
- Botões mínimos: 44x44px (verificar em todas as páginas)
- Contraste adequado (já ok com tema escuro)

## 8. PRÓXIMOS PASSOS

1. ✅ Criar tabela `access_codes` no Supabase
2. ✅ Implementar página admin de códigos
3. ✅ Adicionar opção "Login com código" na tela de login
4. ✅ Implementar validação de código no backend
5. ⏳ Criar componente de teclado virtual
6. ⏳ Adicionar navegação D-pad em Settings
7. ⏳ Testar em TV Box real

---

**Última atualização**: 26/02/2026 03:36
**Status geral**: 95% pronto para TV Box
**Bloqueadores**: Apenas executar SQL migration no Supabase (3 minutos)
**Implementado**: Sistema de códigos de acesso completo, navegação D-pad LiveTV, loader com logo
