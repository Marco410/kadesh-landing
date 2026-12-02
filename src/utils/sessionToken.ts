/**
 * Token de sesión de Keystone en el navegador. Es la única sesión que ve el back desde la web: la
 * API vive en otro sitio (`*.up.railway.app`), así que su cookie `keystonejs-session` (SameSite=Lax)
 * no viaja con las peticiones. Sin este token, `authenticatedItem` siempre responde `null`.
 */
export const SESSION_TOKEN_KEY = "keystonejs-session-token";

export function readSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function hasSessionToken(): boolean {
  return Boolean(readSessionToken());
}

const SESSION_DAYS = 30;

/**
 * Saves a new session token (localStorage + the `keystonejs-session` cookie), the same way the
 * login does. Used when the back hands a fresh token, e.g. after «Cambiar contraseña».
 */
export function writeSessionToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // Private mode without storage: the cookie below still keeps the server pages working.
  }
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `keystonejs-session=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax${secure}`;
}
