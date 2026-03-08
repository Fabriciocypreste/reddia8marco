# Auditoria: @ não funciona no Login

**Data:** 03/03/2025  
**Objetivo:** Identificar por que o caractere @ não pode ser digitado no campo de e-mail do Login e documentar correções aplicadas.

---

## 1. Resumo Executivo

O Login não permitia digitar @ no e-mail em certos cenários. A causa raiz está na combinação de:

1. **TV Box / controle remoto:** O MainActivity intercepta apenas D-Pad, Enter, Back e 0–9. O caractere @ **não existe** no controle remoto típico de TV Box.
2. **__dispatchTVKey__:** Quando `inInput && isLogin`, as teclas eram enviadas ao `window` em vez do input, impedindo que caracteres especiais chegassem ao campo.
3. **Teclado virtual removido:** O teclado virtual era a única forma de digitar @ em TV Box sem teclado físico.

---

## 2. Fluxo de Teclas

### 2.1 MainActivity (Android)

```
dispatchKeyEvent(event)
  → Se keycode em {DPAD_*, ENTER, BACK, 0-9}: intercepta, injeta via __dispatchTVKey__, retorna true
  → Caso contrário: return super.dispatchKeyEvent(event) — WebView pode receber
```

**Teclas mapeadas:** ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Enter, Back, 0–9.  
**Não mapeadas:** @, letras, pontuação — vão para `super` (WebView nativo).

### 2.2 __dispatchTVKey__ (index.html)

**Antes da correção:**
- `inInput && !isLogin` → envia para o input
- `inInput && isLogin` → envia para `window` (setas/números) — **caracteres como @ não chegavam ao input**

**Depois da correção:**
- `inInput` → sempre envia para o input (incl. Login)
- Assim, se MainActivity passar @ ou letras, eles chegam ao campo

### 2.3 useSpatialNavigation

- Em INPUT/TEXTAREA: retorna cedo para teclas que não são setas → **não bloqueia** @
- `onKeyDown={e => e.stopPropagation()}` no input evita que a navegação espacial consuma o evento

---

## 3. Cenários de Uso

| Dispositivo        | Teclado disponível | Como digitar @                          |
|--------------------|--------------------|-----------------------------------------|
| Celular/Tablet     | Teclado do sistema | `inputMode="email"` mostra @ no teclado |
| Desktop            | Teclado físico     | @ funciona normalmente                  |
| TV Box (controle)  | Apenas D-Pad       | **Não há tecla @** no controle remoto   |
| TV Box (USB)       | Teclado USB        | @ via WebView nativo (KEYCODE_AT)       |

---

## 4. Correções Aplicadas

### 4.1 Remoção do teclado virtual

- Teclado virtual removido do Login conforme solicitado.
- Em TV Box com controle remoto, **não há forma de digitar @** sem teclado físico (USB/Bluetooth).
- Em celular/desktop, o teclado do sistema continua disponível ao focar o input.

### 4.2 __dispatchTVKey__ (index.html)

- Alterado de `inInput && !isLogin` para `inInput`.
- Todas as teclas recebidas pelo bridge são enviadas ao input quando ele está focado.
- Garante que, se MainActivity passar @ ou letras, eles cheguem ao campo.

### 4.3 Input do Login

- `type="text"` + `inputMode="email"` mantidos (compatível com teclados de e-mail).
- `onKeyDown={e => e.stopPropagation()}` mantido para não interferir na navegação espacial.

---

## 5. Recomendações Futuras

1. **TV Box sem teclado físico:** Considerar reintroduzir um teclado virtual mínimo (apenas @, ., -) ou link “Entrar com código” para contornar a digitação de e-mail.
2. **MainActivity:** Manter `super.dispatchKeyEvent` para teclas não mapeadas, permitindo que teclados USB/Bluetooth funcionem normalmente.
3. **Testes:** Validar Login com teclado USB em TV Box para confirmar que @ e demais caracteres funcionam.

---

## 6. Arquivos Alterados

| Arquivo       | Alteração                                                                 |
|---------------|---------------------------------------------------------------------------|
| `Login.tsx`   | Removido teclado virtual, botões de teclado e estados relacionados        |
| `index.html`  | `__dispatchTVKey__`: `inInput` passa a enviar teclas sempre para o input  |
