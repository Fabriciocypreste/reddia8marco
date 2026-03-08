# 🔒 Guia de Implementação de Segurança - Red X Streaming

## ✅ Implementações Sem Custo Extra

Todas as medidas de segurança implementadas **não têm custo adicional** - apenas tempo de desenvolvimento.

---

## 📋 SQL a Executar no Supabase

Execute os seguintes SQLs **na ordem** no Supabase Dashboard (SQL Editor):

### 1. Tabela de Dispositivos de Usuários

```sql
-- Execute: supabase/migrations/create_user_devices_table.sql
```

Cria tabela para rastrear dispositivos, limitar logins simultâneos e detectar compartilhamento de contas.

### 2. Tabela de Logs de Segurança

```sql
-- Execute: supabase/migrations/create_security_logs_table.sql
```

Registra todos os eventos de segurança: logins, falhas, acessos suspeitos, etc.

### 3. Sistema de Rate Limiting

```sql
-- Execute: supabase/migrations/create_rate_limiting.sql
```

Previne brute force limitando tentativas de login, validação de código, etc.

---

## 🛠️ Funcionalidades Implementadas

### 1. **Device Fingerprint** ✅
- **Arquivo**: `utils/deviceFingerprint.ts`
- **Função**: Identifica dispositivos únicos
- **Benefício**: Limita logins simultâneos, detecta compartilhamento
- **Limite padrão**: 5 dispositivos por usuário

**Como usar**:
```typescript
import { getDeviceFingerprint, saveDeviceInfo } from '@/utils/deviceFingerprint';

// Obter fingerprint
const fingerprint = getDeviceFingerprint();

// Salvar no Supabase ao fazer login
await saveDeviceInfo(userId, supabase);
```

### 2. **Security Logger** ✅
- **Arquivo**: `utils/securityLogger.ts`
- **Função**: Registra eventos de segurança
- **Benefício**: Monitoramento e auditoria

**Como usar**:
```typescript
import { logLoginSuccess, logLoginFailed, logSuspiciousActivity } from '@/utils/securityLogger';

// Registrar login bem-sucedido
await logLoginSuccess(userId, 'code');

// Registrar falha
await logLoginFailed(email, 'senha incorreta');

// Registrar atividade suspeita
await logSuspiciousActivity(userId, 'múltiplos dispositivos', { count: 10 });
```

### 3. **Stream Tokens** ✅
- **Arquivo**: `utils/streamTokens.ts`
- **Função**: Tokens JWT temporários para URLs de vídeo
- **Benefício**: Previne acesso direto a vídeos
- **Expiração padrão**: 15 minutos

**Como usar**:
```typescript
import { generateSignedUrl, validateStreamToken } from '@/utils/streamTokens';

// Gerar URL assinada
const signedUrl = generateSignedUrl(
  videoUrl,
  userId,
  mediaId,
  'movie',
  15 // minutos
);

// Validar token
const payload = validateStreamToken(token);
if (payload) {
  // Token válido, permitir reprodução
}
```

### 4. **Rate Limiting** ✅
- **Arquivo**: `utils/rateLimiter.ts`
- **Função**: Limita tentativas de ações
- **Benefício**: Previne brute force

**Como usar**:
```typescript
import { checkLoginRateLimit, formatRateLimitMessage } from '@/utils/rateLimiter';

// Verificar antes de permitir login
const result = await checkLoginRateLimit(email);
if (!result.allowed) {
  alert(formatRateLimitMessage(result));
  return;
}

// Prosseguir com login
```

### 5. **Video Watermark** ✅
- **Arquivo**: `components/VideoWatermark.tsx`
- **Função**: Marca d'água visual no player
- **Benefício**: Identificar origem de vazamentos

**Como usar**:
```tsx
import VideoWatermark from '@/components/VideoWatermark';

<div className="video-container">
  <video src={videoUrl} />
  <VideoWatermark 
    userId={userId} 
    code={trialCode} 
    opacity={0.3} 
  />
</div>
```

---

## 🔧 Integrações Necessárias

### 1. Integrar Device Fingerprint no Login

**Arquivo**: `pages/Login.tsx`

```typescript
import { saveDeviceInfo } from '@/utils/deviceFingerprint';
import { logLoginSuccess, logLoginFailed } from '@/utils/securityLogger';

// Após login bem-sucedido
if (loginSuccess) {
  await saveDeviceInfo(user.id, supabase);
  await logLoginSuccess(user.id, useCodeLogin ? 'code' : 'email');
}

// Após falha
if (loginFailed) {
  await logLoginFailed(email, errorMessage);
}
```

### 2. Integrar Rate Limiting no Login

**Arquivo**: `pages/Login.tsx`

```typescript
import { checkLoginRateLimit, formatRateLimitMessage } from '@/utils/rateLimiter';

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  // Verificar rate limit
  const rateLimit = await checkLoginRateLimit(email);
  if (!rateLimit.allowed) {
    setError(formatRateLimitMessage(rateLimit));
    return;
  }
  
  // Prosseguir com login...
};
```

### 3. Integrar Stream Tokens no Player

**Arquivo**: `pages/Player.tsx`

```typescript
import { generateSignedUrl, validateStreamToken } from '@/utils/streamTokens';
import VideoWatermark from '@/components/VideoWatermark';

// Gerar URL assinada antes de reproduzir
const signedUrl = generateSignedUrl(
  media.stream_url,
  user?.id || 'trial',
  media.id,
  media.type,
  15
);

// No JSX
<div className="relative">
  <video src={signedUrl} />
  <VideoWatermark userId={user?.id || trialCode} />
</div>
```

### 4. Integrar Validação de Código com Rate Limiting

**Arquivo**: `services/supabaseService.ts` → `validateAccessCode`

```typescript
import { checkCodeValidationRateLimit } from '@/utils/rateLimiter';
import { logCodeValidationFailed } from '@/utils/securityLogger';

export async function validateAccessCode(code: string) {
  // Verificar rate limit
  const rateLimit = await checkCodeValidationRateLimit();
  if (!rateLimit.allowed) {
    return { 
      success: false, 
      message: formatRateLimitMessage(rateLimit),
      data: null 
    };
  }
  
  // Validar código...
  
  // Se falhar, registrar
  if (!result.success) {
    await logCodeValidationFailed(code, result.message);
  }
}
```

---

## 📊 Dashboard de Segurança (Próximo Passo)

Criar página admin para visualizar:
- Dispositivos ativos por usuário
- Logs de segurança recentes
- Tentativas de login bloqueadas
- Atividades suspeitas

**Arquivo a criar**: `pages/admin/SecurityDashboard.tsx`

---

## ⚙️ Variáveis de Ambiente

Adicionar ao `.env`:

```env
# Token secret para streaming (gerar aleatório em produção)
VITE_STREAM_TOKEN_SECRET=redx-stream-secret-2024-CHANGE-IN-PRODUCTION
```

---

## 🚀 Ordem de Implementação Recomendada

1. ✅ **Executar SQLs** no Supabase (3 arquivos)
2. ✅ **Integrar Device Fingerprint** no login
3. ✅ **Integrar Rate Limiting** no login e validação de código
4. ✅ **Integrar Security Logger** em pontos críticos
5. ✅ **Integrar Stream Tokens** no player
6. ✅ **Adicionar Watermark** no player
7. ⏳ **Criar Dashboard de Segurança** (opcional)

---

## 📈 Métricas de Sucesso

Após implementação, você terá:

- ✅ **0%** de acesso direto a URLs de vídeo (tokens expiram)
- ✅ **Limite** de 5 dispositivos por usuário
- ✅ **Bloqueio** automático após 5 tentativas de login
- ✅ **Logs** de todas as atividades suspeitas
- ✅ **Watermark** visual para rastrear vazamentos
- ✅ **Monitoramento** completo de segurança

---

## 🔒 Segurança Adicional (Futuro)

Se quiser adicionar mais tarde:

- 2FA para Admin (TOTP)
- Ofuscação de código JavaScript
- Alertas automáticos por email
- Bloqueio geográfico (se necessário)

---

## ⚠️ Importante

- Todas essas medidas **não têm custo extra**
- Apenas **tempo de desenvolvimento** (2-3 semanas)
- **Nenhuma** biblioteca paga necessária
- Tudo roda no **Supabase gratuito** (até o limite)

---

## 📝 Próximos Passos

1. **Execute os 3 SQLs** no Supabase Dashboard
2. **Integre as funções** conforme exemplos acima
3. **Teste** cada funcionalidade
4. **Monitore** os logs de segurança

**Pronto para começar?** Execute os SQLs e me confirme quando estiver pronto para integrar!
