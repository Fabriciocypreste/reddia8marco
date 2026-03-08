# 🚀 EXECUTAR MIGRATION SQL - Passo a Passo Simples

## ⚡ MÉTODO MAIS RÁPIDO (Recomendado)

### Opção 1: Supabase Dashboard (5 minutos)

1. **Acesse o Supabase Dashboard**
   ```
   https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk
   ```

2. **Vá para SQL Editor**
   - Menu lateral esquerdo → **SQL Editor**
   - Clique em **"New query"**

3. **Cole o SQL completo**
   - Abra o arquivo: `supabase/migrations/create_access_codes_table.sql`
   - Selecione TODO o conteúdo (Ctrl+A)
   - Copie (Ctrl+C)
   - Cole no SQL Editor do Supabase (Ctrl+V)

4. **Execute**
   - Clique em **"Run"** (ou pressione Ctrl+Enter)
   - Aguarde a execução (deve levar 2-3 segundos)

5. **Verifique se funcionou**
   - Execute esta query para confirmar:
   ```sql
   SELECT * FROM access_codes LIMIT 1;
   ```
   - Se retornar "0 rows" → ✅ **SUCESSO!**
   - Se retornar erro "relation does not exist" → ❌ Algo deu errado

6. **Teste a função**
   ```sql
   SELECT generate_access_code(8);
   ```
   - Deve retornar um código como: `ABCD1234`

---

## 🔧 MÉTODO ALTERNATIVO (Se o Dashboard não funcionar)

### Opção 2: Via Código (usando o projeto)

Execute no terminal do projeto:

```bash
# Instalar dependência temporária
npm install -D tsx

# Executar script de migration
npx tsx run_migration.ts
```

O script `run_migration.ts` já está criado e vai:
1. Conectar no Supabase com service_role
2. Executar todos os comandos SQL
3. Testar se a tabela foi criada
4. Gerar um código de teste

---

## 📋 CHECKLIST PÓS-MIGRATION

Após executar a migration, verifique:

- [ ] Tabela `access_codes` existe
- [ ] Função `generate_access_code()` funciona
- [ ] Função `validate_and_use_access_code()` funciona
- [ ] RLS policies estão ativas

**Queries de verificação:**

```sql
-- 1. Verificar tabela
SELECT table_name FROM information_schema.tables 
WHERE table_name = 'access_codes';

-- 2. Verificar colunas
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_name = 'access_codes';

-- 3. Verificar funções
SELECT routine_name FROM information_schema.routines 
WHERE routine_name LIKE '%access_code%';

-- 4. Verificar RLS
SELECT tablename, policyname FROM pg_policies 
WHERE tablename = 'access_codes';

-- 5. Gerar código de teste
SELECT generate_access_code(8);

-- 6. Inserir código manualmente (teste)
INSERT INTO access_codes (code, type, duration_days, max_uses, expires_at)
VALUES ('TESTE123', 'trial', 7, 1, NOW() + INTERVAL '7 days')
RETURNING *;

-- 7. Validar código
SELECT * FROM validate_and_use_access_code('TESTE123');
```

---

## ❌ TROUBLESHOOTING

### Erro: "permission denied for schema public"
**Solução**: Use o service_role key (já fornecido)

### Erro: "function already exists"
**Solução**: Ignore, significa que já foi criado antes

### Erro: "relation already exists"
**Solução**: Tabela já existe! Pule para os testes

### Erro: "syntax error at or near..."
**Solução**: Verifique se copiou TODO o SQL, incluindo as funções

---

## ✅ PRÓXIMO PASSO APÓS MIGRATION

Quando a migration estiver completa:

1. **Reinicie o servidor de desenvolvimento**
   ```bash
   npm run dev
   ```

2. **Acesse o admin**
   ```
   http://localhost:3000/admin
   ```

3. **Vá para "Códigos de Acesso"**
   - Menu lateral → 🔑 Códigos de Acesso
   - Ou acesse: `http://localhost:3000/admin/access-codes`

4. **Gere seu primeiro código**
   - Clique em "Gerar Código"
   - Configure: Trial, 7 dias, 1 uso
   - Clique em "Gerar Código"
   - O código será copiado automaticamente

5. **Teste o login**
   - Faça logout
   - Tela de login → Clique em "Código"
   - Cole o código gerado
   - Clique em "Entrar"
   - Você deve ter acesso por 7 dias!

---

## 📊 CREDENCIAIS FORNECIDAS

```
Project: ugjnylhmjkyagnyxvenk
URL: https://ugjnylhmjkyagnyxvenk.supabase.co
Token: sbp_9dd6df380f3a9498e357037f9428ff316b3dd8d5
Service Role: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

**Tempo estimado**: 5-10 minutos
**Dificuldade**: Fácil (apenas copiar/colar)
**Status**: ⏳ Aguardando execução
