---
estado: pendiente
fecha: 2026-12-11
origen: kadesh-landing@feat/reunions-page
feature: animals
---

# Prompt para kadesh-pet-mobile: «Ya volvieron a casa» (casos cerrados con hogar)

## Contexto
La web muestra en la portada los últimos casos cerrados con hogar (volvió con su familia, adoptado, encontró otro hogar) como prueba de que la plataforma funciona, y tiene una pantalla con todos, paginada. Antes solo salían los que tenían historia publicada (3); ahora salen todos, con la historia solo si la familia aceptó publicarla.

## Qué implementar en la app
- En el inicio, un bloque «Ya volvieron a casa»: hasta 6 casos (primero los que traen historia), con la etiqueta «N ya tienen hogar» cuando `total >= 10` (si no, «Reencuentros»). Con menos de 2 casos, el bloque no se pinta. Si `total` es mayor que los casos mostrados, botón «Ver los N casos».
- Pantalla «Ya volvieron a casa» con todos los casos, del cierre más reciente al más viejo, 24 por página (lista infinita: pedir la siguiente página con `skip` solo al llegar al final, sin polling). Al jalar, refresca.
- Tarjeta: foto 4:3 (llave de caché de la imagen = `id`, nunca la URL firmada), insignia verde con el desenlace, nombre en una línea, «Ciudad · mes año» en una línea y tres líneas de texto. Si `story` viene, entre comillas «…»; si no, la línea según el desenlace (abajo). Si la foto falla o no hay, el mismo marco con un corazón (`FavouriteIcon`), nunca un ícono roto. Al tocar, abre la ficha del animal por `slug` (o `id` si no hay slug).
- Pie de la pantalla y del bloque: «¿Se perdió la tuya? Repórtala gratis» → reportar animal con estado `lost`.

## GraphQL
```graphql
query PetHomeCases($take: Int, $skip: Int, $storiesFirst: Boolean) {
  petHomeCases(take: $take, skip: $skip, storiesFirst: $storiesFirst) {
    total
    cases {
      id
      slug
      displayName
      outcome
      closedAt
      story
      city
      state
      coverUrl
    }
  }
}
```
Pública, sin sesión. Inicio: `{ take: 6, storiesFirst: true }`. Pantalla: `{ take: 24, skip: página * 24 }`. El back topa `take` en 24 y cachea 10 min. Campo nuevo del back: va en una consulta aparte y solo después de publicar kadesh-back con `petHomeCases`.

```ts
export type HomeCase = {
  id: string;
  slug: string | null;
  /** Nombre, o la descripción («Perra café») si no se sabe. */
  displayName: string;
  outcome: 'reunited' | 'adopted' | 'other_home' | string;
  closedAt: string | null; // ISO
  /** Solo con permiso de la familia; ya viene recortada y sin teléfonos, correos ni enlaces. */
  story: string | null;
  city: string | null;
  state: string | null;
  coverUrl: string | null; // URL firmada, caduca en 1 h
};
export type HomeCasesPage = { total: number; cases: HomeCase[] };
```

## Reglas y constantes
- Insignia: `reunited` → «Volvió a casa», `adopted` → «Adoptado», `other_home` → «Encontró hogar», otro → «Con hogar».
- Línea sin historia: `reunited` → «Su familia lo encontró y cerró el caso en Kadesh Pet.», `adopted` → «Encontró una familia que lo adoptó.», `other_home` → «Encontró un nuevo hogar.», otro → «Ya tiene un hogar.».
- Lugar: `city`, o `state` si no hay ciudad. Mes: `closedAt` en `es-MX`, «diciembre de 2026», zona `America/Mexico_City`.
- Título de la pantalla: «Ya volvieron a casa». Subtítulo: «Casos reales que se cerraron en Kadesh Pet. Cuando la familia quiso contarlo, va su historia.» Vacío: «Todavía no hay casos cerrados con hogar. Cuando una mascota vuelva a casa, aparecerá aquí.»
- Guarda en memoria la página del inicio mientras dure la sesión; no la vuelvas a pedir en cada foco.

## Referencia web
`src/components/home/ReunionsSection.tsx`, `src/components/home/ReunionCard.tsx`, `src/components/home/ReunionCover.tsx`, `src/app/reencuentros/page.tsx`, `src/components/home/server.ts` (`fetchHomeCases`).

## Criterios de aceptación
- [ ] El inicio muestra hasta 6 casos con historia primero y la cifra desde 10.
- [ ] La pantalla pagina de 24 en 24 y el número de peticiones no crece con el número de tarjetas.
- [ ] Todas las tarjetas miden lo mismo, con o sin historia y con o sin foto; una foto caducada muestra el corazón.
- [ ] Funciona en iOS y Android, en modo claro y oscuro.
- [ ] Maneja carga, error y vacío.
