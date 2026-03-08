# 🚀 GUIA DE EXECUÇÃO FINAL - Sistema de Códigos de Acesso

## ✅ JÁ IMPLEMENTADO (100%)

### Código
- ✅ Tabela SQL criada (`supabase/migrations/create_access_codes_table.sql`)
- ✅ Funções backend (`services/supabaseService.ts`)
- ✅ Página admin (`pages/admin/AccessCodes.tsx`)
- ✅ Rota configurada (`App.tsx`)
- ✅ Login modificado (`pages/Login.tsx`)
- ✅ Menu admin atualizado (`layouts/AdminLayout.tsx`)
- ✅ Navegação D-pad LiveTV corrigida
- ✅ Loader com logo implementado

## 📋 VOCÊ PRECISA FAZER (3 passos)

### PASSO 1: Executar SQL Migration no Supabase ⚠️ OBRIGATÓRIO

1. **Abra o Supabase Dashboard**
   - Acesse: https://supabase.com/dashboard
   - Selecione seu projeto RED X

2. **Vá para SQL Editor**
   - Menu lateral → SQL Editor
   - Clique em "New query"

3. **Copie e execute o SQL**
   - Abra o arquivo: `supabase/migrations/create_access_codes_table.sql`
   - Copie TODO o conteúdo (são ~120 linhas)
   - Cole no SQL Editor
   - Clique em "Run" (ou pressione Ctrl+Enter)

4. **Verifique se funcionou**
   ```sql
   -- Execute esta query para confirmar:
   SELECT * FROM access_codes LIMIT 1;
   ```
   - Se retornar "0 rows" → ✅ Sucesso!
   - Se retornar erro → ❌ Algo deu errado, revise o SQL

### PASSO 2: Testar Geração de Código

1. **Faça login como admin**
   - Acesse: `http://localhost:3000/admin`
   - Use suas credenciais de admin

2. **Acesse Códigos de Acesso**
   - Menu lateral → "Códigos de Acesso" (ícone de chave 🔑)
   - Ou acesse direto: `http://localhost:3000/admin/access-codes`

3. **Gere um código de teste**
   - Clique em "Gerar Código"
   - Configure:
     - **Tipo**: Trial
     - **Duração**: 7 dias
     - **Máximo de Usos**: 1
     - **Notas**: "Teste inicial"
   - Clique em "Gerar Código"
   - O código será gerado e copiado automaticamente (ex: `ABCD1234`)

4. **Verifique na tabela**
   - O código deve aparecer na lista
   - Status: ✅ Ativo
   - Usos: 0 / 1

### PASSO 3: Testar Login com Código

1. **Faça logout**
   - Saia da conta admin

2. **Vá para tela de login**
   - Acesse: `http://localhost:3000`

3. **Alterne para "Código"**
   - Clique no botão "Código" (ao lado de "E-mail")

4. **Digite o código**
   - Cole o código gerado (ex: `ABCD1234`)
   - Clique em "Entrar"

5. **Verifique o acesso**
   - Você deve ser redirecionado para a home
   - Acesso temporário de 7 dias ativo

6. **Confirme no localStorage**
   - Abra DevTools (F12) → Console
   - Execute:
     ```javascript
     console.log(localStorage.getItem('redx_trial_code'));
     console.log(localStorage.getItem('redx_trial_expires'));
     ```
   - Deve mostrar o código e data de expiração

## 🎯 VALIDAÇÕES ADICIONAIS

### Teste 1: Código Inválido
```
1. Tente fazer login com código "INVALIDO"
2. Deve mostrar erro: "Código inválido ou expirado"
```

### Teste 2: Limite de Usos
```
1. Use o mesmo código 2 vezes
2. Na segunda tentativa deve mostrar: "Código já atingiu o limite de usos"
```

### Teste 3: Código Desativado
```
1. No admin, desative um código (botão ⚡)
2. Tente usar o código
3. Deve mostrar erro: "Código inválido ou expirado"
```

### Teste 4: Múltiplos Códigos
```
1. Gere 3 códigos diferentes:
   - Trial (7 dias, 1 uso)
   - Full (30 dias, ilimitado)
   - Reseller (365 dias, 100 usos)
2. Verifique estatísticas no topo da página
3. Teste cada tipo de código
```

## 📊 MONITORAMENTO

### No Admin Dashboard
- Total de códigos gerados
- Códigos ativos vs expirados
- Total de usos
- Conversão trial → pago (futuro)

### No Supabase
```sql
-- Ver todos os códigos ativos
SELECT code, type, current_uses, max_uses, expires_at 
FROM access_codes 
WHERE is_active = TRUE 
ORDER BY created_at DESC;

-- Ver usos por tipo
SELECT type, COUNT(*) as total, SUM(current_uses) as usos
FROM access_codes
GROUP BY type;

-- Ver códigos mais usados
SELECT code, type, current_uses, max_uses
FROM access_codes
WHERE current_uses > 0
ORDER BY current_uses DESC
LIMIT 10;
```

## 🐛 TROUBLESHOOTING

### Erro: "Tabela access_codes não existe"
**Solução**: Execute o PASSO 1 (SQL Migration)

### Erro: "Função generate_access_code não existe"
**Solução**: Execute o SQL completo novamente, incluindo as funções

### Erro: "Permission denied for table access_codes"
**Solução**: Verifique RLS policies no Supabase:
```sql
-- Ver policies
SELECT * FROM pg_policies WHERE tablename = 'access_codes';
```

### Código não aparece na lista
**Solução**: Verifique se você está logado como admin:
```sql
-- Verificar role do usuário
SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid();
```

### Login com código não funciona
**Solução**: 
1. Verifique console do navegador (F12)
2. Veja se há erros de rede
3. Confirme que o código está ativo no admin

## 🎉 PRÓXIMOS PASSOS (Opcional)

### 1. Teclado Virtual para TV Box
- Criar componente `VirtualKeyboard.tsx`
- Integrar com Login
- Navegação D-pad no teclado

### 2. Criação Automática de Conta Trial
- Ao validar código, criar usuário temporário
- Configurar expiração automática
- Login automático

### 3. Analytics Avançado
- Dashboard de conversão
- Códigos por campanha
- ROI por código

### 4. Notificações
- Email ao gerar código
- SMS com código
- Notificação de expiração

## 📝 CHECKLIST FINAL

- [ ] SQL migration executada no Supabase
- [ ] Código gerado com sucesso no admin
- [ ] Login com código funcionando
- [ ] Validações de erro funcionando
- [ ] Estatísticas aparecendo corretamente
- [ ] Menu admin mostrando "Códigos de Acesso"

## 🆘 SUPORTE

Se encontrar problemas:
1. Verifique logs do navegador (F12 → Console)
2. Verifique logs do Supabase (Dashboard → Logs)
3. Revise o arquivo `IMPLEMENTACAO_CODIGOS_ACESSO.md`
4. Consulte a auditoria em `AUDITORIA_TVBOX.md`

---

**Status**: Pronto para executar
**Tempo estimado**: 10-15 minutos
**Dificuldade**: Fácil (apenas copiar/colar SQL)
