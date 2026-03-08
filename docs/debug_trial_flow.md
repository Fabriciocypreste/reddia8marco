# 🔍 Debug: Fluxo de Login com Código

## Status Atual

✅ **Validação**: Código validado com sucesso  
✅ **Sessão trial**: Criada no localStorage  
❌ **Redirecionamento**: Não abre a página HOME

## Logs do Console

```
✅ Código válido! Criando sessão temporária...
✅ Sessão temporária criada
   Código: 3KCHXWQH
   Expira em: 05/03/2026, 05:04:47
🔄 Redirecionando... home
```

Depois disso, o login é chamado novamente (loop).

## Causa Raiz

O `onLogin()` callback chama `handleLogin()`, que agora verifica se há sessão trial e cria perfil, mas o **useEffect** do AuthContext ou LegacyApp pode estar causando um loop.

## Próximos Passos

1. Adicionar log no useEffect do LegacyApp para ver o que está acontecendo
2. Verificar se `isTrial` está sendo detectado corretamente
3. Verificar se `activeProfile` está sendo setado
