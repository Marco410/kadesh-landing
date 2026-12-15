---
estado: pendiente
fecha: 2026-12-15
origen: kadesh-landing@fix/place-label-strip-urls
feature: animals
---

# Prompt para kadesh-pet-mobile: el link de Google Maps no es el lugar del reporte

## Contexto
Hay quien pega el link de Google Maps en el campo de dirección al reportar o al agregar un registro («https://maps.app.goo.gl/hZjgVaKebqEXJGST7, San Felipe Jalapa de Díaz, Oaxaca»). El lugar del título (`placeLabel`) se sacaba de ese texto y quedaba el link: «Soni · Perdido en https://maps.app.goo.gl/…». La web y el back ya quitan los links; la app debe hacer lo mismo al armar `placeLabel` y al mostrar direcciones.

## Qué implementar en la app
1. Una función pura `stripUrls(text)` (ver la regla abajo) en la capa de dominio compartida.
2. Donde la app calcula `placeLabel` a partir de la dirección escrita (alta de reporte y nuevo registro de la bitácora), aplica `stripUrls` antes de partir por comas. Si solo había un link, `placeLabel` queda vacío y el back cae a la ciudad.
3. Al reportar un avistamiento («Lo vi»), manda `placeLabel: stripUrls(address) || null`.
4. Al mostrar un lugar (bitácora, tarjetas, ficha), pasa `address`, `placeLabel`, `city` y `state` por `stripUrls`: hay reportes viejos guardados con el link.

El back ya limpia `AnimalLog.placeLabel` y el `placeLabel` de los avistamientos al guardar, así que esto es para que la app muestre y mande lo mismo, también con un back viejo.

## GraphQL
Sin cambios. Las operaciones que ya usa la app (`createAnimalLog` con `placeLabel`, `reportAnimalSighting` con `placeLabel`) siguen igual.

## Reglas y constantes
Regla exacta (igual en web y back):

```ts
// A link ends before «, » or a space (Google Maps URLs carry commas inside: «@19.7,-101.1,17z»).
const URL_PATTERN =
  /(?:\b(?:https?:\/\/|www\.)|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gl|com|mx|net|org|ly|app)\/)\S*?(?=,?(?:\s|$))/gi;

export function stripUrls(text: string | null | undefined): string {
  return (text ?? '')
    .replace(URL_PATTERN, ' ')
    .split(',')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');
}

// placeLabel a partir de la dirección escrita (ya existe en la app; solo cambia la primera línea).
const COLONIA_PREFIX = /^(col\.?|colonia|fracc\.?|fraccionamiento|unidad)\s+/i;
const STREET_LABEL =
  /^(calle|av\.?|avenida|blvd\.?|boulevard|carr\.?|carretera|camino|privada|cerrada|andador|prolongaci[oó]n)\b/i;

export function placeLabelFromAddress(address: string): string {
  const parts = stripUrls(address)
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !/^\d{4,6}$/.test(part));
  if (!parts.length) return '';
  const colonia = parts.find((part) => COLONIA_PREFIX.test(part));
  const raw = colonia || parts.find((part) => !STREET_LABEL.test(part)) || parts[0];
  return raw.replace(COLONIA_PREFIX, '').trim();
}
```

Casos que deben dar exactamente esto:

| Entrada | `stripUrls` | `placeLabelFromAddress` |
|---|---|---|
| `https://maps.app.goo.gl/hZjgVaKebqEXJGST7, San Felipe Jalapa de Díaz, Oaxaca, México` | `San Felipe Jalapa de Díaz, Oaxaca, México` | `San Felipe Jalapa de Díaz` |
| `https://maps.app.goo.gl/hZjgVaKebqEXJGST7` | `` | `` |
| `La Sorpresa maps.app.goo.gl/abc, Oaxaca` | `La Sorpresa, Oaxaca` | `La Sorpresa` |
| `https://www.google.com/maps/place/Morelia/@19.7,-101.1,17z/data=!3m1, Morelia, Mich.` | `Morelia, Mich.` | `Morelia` |
| `Col. Centro, Av. Madero 120, Morelia` | sin cambio | `Centro` |

## Referencia web
- `src/utils/stripUrls.ts`
- `src/components/animals/nuevo/nominatimPlace.ts` (`placeLabelFromAddress`)
- `src/components/animals/detail/LogTimeline.tsx` (lugar en la bitácora)
- `src/components/animals/sightings/ReportSightingSheet.tsx`

## Criterios de aceptación
- [ ] Los cinco casos de la tabla dan el resultado indicado (prueba unitaria de dominio).
- [ ] Un reporte nuevo con el link pegado en la dirección sale con el nombre del lugar en el título, no con el link.
- [ ] Un reporte viejo con el link guardado no lo muestra en la bitácora ni en la ficha.
- [ ] Funciona en iOS y Android, en modo claro y oscuro.
