---
estado: pendiente
fecha: 2026-11-27
origen: kadesh-landing@feat/store-recurring-orders
feature: animals
---

# Prompt para kadesh-pet-mobile: pegar un enlace de Google Maps para poner el pin

## Contexto
En la web, el selector de ubicación (reportar un animal, «Lo vi», novedades de un caso) ahora acepta un enlace de Google Maps en el mismo buscador de colonia o calle. Al pegarlo, el pin se pone donde marca el enlace y la dirección se llena sola. Muchas personas reciben la ubicación por WhatsApp como enlace de Google Maps y antes tenían que buscarla a mano.

## Qué implementar en la app
- En el buscador del selector de ubicación, si el texto es un enlace de Google Maps con coordenadas:
  - Pon el pin en ese punto, centra el mapa (zoom de calle, como al elegir un resultado de búsqueda) y llama a la misma geocodificación inversa que ya usa la app al tocar el mapa.
  - Limpia el buscador y muestra, dentro del selector bajo los botones (no un toast: en un sheet queda fuera de la vista), un mensaje verde: «Pusimos el pin donde marca el enlace. Arrástralo si hay que afinar.» Se borra al volver a escribir en el buscador.
- Un enlace pegado se lee en cuanto llega; no hace falta pulsar buscar.
- Coordenadas escritas a mano («19.69, -101.10») se aplican al pulsar buscar o Enter, nunca mientras se escriben: el pin saltaría a mitad del número.
- Ni un enlace ni un par de coordenadas se mandan a la búsqueda de lugares (Nominatim). Así no gastan una petición.
- Enlace corto (`maps.app.goo.gl/<código>` o `goo.gl/maps/<código>`; es el que da «Compartir» en Google Maps):
  - Muestra «Buscando el punto del enlace…» y pide `GET https://pet.kadesh.com.mx/api/maps-link?url=<enlace codificado>`. Responde `{ lat: number | null, lng: number | null, query: string | null }`.
  - Con `lat` y `lng`, pon el pin igual que con un enlace largo.
  - Con solo `query` (el nombre del lugar), escríbelo en el buscador para que salgan sugerencias y muestra «El enlace no trae el punto exacto. Elige el lugar en la lista o toca el mapa.».
  - Si todo viene `null`, usa el mensaje de abajo. Si la petición falla: «No pudimos abrir ese enlace. Busca la calle o toca el mapa.».
  - Usa ese endpoint: no sigas tú la redirección, porque `fetch` de React Native descargaría la página completa de Google Maps.
  - Ignora una respuesta que llegue después de que la persona pegó otra cosa.
- Si es un enlace de Google Maps sin coordenadas (un lugar solo por nombre), no muevas el pin y muestra ese mismo mensaje en ámbar: «Ese enlace no trae el punto. En Google Maps abre el lugar, copia el enlace de la barra del navegador (el largo, con «@» o con números) y pégalo aquí.»
- Botón secundario (contorno, ícono de enlace) bajo «Usar mi ubicación actual»: «Pegar enlace de Google Maps». Lee el portapapeles (`expo-clipboard`, solo al tocarlo) y aplica el enlace igual que si se pegara en el buscador. Si está vacío, el mismo mensaje (en ámbar): «Copia el enlace en Google Maps (Compartir → Copiar enlace) y vuelve a intentarlo.». Si no es un enlace de Google Maps: «Lo que copiaste no es un enlace de Google Maps.». En los dos casos enfoca el buscador.
- Placeholder del buscador (corto, para que no se corte): «Busca colonia, calle o pega un enlace». Ayuda bajo el título: «Usa tu posición, busca una calle, pega un enlace de Google Maps o toca el mapa.»

## GraphQL
Ninguna operación nueva. Las coordenadas salen del texto, en el teléfono; los enlaces cortos pasan por un endpoint REST de la web (arriba).

Función pura, la misma lógica que la web (portable tal cual a TypeScript):

```ts
export type MapsLinkPoint = { lat: number; lng: number };
export type MapsLinkResult =
  | { kind: 'point'; point: MapsLinkPoint }
  | { kind: 'short_link'; url: string }
  | { kind: 'no_coordinates' }
  | { kind: 'none' };

const NUMBER = '(-?\\d{1,3}(?:\\.\\d+)?)';
const PAIR = new RegExp(`^\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*$`);
const PLACE_PIN = new RegExp(`!3d${NUMBER}!4d${NUMBER}`);          // the place itself
const VIEWPORT = new RegExp(`@${NUMBER},${NUMBER}`);               // where the map looked
const PATH_PAIR = new RegExp(`/maps/(?:search|place|dir)/${NUMBER},\\s*${NUMBER}`);
const QUERY_KEYS = ['q', 'query', 'll', 'center', 'destination', 'daddr', 'sll'];
const GOOGLE_HOST = /(^|\.)google\.[a-z.]+$/i;

export function shortMapsLink(raw: string): string | null {
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`); } catch { return null; }
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  const ok =
    (host === 'maps.app.goo.gl' && /^\/[A-Za-z0-9_-]{4,64}\/?$/.test(path)) ||
    (host === 'goo.gl' && /^\/maps\/[A-Za-z0-9_-]{4,64}\/?$/.test(path));
  return ok ? `https://${host}${path.replace(/\/$/, '')}` : null;
}

function valid(lat: number, lng: number): MapsLinkPoint | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}
function pairOf(text: string, pattern: RegExp): MapsLinkPoint | null {
  const m = text.match(pattern);
  return m ? valid(Number(m[1]), Number(m[2])) : null;
}
function safeDecode(text: string): string {
  try { return decodeURIComponent(text.replace(/\+/g, ' ')); } catch { return text; }
}

export function parseMapsLink(raw: string): MapsLinkResult {
  const text = raw.trim();
  if (!text) return { kind: 'none' };
  const plain = pairOf(text, PAIR);
  if (plain) return { kind: 'point', point: plain };
  const short = /^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl)\//i.test(text) ? shortMapsLink(text) : null;
  if (short) return { kind: 'short_link', url: short };
  const candidate = /^https?:\/\//i.test(text) ? text : /^(www\.|maps\.|google\.)/i.test(text) ? `https://${text}` : null;
  if (!candidate) return { kind: 'none' };
  let url: URL;
  try { url = new URL(candidate); } catch { return { kind: 'none' }; }
  const host = url.hostname.toLowerCase();
  if (host.endsWith('goo.gl')) return { kind: 'no_coordinates' };
  const isMaps = GOOGLE_HOST.test(host) && (url.pathname.startsWith('/maps') || host.startsWith('maps.'));
  if (!isMaps) return { kind: 'none' };
  const path = safeDecode(url.pathname);
  const point =
    pairOf(path, PLACE_PIN) ??
    pairOf(safeDecode(url.href), PLACE_PIN) ??
    pairOf(path, PATH_PAIR) ??
    QUERY_KEYS.map((k) => url.searchParams.get(k)).reduce<MapsLinkPoint | null>(
      (found, v) => found ?? (v ? pairOf(v, PAIR) : null), null) ??
    pairOf(path, VIEWPORT);
  return point ? { kind: 'point', point } : { kind: 'no_coordinates' };
}
```

En React Native, `URL` y `searchParams` necesitan `react-native-url-polyfill` si la app no lo tiene ya.

## Reglas y constantes
- Prioridad: `!3d<lat>!4d<lng>` (el lugar marcado) antes que `@<lat>,<lng>` (el centro de la vista). En un enlace de un lugar los dos existen y difieren unos 150 m.
- Rangos válidos: latitud de -90 a 90 y longitud de -180 a 180; `0,0` se rechaza.
- Solo hosts `google.*` con ruta `/maps…` o `maps.google.*`; cualquier otro enlace se trata como búsqueda normal de texto.
- Los enlaces cortos los resuelve `/api/maps-link` de la web (worker de Cloudflare). Solo acepta `maps.app.goo.gl` y `goo.gl/maps`, y responde 400 a cualquier otro.

## Referencia web
- `src/components/animals/nuevo/mapsLink.ts` (el parser)
- `src/components/animals/nuevo/LocationPicker.tsx` (el buscador)

## Criterios de aceptación
- [ ] `https://www.google.com/maps/place/Sal%C3%B3n+de+eventos+%22Valle+de+Mil+Cumbres%22/@19.6899311,-101.1074869,17z/data=!4m6!3m5!1s0x842d1320e2aac367:0x117ffbd389195e10!8m2!3d19.6886817!4d-101.106691!16s%2Fg%2F11fd_w7c5t` pone el pin en 19.6886817, -101.106691.
- [ ] `https://www.google.com/maps/search/19.691234,+-101.108388?entry=tts` pone el pin en 19.691234, -101.108388.
- [ ] `https://maps.google.com/?q=19.70,-101.19` y `https://www.google.com/maps/@19.70,-101.19,15z` funcionan.
- [ ] Un `https://maps.app.goo.gl/…` real pone el pin; uno inventado muestra el aviso y no mueve el pin.
- [ ] «19.69, -101.10» + buscar pone el pin; escribirlo no lo mueve a medias.
- [ ] Pegar un enlace no dispara la búsqueda de lugares.
- [ ] Funciona en iOS y Android, en modo claro y oscuro.
