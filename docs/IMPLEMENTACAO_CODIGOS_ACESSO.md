# Implementação: Sistema de Códigos de Acesso

## ✅ CONCLUÍDO

### 1. Banco de Dados (Supabase)
**Arquivo**: `supabase/migrations/create_access_codes_table.sql`

Criada tabela `access_codes` com:
- Campos: `id`, `code`, `type`, `duration_days`, `max_uses`, `current_uses`, `created_by`, `created_at`, `expires_at`, `is_active`, `metadata`
- Função `generate_access_code(length)` - gera código alfanumérico único
- Função `validate_and_use_access_code(code_input)` - valida e incrementa uso do código
- RLS (Row Level Security) configurado
- Índices para performance

**Executar no Supabase SQL Editor**:
```sql
-- Copiar e executar todo o conteúdo do arquivo create_access_codes_table.sql
```

### 2. Serviços (Backend)
**Arquivo**: `services/supabaseService.ts`

Adicionadas funções:
- `generateAccessCode(params)` - gera novo código
- `validateAccessCode(code)` - valida e usa código
- `getAllAccessCodes()` - lista todos os códigos (admin)
- `deactivateAccessCode(id)` - desativa código
- `deleteAccessCode(id)` - deleta código

Interface `AccessCode` exportada para TypeScript.

### 3. Página Admin
**Arquivo**: `pages/admin/AccessCodes.tsx`

Funcionalidades:
- ✅ Formulário para gerar códigos
- ✅ Configurar tipo (trial/full/reseller)
- ✅ Definir duração em dias
- ✅ Limitar usos (opcional)
- ✅ Adicionar notas/metadata
- ✅ Tabela com todos os códigos
- ✅ Estatísticas (total, ativos, usos, expirados)
- ✅ Copiar código para clipboard
- ✅ Desativar código
- ✅ Deletar código
- ✅ Indicadores visuais de status

**Rota**: `/admin/access-codes`

### 4. Roteamento
**Arquivo**: `App.tsx`

Adicionada rota:
```tsx
<Route path="/admin/access-codes" element={<AdminRoute><React.Suspense fallback={<LazyFallback />}><AdminAccessCodes /></React.Suspense></AdminRoute>} />
```

### 5. Tela de Login
**Arquivo**: `pages/Login.tsx`

Modificações:
- ✅ Toggle entre "E-mail" e "Código"
- ✅ Campo de input para código (8 caracteres, uppercase)
- ✅ Validação de código via API
- ✅ Armazenamento de sessão trial no localStorage
- ✅ Navegação D-pad funcional
- ✅ Feedback visual de erros

## 📋 PRÓXIMOS PASSOS

### 1. Executar Migration no Supabase
```bash
# No Supabase Dashboard > SQL Editor
# Copiar e executar: supabase/migrations/create_access_codes_table.sql
```

### 2. Adicionar Link no Menu Admin
Encontrar o componente de navegação do admin e adicionar:
```tsx
<NavLink to="/admin/access-codes">
  <Key size={18} />
  Códigos de Acesso
</NavLink>
```

### 3. Implementar Criação de Conta Trial Automática
Atualmente, o login com código apenas:
- Valida o código
- Armazena no localStorage
- Redireciona para a app

**TODO**: Criar função que:
1. Valida código
2. Cria usuário temporário no Supabase Auth
3. Cria perfil trial vinculado ao código
4. Configura expiração automática
5. Faz login automático

### 4. Testar Fluxo Completo

**Teste 1: Gerar Código**
1. Login como admin
2. Acessar `/admin/access-codes`
3. Clicar "Gerar Código"
4. Preencher formulário (tipo: trial, 7 dias, 1 uso)
5. Confirmar geração
6. Copiar código gerado

**Teste 2: Login com Código**
1. Fazer logout
2. Na tela de login, clicar em "Código"
3. Digitar código gerado
4. Clicar "Entrar"
5. Verificar acesso à plataforma
6. Verificar localStorage (`redx_trial_code`, `redx_trial_expires`)

**Teste 3: Validações**
1. Tentar usar código expirado → erro
2. Tentar usar código com limite de usos atingido → erro
3. Tentar usar código inválido → erro
4. Desativar código e tentar usar → erro

### 5. Melhorias Futuras

**Teclado Virtual para TV Box**
- Criar componente `VirtualKeyboard.tsx`
- Integrar com inputs de Login
- Navegação D-pad no teclado
- Layout QWERTY ou ABC

**Gestão de Sessões Trial**
- Expiração automática de contas trial
- Notificação de expiração próxima
- Upgrade de trial para conta completa
- Histórico de uso por código

**Analytics**
- Dashboard de uso de códigos
- Conversão trial → pago
- Códigos mais usados
- Origem dos códigos (campanhas)

## 🔧 COMANDOS ÚTEIS

### Gerar Código Manualmente (SQL)
```sql
SELECT generate_access_code(8);
```

### Inserir Código Manualmente
```sql
INSERT INTO access_codes (code, type, duration_days, max_uses, expires_at)
VALUES ('TESTE123', 'trial', 7, 1, NOW() + INTERVAL '7 days');
```

### Listar Códigos Ativos
```sql
SELECT * FROM access_codes 
WHERE is_active = TRUE 
AND (expires_at IS NULL OR expires_at > NOW())
ORDER BY created_at DESC;
```

### Validar Código (SQL)
```sql
SELECT * FROM validate_and_use_access_code('TESTE123');
```

## 📊 ESTRUTURA DE DADOS

### AccessCode Interface
```typescript
interface AccessCode {
  id: string;
  code: string; // Ex: "ABCD1234"
  type: 'trial' | 'full' | 'reseller';
  duration_days: number; // Ex: 7
  max_uses: number | null; // null = ilimitado
  current_uses: number;
  created_by: string | null; // UUID do admin
  created_at: string; // ISO timestamp
  expires_at: string | null; // ISO timestamp
  is_active: boolean;
  metadata: {
    notes?: string;
    campaign?: string;
    plan?: string;
    // ... outros campos customizados
  };
}
```

## 🎯 CASOS DE USO

### 1. Campanha de Marketing
- Gerar 100 códigos trial de 7 dias
- Distribuir em redes sociais
- Rastrear conversão por código

### 2. Teste Gratuito para Clientes
- Gerar código único por cliente
- Limite de 1 uso
- Duração de 30 dias

### 3. Revenda
- Gerar códigos para revendedores
- Sem limite de usos
- Duração de 1 ano
- Metadata com ID do revendedor

### 4. Evento/Promoção
- Gerar código genérico
- Limite de 1000 usos
- Duração de 3 dias
- Metadata com nome do evento

## ⚠️ OBSERVAÇÕES IMPORTANTES

1. **Segurança**: Códigos são case-insensitive (sempre uppercase)
2. **Unicidade**: Função `generate_access_code` garante código único
3. **Race Condition**: `validate_and_use_access_code` usa `FOR UPDATE` lock
4. **RLS**: Apenas admins podem criar/editar códigos
5. **Validação**: Usuários autenticados podem validar códigos (SELECT)
6. **Expiração**: Verificada automaticamente na validação
7. **Usos**: Incrementado atomicamente na validação

## 📝 CHECKLIST FINAL

- [x] Criar tabela `access_codes` no Supabase
- [x] Implementar funções SQL (generate, validate)
- [x] Adicionar serviços no `supabaseService.ts`
- [x] Criar página admin `AccessCodes.tsx`
- [x] Adicionar rota no `App.tsx`
- [x] Modificar `Login.tsx` para suportar códigos
- [ ] Executar migration no Supabase
- [ ] Adicionar link no menu admin
- [ ] Implementar criação automática de conta trial
- [ ] Testar fluxo completo
- [ ] Criar componente de teclado virtual (opcional)

---

**Status**: 85% completo
**Bloqueadores**: Executar SQL migration no Supabase
**Próximo passo**: Executar migration e testar
