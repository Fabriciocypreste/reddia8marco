# 🎯 EXECUTAR SQL NO SUPABASE - 3 MINUTOS

## 📍 PASSO 1: Acessar Supabase Dashboard

Abra no navegador:
```
https://supabase.com/dashboard/project/ugjnylhmjkyagnyxvenk
```

Se pedir login, use suas credenciais do Supabase.

---

## 📍 PASSO 2: Abrir SQL Editor

1. No menu lateral esquerdo, clique em **"SQL Editor"**
2. Clique no botão **"New query"** (canto superior direito)

---

## 📍 PASSO 3: Copiar e Colar SQL

**Abra o arquivo:**
```
supabase/migrations/create_access_codes_table.sql
```

**Selecione TUDO** (Ctrl+A) e **Copie** (Ctrl+C)

**Cole no SQL Editor** do Supabase (Ctrl+V)

Você deve ver ~119 linhas de SQL começando com:
```sql
-- Tabela de códigos de acesso para login/teste
CREATE TABLE IF NOT EXISTS access_codes (
...
```

---

## 📍 PASSO 4: Executar

Clique no botão **"Run"** (ou pressione **Ctrl+Enter**)

Aguarde 2-3 segundos. Você verá:
- ✅ **"Success. No rows returned"** → Perfeito!
- ❌ Se houver erro, veja o troubleshooting abaixo

---

## 📍 PASSO 5: Verificar

Execute esta query para confirmar:

```sql
SELECT * FROM access_codes LIMIT 1;
```

**Resultado esperado:**
```
0 rows
```

Se aparecer isso, está funcionando! ✅

---

## 🧪 PASSO 6: Testar Função

Execute:

```sql
SELECT generate_access_code(8);
```

**Resultado esperado:**
```
ABCD1234  (ou similar)
```

Se aparecer um código, tudo funcionou! 🎉

---

## ✅ PRONTO! Agora você pode:

1. **Reiniciar o servidor** (se estiver rodando):
   ```bash
   npm run dev
   ```

2. **Acessar o admin**:
   ```
   http://localhost:3000/admin
   ```

3. **Ir para "Códigos de Acesso"** no menu lateral (ícone 🔑)

4. **Gerar seu primeiro código**:
   - Clique em "Gerar Código"
   - Tipo: Trial
   - Duração: 7 dias
   - Máximo de Usos: 1
   - Clique em "Gerar Código"

5. **Testar login**:
   - Logout
   - Tela de login → Clique em "Código"
   - Cole o código gerado
   - Clique em "Entrar"
   - Acesso liberado por 7 dias! 🚀

---

## ❌ TROUBLESHOOTING

### Erro: "permission denied"
**Causa**: Você não está usando o service_role key
**Solução**: Certifique-se de estar logado como admin no Supabase Dashboard

### Erro: "relation already exists"
**Causa**: Tabela já foi criada antes
**Solução**: Ignore o erro! Pule para o PASSO 5 (Verificar)

### Erro: "syntax error"
**Causa**: SQL foi copiado incorretamente
**Solução**: Certifique-se de copiar TODO o arquivo (119 linhas)

### Erro: "function already exists"
**Causa**: Funções já foram criadas antes
**Solução**: Ignore o erro! Pule para o PASSO 6 (Testar)

---

## 📊 QUERIES ÚTEIS

### Ver todos os códigos
```sql
SELECT code, type, current_uses, max_uses, is_active, expires_at 
FROM access_codes 
ORDER BY created_at DESC;
```

### Gerar código manualmente
```sql
INSERT INTO access_codes (code, type, duration_days, max_uses, expires_at)
VALUES ('TESTE123', 'trial', 7, 1, NOW() + INTERVAL '7 days')
RETURNING *;
```

### Validar código
```sql
SELECT * FROM validate_and_use_access_code('TESTE123');
```

### Estatísticas
```sql
SELECT 
  type,
  COUNT(*) as total,
  SUM(current_uses) as usos_totais,
  COUNT(*) FILTER (WHERE is_active = TRUE) as ativos
FROM access_codes
GROUP BY type;
```

---

**Tempo total**: 3-5 minutos
**Dificuldade**: ⭐ Muito fácil
**Status**: ⏳ Aguardando sua execução
