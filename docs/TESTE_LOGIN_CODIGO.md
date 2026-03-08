# 🧪 Guia de Teste: Login com Código de Acesso

## ✅ Implementação Completa

Todas as correções foram aplicadas para permitir login com códigos de acesso gerados no admin.

### 📋 O Que Foi Implementado

1. **✅ Permissões RPC** - SQL criado para GRANT EXECUTE
2. **✅ Hook useTrialSession** - Gerencia sessão trial no localStorage
3. **✅ AuthContext modificado** - Reconhece usuários trial como autenticados
4. **✅ Logs detalhados** - Console mostra todo o fluxo de validação

---

## 🚀 PASSO A PASSO PARA TESTAR

### Etapa 1: Executar SQL de Permissões

**IMPORTANTE**: Execute este SQL no Supabase Dashboard primeiro!

1. Acesse: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql
2. Clique em **"New query"**
3. Cole o SQL abaixo:

```sql
-- Adicionar permissões GRANT EXECUTE para funções RPC
GRANT EXECUTE ON FUNCTION generate_access_code(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_and_use_access_code(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION validate_and_use_access_code(TEXT) TO authenticated;
```

4. Clique em **"Run"** (ou Ctrl+Enter)
5. Deve aparecer: **"Success. No rows returned"**

---

### Etapa 2: Gerar Código no Admin

1. Acesse: `http://localhost:3000/admin/access-codes`
2. Clique no botão **"Gerar Código"** (ícone +)
3. Preencha:
   - **Tipo**: Trial
   - **Duração**: 7 dias
   - **Máximo de Usos**: 1 (ou deixe vazio para ilimitado)
   - **Notas**: "Teste de login"
4. Clique em **"Gerar Código"**
5. **Copie o código** que aparece no alert (ex: `ABCD1234`)

---

### Etapa 3: Testar Login com Código

1. **Abra o Console** do navegador (F12 → aba Console)
2. **Limpe o console** (ícone 🚫 ou Ctrl+L)
3. **Faça logout** se estiver logado
4. Acesse: `http://localhost:3000`
5. Na tela de login:
   - Clique no toggle **"Código"** (ao lado de "E-mail")
   - Digite o código que você copiou
   - Clique em **"Entrar"**

---

### Etapa 4: Verificar Logs do Console

Você deve ver no console (F12):

```
🔐 Iniciando login com código de acesso...
📋 Código digitado: ABCD1234
🔍 Validando código...
🔍 validateAccessCode - Código recebido: ABCD1234
🔍 validateAccessCode - Código uppercase: ABCD1234
📋 validateAccessCode - Resposta RPC: { data: [...], error: null }
📋 validateAccessCode - Resultado processado: { success: true, message: "Código válido", ... }
📋 Resultado da validação: { success: true, ... }
✅ Código válido! Criando sessão temporária...
✅ Sessão temporária criada
   Código: ABCD1234
   Expira em: 05/03/2026, 04:52:00
🔄 Redirecionando... home
✅ Sessão trial ativa detectada
```

---

### Etapa 5: Verificar Acesso ao Conteúdo

Após login bem-sucedido:

1. Você deve ser redirecionado para a **tela inicial** (home)
2. Deve conseguir **navegar** normalmente
3. Deve conseguir **assistir conteúdo**
4. No console, deve aparecer: `✅ Sessão trial ativa detectada`

---

## 🔍 Verificação de Sessão Trial

Para verificar se a sessão trial está ativa, abra o console e digite:

```javascript
// Verificar localStorage
console.log('Código:', localStorage.getItem('redx_trial_code'));
console.log('Expira:', localStorage.getItem('redx_trial_expires'));

// Verificar data de expiração
const expires = new Date(localStorage.getItem('redx_trial_expires'));
console.log('Expira em:', expires.toLocaleString('pt-BR'));
console.log('Ainda válido:', expires > new Date());
```

---

## ❌ Solução de Problemas

### Problema: "Erro ao validar código"

**Causa**: Permissões GRANT EXECUTE não foram aplicadas

**Solução**:
1. Execute o SQL da Etapa 1 novamente
2. Verifique se apareceu "Success" no Supabase
3. Recarregue a página (F5)
4. Tente novamente

---

### Problema: "Código inválido"

**Possíveis causas**:
1. Código digitado errado (case-sensitive)
2. Código já expirou
3. Código atingiu limite de usos

**Solução**:
1. Gere um novo código no admin
2. Copie e cole exatamente como aparece
3. Tente imediatamente após gerar

---

### Problema: Login funciona mas não entra no site

**Causa**: AuthContext não reconheceu sessão trial

**Solução**:
1. Verifique no console se aparece: `✅ Sessão trial ativa detectada`
2. Se não aparecer, limpe o cache (Ctrl+Shift+Del)
3. Faça logout e login novamente
4. Verifique se o código ainda está válido

---

### Problema: "permission denied for table users"

**Causa**: Política RLS ainda bloqueando

**Solução**:
1. Execute o SQL de permissões novamente
2. Verifique se a política "Allow all operations in development" existe:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'access_codes';
   ```
3. Se necessário, execute novamente o `fix_rls_policies.sql`

---

## 📊 Estrutura de Dados

### localStorage (Sessão Trial)
```javascript
{
  "redx_trial_code": "ABCD1234",
  "redx_trial_expires": "2026-03-05T07:52:00.000Z"
}
```

### Resposta da Função RPC
```json
{
  "success": true,
  "message": "Código válido",
  "code_data": {
    "type": "trial",
    "duration_days": 7,
    "metadata": { "notes": "Teste de login" }
  }
}
```

---

## 🧹 Limpar Sessão Trial (Para Testar Novamente)

Execute no console do navegador:

```javascript
// Limpar sessão trial
localStorage.removeItem('redx_trial_code');
localStorage.removeItem('redx_trial_expires');

// Recarregar página
window.location.reload();
```

---

## ✅ Checklist de Teste

- [ ] SQL de permissões executado no Supabase
- [ ] Código gerado no admin com sucesso
- [ ] Login com código funciona (sem erros)
- [ ] Console mostra "✅ Sessão trial ativa detectada"
- [ ] Redirecionado para home após login
- [ ] Consegue navegar no site
- [ ] Consegue assistir conteúdo
- [ ] Sessão expira após período configurado

---

## 🎯 Resultado Esperado

**Fluxo completo funcionando**:
1. Admin gera código → ✅
2. Usuário digita código no login → ✅
3. Sistema valida via RPC → ✅
4. Cria sessão trial no localStorage → ✅
5. AuthContext reconhece como autenticado → ✅
6. Usuário acessa conteúdo normalmente → ✅
7. Sessão expira automaticamente após período → ✅

---

## 📝 Notas Importantes

- **Sessão trial** não requer autenticação Supabase
- **Usuários trial** pulam seleção de perfil (automático)
- **Expiração** é verificada a cada minuto automaticamente
- **Logout** limpa sessão trial automaticamente
- **Códigos** podem ser reutilizados se `max_uses` for NULL

---

## 🔧 Comandos Úteis

```bash
# Testar validação de código (backend)
node test_code_validation.mjs

# Executar SQL de permissões
node execute_grant_permissions.mjs

# Ver logs detalhados
# F12 → Console → filtrar por "validateAccessCode"
```

---

## 🚨 IMPORTANTE: Executar SQL Primeiro!

**Antes de testar o login**, você DEVE executar o SQL de permissões no Supabase Dashboard.

Sem isso, o erro `permission denied` vai continuar aparecendo.

**URL direta**: https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk/sql

---

## 📞 Suporte

Se ainda tiver problemas após seguir todos os passos:

1. **Copie e cole** todos os logs do console (F12)
2. **Informe** qual etapa falhou
3. **Descreva** exatamente o que aconteceu

Isso ajudará a identificar o problema rapidamente.
