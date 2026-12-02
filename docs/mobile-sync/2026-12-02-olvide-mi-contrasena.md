---
estado: pendiente
fecha: 2026-12-02
origen: kadesh-landing@feat/forgot-password
feature: auth
---

# Prompt para kadesh-pet-mobile: «¿Olvidaste tu contraseña?» y «Cambiar contraseña»

## Contexto
Hasta ahora no había forma de recuperar ni de cambiar una contraseña. Ahora la web tiene:
- «¿Olvidaste tu contraseña?»: la persona escribe su correo, le llega un enlace y en la web crea una contraseña nueva. También sirve a quien nunca tuvo contraseña: pacientes que dio de alta una veterinaria y cuentas creadas con Google.
- «Contraseña» en el perfil: cambiarla con la actual, o pedir el enlace para crearla si la cuenta no tiene.

## Qué implementar en la app
La app solo pide el enlace. La contraseña nueva se crea en la web: el correo lleva a `https://pet.kadesh.com.mx/auth/restablecer?token=…`, que se abre en el navegador del teléfono. No hace falta deep link ni pantalla para el token.

1. **Pantalla de inicio de sesión:** a la derecha de la etiqueta «Contraseña», un enlace «¿Olvidaste tu contraseña?» con área táctil de al menos 44 px. Abre la pantalla nueva y le pasa el correo que la persona ya escribió, si hay.
2. **Pantalla «¿Olvidaste tu contraseña?»:**
   - Título «¿Olvidaste tu contraseña?».
   - Texto: «Escribe el correo de tu cuenta y te mandamos un enlace para crear una nueva. También sirve si nunca pusiste contraseña (por ejemplo, si tu veterinaria te dio de alta).»
   - Un campo de correo (teclado de correo, autocompletado de correo) y el botón «Mandarme el enlace» (mientras espera: «Mandando…»).
   - Valida en la app que el correo no esté vacío: «Escribe el correo con el que te registraste.».
   - Llama `requestPasswordReset`.
3. **Estado enviado** (en la misma pantalla):
   - Título «Revisa tu correo».
   - Texto: «Si **<correo>** tiene una cuenta en Kadesh Pet, te llegará un enlace para crear una contraseña nueva. Vale 1 hora y se usa una sola vez.» y «¿No lo ves en unos minutos? Busca en spam o promociones.».
   - Botón principal «Volver a iniciar sesión».
   - Botón de texto «Mandar otra vez», deshabilitado 60 s después de cada envío (mientras tanto dice «Podrás pedir otro en 60 s»). Usa un solo temporizador por envío, no polling.
   - Botón de texto «Usar otro correo», que regresa al formulario.
4. **Perfil → «Contraseña»** (en la pantalla de datos de la cuenta):
   - Al abrir la pantalla, pide una vez `myAccountHasPassword` (sin caché).
   - **Si es `true`:** botón «Cambiar contraseña» que abre un formulario: «Contraseña actual», «Contraseña nueva» (ayuda: «Al menos 8 caracteres.») y «Repite la nueva», un solo botón de mostrar/ocultar para los tres, «Guardar contraseña» y «Cancelar». Junto a «Contraseña actual», un botón de texto «No la recuerdo» que llama `requestPasswordReset` con el correo de la cuenta y muestra «Te mandamos un enlace a <correo>. Vale 1 hora; si no lo ves, busca en spam.».
   - Valida en la app, en este orden: actual vacía → «Escribe tu contraseña actual.»; nueva de menos de 8 → «La contraseña nueva debe tener al menos 8 caracteres.»; no coinciden → «Las contraseñas nuevas no coinciden.»; igual a la actual → «La contraseña nueva debe ser distinta de la actual.».
   - Llama `changeMyPassword`. **Guarda en SecureStore el `sessionToken` que responde antes de cualquier otra petición**: el cambio cierra todas las sesiones de la cuenta, también la de este teléfono, y el token viejo ya no sirve. Luego toast «Cambiaste tu contraseña» / «Cerramos tu sesión en otros dispositivos.» y cierra el formulario.
   - **Si es `false`:** texto «Tu cuenta todavía no tiene contraseña: entras con Google o te dio de alta tu veterinaria. Crea una para entrar también con tu correo.» y botón «Mandarme el enlace» (`requestPasswordReset` con su correo; mismo aviso de enviado).
5. **Errores:** muestra el mensaje del back si viene en español (p. ej. «Escribe un correo válido.»); sin conexión, «No hay conexión. Revisa tu internet e intenta de nuevo.»; si no, «No pudimos mandar el enlace. Intenta de nuevo.». Nunca el texto crudo de GraphQL.

Importante: la mutación responde `true` aunque el correo no tenga cuenta (para no revelar quién está registrado). Nunca escribas «te mandamos el enlace» como hecho: usa el «Si … tiene una cuenta».

## GraphQL

```graphql
mutation RequestPasswordReset($email: String!) {
  requestPasswordReset(email: $email, product: "pet")
}

query MyAccountHasPassword {
  myAccountHasPassword
}

mutation ChangeMyPassword($currentPassword: String!, $newPassword: String!) {
  changeMyPassword(currentPassword: $currentPassword, newPassword: $newPassword, product: "pet") {
    sessionToken
  }
}
```

`requestPasswordReset` va sin sesión; las otras dos, con sesión. Una petición por toque de botón y `myAccountHasPassword` una vez al abrir la pantalla. Ninguna mutación se reintenta sola.

`product: "pet"` hace que el enlace lleve a pet.kadesh.com.mx y que los correos salgan con la marca de Kadesh Pet (Kadesh Negocios manda `"saas"` y tiene sus propias páginas).

Errores que el back devuelve en español y se muestran tal cual: «La contraseña actual no es correcta.», «La contraseña nueva debe ser distinta de la actual.», «La contraseña debe tener al menos 8 caracteres.», «Tu cuenta todavía no tiene contraseña. Pide un enlace para crear una.» y el de demasiados intentos (5 contraseñas actuales equivocadas cada 15 min).

Las otras dos operaciones las usa solo la página web, no la app:

```graphql
query PasswordResetTokenStatus($token: String!) {
  passwordResetTokenStatus(token: $token) # "valid" | "expired" | "invalid"
}

mutation ResetPassword($token: String!, $password: String!) {
  resetPassword(token: $token, password: $password, product: "pet") {
    email
  }
}
```

```ts
type RequestPasswordResetResponse = { requestPasswordReset: boolean };
type RequestPasswordResetVariables = { email: string };
type MyAccountHasPasswordResponse = { myAccountHasPassword: boolean };
type ChangeMyPasswordResponse = { changeMyPassword: { sessionToken: string } };
type ChangeMyPasswordVariables = { currentPassword: string; newPassword: string };
```

## Reglas y constantes
- El enlace vale 1 hora y se usa una sola vez. Pedir otro deja sin efecto los anteriores en cuanto se use uno.
- Topes del back: 3 correos por cuenta por hora (los demás se ignoran sin avisar) y 10 pedidos por IP por hora (responde un error de «demasiados intentos», muéstralo con el mensaje genérico de espera).
- La contraseña nueva: de 8 a 128 caracteres (igual que el registro).
- Al cambiarla, el back cierra **todas** las sesiones de esa cuenta, también la de la app. Si la app recibe `extensions.session` con estado de sesión terminada, ya debe mandar al login con ese mensaje; revisa que pase también en este caso.
- Cuentas suspendidas o anonimizadas no reciben el correo (la respuesta es la misma).

## Referencia web
- `src/components/profile/PasswordSection.tsx`, `src/components/auth/ForgotPasswordForm.tsx`, `src/components/auth/ResetPasswordForm.tsx`, `src/components/auth/queries.ts`, `src/app/auth/login/page.tsx`.
- kadesh-back: `graphql/customs/mutations/auth/passwordReset.ts`, `utils/auth/passwordReset.ts`.

## Criterios de aceptación
- [ ] El enlace «¿Olvidaste tu contraseña?» aparece en el login y lleva el correo escrito a la pantalla nueva.
- [ ] Con un correo con cuenta llega el correo; con uno sin cuenta la pantalla se ve igual.
- [ ] «Mandar otra vez» se habilita a los 60 s y vuelve a contar tras cada envío.
- [ ] El enlace del correo abre la web y, tras crear la contraseña, la app inicia sesión con ella.
- [ ] Si la app tenía sesión abierta en ese momento, la cierra y manda al login.
- [ ] En el perfil, con contraseña: cambiarla deja la sesión del teléfono abierta (guarda el token nuevo) y la web, si estaba abierta, pide iniciar sesión otra vez.
- [ ] En el perfil, sin contraseña: «Mandarme el enlace» manda el correo y muestra el aviso.
- [ ] Funciona en iOS y Android, en modo claro y oscuro.
- [ ] Maneja carga, error y sin conexión.
