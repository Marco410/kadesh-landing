# Registro de cambios — kadesh-landing

Todo cambio en este repo se anota aquí, el más reciente arriba. La línea `Móvil:` enlaza al prompt de `docs/mobile-sync/` o explica por qué no aplica a la app. La regla completa está en `CLAUDE.md`, en la sección "Registro de cambios y sincronización con móvil".

Formato:

```md
## YYYY-MM-DD · <tipo>: <título corto>
- Rama: <rama>
- Qué cambió y por qué: …
- Archivos: src/…, src/…
- GraphQL: queries/mutaciones nuevas o modificadas (o "ninguna")
- Móvil: [prompt](../mobile-sync/YYYY-MM-DD-<slug>.md) | no aplica (motivo)
```

---

## 2026-12-15 · fix: el link de Google Maps ya no sale como lugar del reporte
- Rama: fix/place-label-strip-urls (kadesh-back: misma rama, sobre `develop`)
- Qué cambió y por qué: si quien reporta pegaba el link de Google Maps en la dirección («https://maps.app.goo.gl/…, San Felipe Jalapa de Díaz, Oaxaca»), `placeLabelFromAddress` tomaba el link como lugar. Salía en el título y en la tarjeta de Facebook («Soni · Perdido en https://maps.app.goo.gl/…»), en la tarjeta OG («Última ubicación: https://…») y en el slug.
  - Nuevo `stripUrls` (`src/utils/stripUrls.ts`, misma regla en kadesh-back): quita links (`http(s)://`, `www.`, `dominio.gl|com|mx|…/…`) y deja el resto de la dirección. El link termina antes de «, » o de un espacio, porque los links largos de Google Maps llevan comas («@19.7,-101.1,17z»).
  - `placeLabelFromAddress` (formulario web y `createAnimalReport` del back) ignora los links: el ejemplo queda «San Felipe Jalapa de Díaz».
  - El back limpia `AnimalLog.placeLabel` al guardar (hook del campo) y `placeLabel` de los avistamientos.
  - Reportes ya guardados: título, descripción, JSON-LD y tarjeta OG (`animalShareFacts`) y la bitácora de la ficha quitan el link al mostrar. El slug ya publicado no cambia (los links compartidos siguen sirviendo). Para que Facebook muestre el título nuevo hay que volver a raspar la URL en el Sharing Debugger.
- Archivos: src/utils/stripUrls.ts (nuevo), src/components/animals/{animal-seo.ts,nuevo/nominatimPlace.ts,detail/LogTimeline.tsx,sightings/ReportSightingSheet.tsx}; kadesh-back: utils/pet/animalReport.ts, models/Pet/Animal/AnimalLog/AnimalLog.ts, graphql/customs/mutations/pet/animalSightings.ts
- GraphQL: ninguna (sin cambio de esquema)
- Móvil: [prompt](../mobile-sync/2026-12-15-lugar-sin-links.md)

## 2026-12-11 · feat: «Ya volvieron a casa» con todos los casos y página `/reencuentros`
- Rama: feat/reunions-page (kadesh-back: feat/pet-home-cases)
- Qué cambió y por qué: la sección de la portada solo mostraba 3 historias (las que tienen permiso de publicarse) aunque había 11 casos con hogar, y con las fotos caducadas se veía el ícono roto con el texto alternativo encima.
  - La portada pide `petHomeCases(take: 6, storiesFirst: true)`: primero los casos con historia publicada y luego los demás. Sin historia, la tarjeta dice una línea según cómo terminó el caso. La cifra «N ya tienen hogar» sale del mismo `total`.
  - Nueva página `/reencuentros` con todos los casos cerrados con hogar, 24 por página (`?pagina=N`), del más reciente al más viejo. La portada enlaza «Ver los N casos». Va en el sitemap.
  - `ReunionCard` (compartida): todas las tarjetas miden lo mismo. `ReunionCover`: si la foto falla, el mismo marco con un corazón.
  - Ojo: la portada en producción se está sirviendo `STALE` con HTML del 2026-12-09 (URLs firmadas del 9, caducadas a la hora); la revalidación de OpenNext no está corriendo para `/`. El respaldo de imagen lo disimula, pero hay que revisar los logs del worker.
- Archivos: src/components/home/{ReunionCard.tsx,ReunionCover.tsx} (nuevos), src/app/reencuentros/page.tsx (nueva), src/components/home/{ReunionsSection.tsx,server.ts,index.ts,README.md}, src/app/page.tsx, src/app/sitemap.ts, src/core/routes.ts
- GraphQL: nueva consulta de servidor `PetHomeCases` (`petHomeCases(take, skip, storiesFirst)` en kadesh-back). Deja de usarse `PetReunionStories` en la web (sigue en el back).
- Móvil: [prompt](../mobile-sync/2026-12-11-ya-volvieron-a-casa.md)

## 2026-12-02 · feat: «Cambiar contraseña» en Perfil y enlaces por producto
- Rama: feat/forgot-password
- Qué cambió y por qué: faltaba poder cambiar la contraseña con la sesión abierta, y el enlace de «¿Olvidaste tu contraseña?» debía ser de cada producto.
  - Perfil → Datos tiene la tarjeta «Contraseña». Con contraseña: actual, nueva y repetir; al guardar, el back cierra las demás sesiones y responde un token nuevo que se guarda en el acto (`writeSessionToken`). «No la recuerdo» manda el enlace por correo. Sin contraseña (veterinaria o Google): «Mandarme el enlace» para crearla.
  - Las operaciones de contraseña mandan `product: "pet"`. kadesh-back arma el enlace y los correos con la marca y el dominio de quien pide: Kadesh Negocios tiene sus propias páginas (`/auth/recuperar`, `/auth/restablecer` en kadesh.com.mx) y nunca manda a Kadesh Pet.
  - «Mandar otra vez» ya no cambia estado dentro de un efecto.
- Archivos: src/components/profile/PasswordSection.tsx (nuevo), src/app/(cuenta)/perfil/page.tsx, src/components/auth/{queries.ts,ForgotPasswordForm.tsx,README.md}, src/utils/sessionToken.ts
- GraphQL: nuevas `MyAccountHasPassword`, `ChangeMyPassword`. Modificadas: `RequestPasswordReset` y `ResetPassword` (`product: "pet"`)
- Móvil: [prompt](../mobile-sync/2026-12-02-olvide-mi-contrasena.md) (actualizado: cambiar contraseña en el perfil)

## 2026-12-02 · feat: «¿Olvidaste tu contraseña?»
- Rama: feat/forgot-password
- Qué cambió y por qué: no había forma de recuperar una contraseña, y quien tenía cuenta creada por una veterinaria nunca tuvo una.
  - El login y el modal de cuenta («Ya tengo cuenta») muestran «¿Olvidaste tu contraseña?» junto a la contraseña, con el correo ya escrito.
  - `/auth/recuperar` pide el correo y manda el enlace. Dice lo mismo exista o no la cuenta. «Mandar otra vez» se habilita a los 60 s.
  - `/auth/restablecer?token=…` revisa el enlace al abrir (vencido o usado lo dice antes de escribir), pide la contraseña nueva dos veces y entra con ella.
  - El enlace lo firma kadesh-back: vale 1 hora y una sola vez; al usarlo cierra las demás sesiones y manda el aviso «Tu contraseña cambió».
  - `AuthShell` es el marco común del login y las dos páginas nuevas.
- Archivos: src/components/auth/{AuthShell.tsx,ForgotPasswordForm.tsx,ResetPasswordForm.tsx,queries.ts} (nuevos), src/app/auth/recuperar/page.tsx, src/app/auth/restablecer/page.tsx (nuevas), src/app/auth/login/page.tsx, src/components/auth/AuthGateModal.tsx, src/components/auth/README.md, src/core/routes.ts
- GraphQL: nuevas `RequestPasswordReset`, `PasswordResetTokenStatus`, `ResetPassword` (kadesh-back, rama `feat/forgot-password`)
- Móvil: [prompt](../mobile-sync/2026-12-02-olvide-mi-contrasena.md)

## 2026-11-30 · perf: directorio /organizaciones paginado y con búsqueda en el servidor
- Rama: feat/rescue-directory-server-search
- Qué cambió y por qué: parte 3 del prompt de móvil `2026-11-30-consultas-nuevas-del-back`. Antes se pedían hasta 500 espacios y se filtraban en el navegador.
  - El back pagina (24 por página), busca sin acentos en `searchText` (el término pasa por `normalizeSearchText`) y filtra por tipo. Los chips de tipo traen su conteo en la misma consulta.
  - Búsqueda, tipo y página van en la URL (`?q=&tipo=&pagina=`): se pueden compartir y el botón atrás funciona. La búsqueda espera 300 ms sin teclear.
  - Cada combinación queda en el caché de datos de 30 min (`revalidate` de `queryGraphql`), así que el back no recibe una consulta por visita.
  - Se trae `normalizeSearchText` de kadesh-business (`src/utils/normalizeSearchText.ts`); es la misma función del back.
  - Antes de desplegar: correr en el back `pnpm rescue:backfill-search:prod --apply`; sin eso la búsqueda no encuentra los espacios creados antes de la migración `20261130120000_rescue_search_text`.
- Archivos: src/components/rescue/server.ts, src/components/rescue/RescueDirectory.tsx, src/components/rescue/RescueDirectoryFilters.tsx, src/components/rescue/constants.ts, src/components/rescue/README.md, src/app/organizaciones/page.tsx, src/utils/normalizeSearchText.ts (nuevo)
- GraphQL: `RescueDirectory` → `RescueDirectoryPage` (con `take`/`skip`, `rescueOrganizationsCount` total y por tipo).
## 2026-11-30 · perf: «Lo más leído» y reportes activos con las consultas nuevas del back
- Rama: feat/use-new-back-queries
- Qué cambió y por qué: partes 1 y 2 del prompt de móvil `2026-11-30-consultas-nuevas-del-back`; dejan de bajar filas para ordenarlas o contarlas en el navegador.
  - Blog: «Lo más leído» sale de `mostViewedPosts` (5 posts ordenados por vistas en el back) en lugar de pedir 200 posts y ordenarlos. Sigue en el servidor con la ventana de 10 min. Se borró `MOST_VIEWED_POOL`.
  - Inicio del perfil: los reportes publicados y activos llegan contados (`animalsCount` y `myActiveReportsCount`) dentro de `ProfileHome`; ya no se baja la lista de reportes propios. Una consulta menos al abrir el Inicio.
  - La parte 3 (directorio `/organizaciones` paginado y con búsqueda en el servidor) va aparte: necesita el backfill de `searchText` en producción.
- Archivos: src/components/blog/server.ts, src/components/blog/README.md, src/components/profile/home/queries.ts, src/components/profile/home/useProfileHome.ts, src/components/profile/home/homeModel.ts
- GraphQL: `BlogMostViewed` (nueva, servidor); `ProfileHome` agrega `reportsCount: animalsCount` y `activeReportsCount: myActiveReportsCount`; el Inicio ya no usa `GetMyAnimals`.
## 2026-11-30 · fix: publicar un reporte aunque fallen las fotos, sin duplicarlo
- Rama: fix/report-publish-without-photos
- Qué cambió y por qué: publicar son tres mutaciones (`createAnimal`, `createAnimalLog`, `createAnimalMultimedias`). Si fallaban las fotos o el registro, el formulario mostraba «No se pudo publicar» y dejaba el botón libre; un segundo clic creaba otro reporte.
  - Si solo fallan las fotos, el reporte cuenta como publicado: se borra el borrador, se abre la ficha y sale el aviso «Reporte publicado sin fotos. No pudimos subir las fotos. Agrégalas desde «Editar» en tu reporte.»
  - Si falla `createAnimal`, nada cambia: error en el formulario y se puede reintentar.
  - Si falla el primer registro, el reintento usa el reporte ya creado (no vuelve a llamar `createAnimal` ni a revisar parecidos).
  - Borrar el borrador ya no puede tumbar una publicación que salió bien.
- Archivos: src/components/animals/nuevo/NewAnimalForm.tsx
- GraphQL: ninguna
## 2026-11-30 · feat: reportar y bloquear en comentarios
- Rama: feat/content-moderation
- Qué cambió y por qué: App Store y Google Play piden que el contenido de usuarios se pueda reportar y que se pueda bloquear a quien abusa. Es la parte 2 del prompt de móvil `2026-10-20-borrar-cuenta-y-moderacion` (la 1 fue `/eliminar-cuenta`).
  - Menú «⋯» en cada comentario ajeno, en animales y en el blog: «Reportar este comentario» (hoja con motivo y detalles opcionales de hasta 500) y «Bloquear a {nombre}» (con confirmación). Sin sesión, «⋯» lleva al login y regresa a la misma página.
  - Ficha de un animal que no es tuyo: enlace discreto «Reportar esta publicación» bajo los comentarios.
  - Los comentarios de las personas bloqueadas se ocultan al instante (el contador también).
  - Perfil, pestaña Datos: sección «Personas bloqueadas» con «Desbloquear».
  - De paso: el botón de borrar ya no sale en comentarios sin autor cuando no hay sesión.
  - Carga: `MyBlockedUsers` una vez por sesión (`cache-first`, solo con sesión, hasta 200 filas), compartida por todas las secciones; reportar, bloquear y desbloquear son una mutación por clic y corrigen la caché sin volver a pedir la lista.
- Archivos: src/components/moderation/* (nuevo), src/components/animals/detail/AnimalCommentsSection.tsx, src/components/blog/post/CommentsSection.tsx, src/app/animales/[slug]/page.tsx, src/app/(cuenta)/perfil/page.tsx
- GraphQL: `ReportContent`, `BlockUser`, `UnblockUser` (mutaciones), `MyBlockedUsers` (consulta con `take`). Viven en kadesh-back #193 (`feat/pet-store-requirements`).
- Móvil: no aplica (viene de móvil)

## 2026-11-30 · feat: página pública /eliminar-cuenta
- Rama: develop (sin rama propia todavía)
- Qué cambió y por qué: `https://pet.kadesh.com.mx/eliminar-cuenta` respondía 404 y Google Play la pide como «URL para borrar la cuenta». Es la parte 1 del prompt de móvil `2026-10-20-borrar-cuenta-y-moderacion`.
  - Explica qué se borra (nombre, correo, teléfono, foto, contraseña, zona de alertas y notificaciones), qué se conserva (reportes y comentarios como «Usuario eliminado») y que no se puede deshacer.
  - Con sesión: escribir `ELIMINAR` y «Eliminar mi cuenta para siempre» llama a `deleteMyAccount`. Con `success: true` avisa y cierra la sesión con `useLogout`; con `success: false` muestra el `message` del back (equipo de Kadesh, cuentas de Kadesh Negocios).
  - Sin sesión: «Iniciar sesión» (`?redirect=/eliminar-cuenta`) o Contacto.
  - Enlaces: pie de página (Legal), final de la pestaña Datos del perfil y sitemap.
  - Carga: ninguna consulta al abrir; una mutación solo al confirmar.
  - Falta la parte 2 del prompt (reportar y bloquear en comentarios).
- Archivos: src/app/eliminar-cuenta/page.tsx (nuevo), src/components/account-deletion/* (nuevo), src/core/routes.ts, src/components/layout/Footer.tsx, src/components/profile/ProfileData.tsx, src/app/sitemap.ts
- GraphQL: `DeleteMyAccount` (mutación nueva en la web; en kadesh-back solo existe en la rama `feat/pet-store-requirements`)
- Móvil: no aplica (viene de móvil)

## 2026-11-27 · feat: pegar un enlace de Google Maps en el selector de ubicación
- Rama: feat/store-recurring-orders
- Qué cambió y por qué: la ubicación llega muchas veces como enlace de Google Maps por WhatsApp. El buscador del selector (nuevo reporte, «Lo vi», novedades de un caso) ahora lo acepta.
  - Al pegar el enlace pone el pin, centra el mapa y llena la dirección.
  - Usa el lugar marcado (`!3d…!4d…`) antes que el centro de la vista (`@…`). También lee `/maps/search/lat,lng`, `?q=lat,lng` y coordenadas escritas a mano (estas, con Enter).
  - Los enlaces cortos (`maps.app.goo.gl/…`, `goo.gl/maps/…`), que son los que comparte el celular, los resuelve la ruta nueva `/api/maps-link`.
    - La sigue el worker, porque el navegador no puede leer la redirección por CORS.
    - Solo acepta esos dominios y luego `google.*`, hasta 4 saltos y 5 s, sin descargar la página. El navegador guarda la respuesta un día.
    - Si el enlace largo no trae coordenadas pero sí el nombre del lugar, el buscador lo busca y pide elegirlo de la lista.
  - Ni los enlaces ni las coordenadas se mandan a Nominatim.
  - Para que se note en el celular (donde el placeholder se corta), hay un botón «Pegar enlace de Google Maps» bajo «Usar mi ubicación actual». Lee el portapapeles; si el navegador no lo deja, enfoca el buscador y dice cómo pegar. El placeholder queda corto: «Busca colonia, calle o pega un enlace». Lo que pasó con el enlace (pin puesto, enlace sin punto, portapapeles bloqueado) se dice bajo los botones, dentro del selector, no en un toast que en el modal quedaba fuera de la vista.
- Archivos: src/components/animals/nuevo/mapsLink.ts (nuevo), src/components/animals/nuevo/LocationPicker.tsx, src/app/api/maps-link/route.ts (nuevo)
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-27-enlace-google-maps-en-ubicacion.md)

## 2026-11-27 · fix: pedidos recurrentes, arreglos tras la prueba en Chrome
- Rama: feat/store-recurring-orders
- Qué cambió y por qué:
  - «Cambiar tarjeta» con un pedido pendiente respondía «No pudimos cambiar tu tarjeta» y no cobraba. El error estaba en kadesh-back: repetía la llave de idempotencia de Stripe. Ahora cobra y paga el pedido.
  - Si guardar la tarjeta falla después de confirmarla en Stripe, el reintento usa el mismo SetupIntent y no lo confirma otra vez; antes Stripe respondía «error de procesamiento».
  - La alerta de pago y «Revisa tu pago» siguen visibles mientras el pedido del ciclo siga sin pagar, aunque se cambie la tarjeta.
  - El enlace del pedido ya no dice «Pedido recurrente: Pedido recurrente» cuando el plan no tiene nombre.
  - Tras un cobro desde la pantalla (alta con fecha de hoy o cambio de tarjeta), la campana vuelve a pedir su contador una vez. Si el alta usó una dirección nueva, se borra de la caché la lista de direcciones, porque kadesh-back ya la guarda.
  - «Cancelar» del alta mide 44 px de alto.
- Archivos: src/components/store/subscriptions/{CardSetupForm.tsx,SubscriptionBuilder.tsx,SubscriptionDetail.tsx}, src/components/store/orders/OrderDetail.tsx
- GraphQL: ninguna (cambia el comportamiento de `updateMyStoreSubscriptionPaymentMethod` y `createMyStoreSubscription` en kadesh-back)
- Móvil: [prompt](../mobile-sync/2026-11-27-pedidos-recurrentes.md) (actualizado: alerta de pago y reintento del SetupIntent)

## 2026-11-27 · feat: pedidos recurrentes y la tienda en la ficha de la mascota
- Rama: feat/store-recurring-orders
- Qué cambió y por qué: cualquier persona con sesión (con o sin mascotas) puede pedir que se le compren los mismos productos cada N semanas o meses. El pedido se crea y se cobra solo en cada fecha.
  - Nueva vista «Pedidos recurrentes» en Mi cuenta (`/perfil?tab=recurrentes`): lista, detalle y alta.
  - El alta pide productos (búsqueda en el servidor), mascota y nombre opcionales, frecuencia, primera fecha, dirección y tarjeta. La tarjeta se guarda con un SetupIntent de Stripe que se pide al pulsar «Agregar tarjeta».
  - El detalle permite editar productos, frecuencia, fecha, dirección, nombre y mascota; también saltar la siguiente entrega, pausar, reanudar, cancelar, cambiar la tarjeta y aceptar precios que subieron. Si un cobro falló, muestra una alerta con «Cambiar tarjeta» y «Pagar ahora».
  - La ficha de cada mascota activa muestra sus pedidos recurrentes y 8 productos de la tienda para su especie.
  - La ficha del producto agrega «Comprar cada semana o cada mes» y el carrito «Recibir esto cada semana o cada mes».
  - El detalle del pedido muestra el pedido recurrente que lo creó y el descuento por ser recurrente.
  - Hay 5 avisos nuevos en la campana, con ícono y tono propios.
  - Precio: se cobra el del día con el descuento de recurrente. Si sube más del tope (10 %), ese producto espera la confirmación de la persona.
  - Cobros fallidos: 3 intentos, cada 2 días; luego el pedido se cancela y el pedido recurrente se pausa. Todo esto lo hace kadesh-back con un cron diario.
  - Detrás de `NEXT_PUBLIC_STORE_SUBSCRIPTIONS_ENABLED` (con `STORE_SUBSCRIPTIONS_ENABLED` en kadesh-back). Las sugerencias de la ficha de la mascota solo dependen de la tienda.
- Archivos: src/components/store/subscriptions/ (nueva), src/components/pets/PetDetail.tsx, src/components/profile/shell/profileNav.ts, src/app/(cuenta)/perfil/page.tsx, src/components/store/{ProductBuyBox.tsx,cart/CartPage.tsx,cart/cartStore.ts,orders/OrderDetail.tsx,fields.ts,types.ts,queries.ts,index.ts,README.md}, src/components/notifications/{constants.ts,inbox.ts,NotificationList.tsx}, src/core/routes.ts, CLAUDE.md
- GraphQL: nuevas `MyStoreSubscriptions`, `MyStoreSubscription`, `StoreSubscriptionTerms`, `StoreSubscriptionQuote`, `StoreSubscriptionProducts`, `MyPetsForStore`, `StartStoreSubscriptionSetup`, `CreateMyStoreSubscription`, `UpdateMyStoreSubscription`, `PauseMyStoreSubscription`, `ResumeMyStoreSubscription`, `SkipMyStoreSubscriptionCycle`, `CancelMyStoreSubscription`, `AcceptMyStoreSubscriptionPrices`, `UpdateMyStoreSubscriptionPaymentMethod`. Modificadas: `StoreCartQuote` (`subscriptionDiscountCents`), `MyStoreOrders` (`subscriptionId`), `MyStoreOrder` (`subscriptionDiscountCents`, `subscription`).
- Móvil: [prompt](../mobile-sync/2026-11-27-pedidos-recurrentes.md)

## 2026-11-26 · fix(seo): fichas de animal sin noindex por fallas del back, login con canonical y sitemap limpio
- Rama: fix/seo-indexing
- Qué cambió y por qué: Search Console marcó 144 duplicadas, 84 noindex, 2 bloqueadas y 1 error 5xx en pet.kadesh.com.mx.
  - Fichas de animal: `fetchAnimalForShare` devolvía `null` igual si el animal no existía que si el back fallaba, y la ficha respondía 200 «Animal no encontrado» con `noindex, nofollow`; si Googlebot pasaba en ese momento, sacaba del índice un reporte vivo. Ahora una falla del back lanza `AnimalUnavailableError` (la página responde 5xx y Google reintenta) y solo un animal que no existe da 404 real. Las imágenes (`/og`, historia del cartel) usan `fetchAnimalForShareOrNull` y caen a la imagen genérica.
  - `/auth/login`: `noindex, follow` y un solo canonical (`/auth/login`), para las 144 variantes `?redirect=…`. Sale del sitemap. No se bloquea en robots.txt, para que Google vea el noindex.
  - Sitemap de eventos: solo los que no han terminado (ventana de 10 min); los pasados llevan noindex y Search Console los marcaba.
  - Blog: la sección de categorías ya no enlaza a `?category=undefined` (omite categorías sin `url` y codifica el valor), y el índice ignora ese valor.
- Archivos: src/components/animals/server.ts, src/app/animales/[slug]/layout.tsx, src/app/animales/[slug]/og/route.tsx, src/app/cartel/[slug]/historia/route.tsx, src/app/auth/login/layout.tsx, src/app/sitemap.ts, src/components/events/server.ts, src/components/blog/CategorySection.tsx, src/components/blog/BlogIndexClient.tsx
- GraphQL: ninguna
- Móvil: no aplica (SEO, metadata y sitemap)

## 2026-11-25 · fix: header de escritorio sin «Mi perfil» repetido
- Rama: feat/header-desktop
- Qué cambió y por qué: con sesión, «Mi perfil» salía como enlace del menú y otra vez en el menú del avatar.
  - Se quita el enlace del menú; «Mi perfil» queda solo en el menú del avatar.
  - El header se divide en dos grupos, secciones y herramientas (carrito, «Dame una patita», tamaño de letra, tema, campana, cuenta), separados por una línea delgada.
  - El menú del avatar muestra arriba el nombre y el correo de la cuenta y separa «Cerrar sesión». El botón del avatar ahora tiene `aria-haspopup`, `aria-expanded` y nombre accesible.
  - La pastilla «Dame una patita» usa el mismo color que los enlaces; en azul Kadesh desaparecía sobre los encabezados azules (Contacto).
- Archivos: src/components/layout/Navigation.tsx
- GraphQL: ninguna
- Móvil: no aplica (estilos exclusivos del header de escritorio)

## 2026-11-25 · feat: «Dame una patita», donaciones propias con muro y top de donantes
- Rama: feat/donations-patita
- Qué cambió y por qué: el enlace externo de donación pasa a ser un formulario propio con la marca de Kadesh, inspirado en los botones de «invítame un café».
  - Se donan patitas de $25 (1, 3, 5 u otra cantidad), con nombre, mensaje y la opción de donar como anónimo, y se paga con tarjeta (Stripe Elements en azul Kadesh) sin salir de la página.
  - Quien dona aparece en el «Muro de patitas» y en «Quienes nos dieron una patita» (top por patitas, este mes y de siempre), en `/donaciones#muro`. La portada muestra los últimos 3 mensajes.
  - Lugares: header (escritorio y menú móvil), tira que se puede cerrar al final de la ficha de animal, paso de gracias al cerrar un caso con hogar cuando Kadesh ayudó, barra lateral de veterinaria, evento e índice del blog, línea al final de cada post, portada, `/donaciones`, la página vieja `/landing` y el enlace «Muro de patitas» en el pie.
  - No invasivo: nunca abre sola, a lo más un llamado por página además del header, y Stripe.js y el formulario se descargan solo al abrirlo.
  - Las patitas no son huellitas: ningún identificador lleva `paw`, el top no usa podio ni niveles y no se enlaza con `/ranking`.
  - Con `NEXT_PUBLIC_DONATIONS_ENABLED` apagado todo sigue abriendo el Payment Link viejo.
  - El formulario es corto, como el de «invítame un café»: modal angosto, cuatro opciones del mismo tamaño (1, 3, 5 y «Otra» para escribir la cantidad, cada una con su precio), nombre con «No mostrar mi nombre» (que quita el campo), correo solo sin sesión y mensaje opcional. El contador del mensaje solo aparece cerca del límite. Para eso, `Sheet` ahora acepta `size="md"` e `icon`.
  - La tira de la ficha de animal lleva título («Apoya a Kadesh Pet con una donación») y una línea que explica para qué es, en lugar de una sola frase que no decía que era una donación.
  - Sección «Dame una patita» (`DonationSection`) en `/conocenos`, antes del formulario de contacto, y al final de `/contacto`. Es estática (sin consulta) y suma los orígenes `about` y `contact` en el front y en `DONATION_SOURCES` de kadesh-back.
  - El muro es una página aparte, `/donaciones/muro` («Muro de patitas»): podio de los 3 primeros y lista hasta el 10 (este mes y de siempre), mensajes en columnas, «¿En qué se usan las patitas?», cómo funciona, preguntas frecuentes y llamado final. `/donaciones` y la portada muestran solo una vista previa con enlace. El regreso de 3-D Secure y los correos llevan a esa página. El JSON-LD de `/donaciones` pasó del layout a la página para que el muro no lo herede.
  - Quien dona elige cómo aparecer: con su nombre, «Anónimo» o «No aparecer» (`hideFromWall` en kadesh-back: no sale en el muro ni en el top, cuenta en el total y el mensaje solo lo lee el equipo).
  - Al pagar (y al volver de 3-D Secure) el front llama a `settleDonation`, que confirma el pago con Stripe en el back sin esperar el webhook, igual que `settleStoreCardPayment` de la tienda. Localmente, sin `stripe listen`, las donaciones se quedaban en `pending`.
  - Todos los montos dicen «MXN» (`formatDonationAmount` → «$75 MXN»; en kadesh-back, `formatDonationMoney` de los correos y del aviso), y el formulario aclara que el cobro es en pesos mexicanos.
  - El muro sale solo cuando hay algo que mostrar: la página `/donaciones/muro`, la vista previa de `/donaciones` y de la portada y su entrada en el sitemap aparecen desde 5 donaciones pagadas con mensaje visible (`WALL_MIN_MESSAGES`, campo nuevo `donationSummary.wallMessages`). Antes, `/donaciones/muro` redirige a `/donaciones`. El podio aparece desde 3 personas con nombre (`PODIUM_MIN_NAMED`); con menos, el top del periodo es una lista simple, y sin 3 nombres de siempre el top no se muestra. El pie, la sección de Conócenos/Contacto, la pantalla de gracias, el regreso de 3-D Secure y los correos ya no enlazan al muro, sino a `/donaciones`.
  - Botón «Dame una patita» en el pie, debajo de las redes (`source: footer`), sin partir el texto en dos líneas.
  - `DonationIcon` es una patita de contorno (cuatro dedos redondos y cojín redondeado), con el mismo trazo que Hugeicons; se lee bien desde 14 px.
  - `getStripe()` (`src/utils/stripe.ts`) carga Stripe.js de forma perezosa y ahora también lo usa la tienda.
- Archivos: src/app/conocenos/page.tsx, src/app/contacto/page.tsx, src/app/donaciones/muro/page.tsx, src/app/donaciones/layout.tsx, src/app/sitemap.ts, src/components/donations/** (checkout/DonationProvider, checkout/DonationSheet, checkout/DonationPayStep, DonateTrigger, DonationCallouts, DonationReturnNotice, wall/DonationWall, wall/DonorTop, queries, server, types, constants, DonationsPage, index, README), src/components/shared/icons/DonationIcon.tsx, src/components/shared/Sheet.tsx, src/utils/stripe.ts, src/app/ClientProviders.tsx, src/app/donaciones/page.tsx, src/app/page.tsx, src/components/home/DonationsSection.tsx, src/components/landing/Donate.tsx, src/components/layout/Navigation.tsx, src/components/layout/Footer.tsx, src/app/animales/[slug]/page.tsx, src/components/animals/detail/CloseCaseModal.tsx, src/components/animals/detail/CloseCaseBanner.tsx, src/app/veterinarias/[slug]/VeterinaryDetailClient.tsx, src/components/blog/BlogSidebar.tsx, src/components/blog/BlogIndexClient.tsx, src/components/blog/post/BlogPostDetail.tsx, src/components/events/EventDetail.tsx, src/components/store/checkout/StripePayStep.tsx, src/core/routes.ts, CLAUDE.md
- GraphQL: nuevas `startDonation` (mutación, con `hideFromWall`), `settleDonation(donationId)`, `donationWall`, `donorRanking` y `donationSummary` (consultas públicas); en kadesh-back, lista `Donation`, webhook `payment_intent.*` / `charge.refunded` con `metadata.kind = "donation"`, límite `donation_ip` y `DONATIONS_ENABLED`.
- Móvil: [prompt](../mobile-sync/2026-11-25-dame-una-patita.md)

## 2026-11-24 · fix: el build fallaba por importar código `server-only` desde `/perfil`
- Rama: feat/pet-ads
- Qué cambió y por qué: `/perfil` (componente cliente) importa `MyOrdersSection` y `MyWishlistSection` del barrel `kadesh/components/store`, que también reexportaba `StoreListingPage`. Desde que `StoreListingPage` envuelve el listado en `WithAds` (que lee `ads/server.ts` con `import 'server-only'`), webpack metía ese módulo en el bundle cliente y `next build` fallaba. Se quita la reexportación de `StoreListingPage`/`loadStoreListing` del barrel; su único consumidor, `app/tienda/page.tsx`, ya lo importaba directo del archivo.
- Archivos: src/components/store/index.ts
- GraphQL: ninguna
- Móvil: no aplica (arreglo de empaquetado de Next.js, sin cambio de comportamiento)

## 2026-11-24 · feat: redes sociales de Kadesh Pet en el footer, Conócenos y Contacto
- Rama: develop
- Qué cambió y por qué: las redes oficiales (Facebook, Instagram, LinkedIn y X) viven ahora en un solo lugar, `src/core/social.ts` (`KADESH_SOCIAL_LINKS`, `KADESH_SOCIAL_URLS`). El footer compartido (portada, Conócenos y el resto del sitio) muestra los cuatro íconos bajo el logo; Conócenos agrega «Síguenos en redes» con el usuario de cada red en el bloque «Únete a Nuestra Comunidad», y Contacto los muestra en «Otras formas de contactarnos» (el texto ya mencionaba las redes, pero no había enlaces). El `sameAs` del JSON-LD de la portada, Conócenos y Contacto usa la misma lista. Se corrige el Facebook viejo (`id=61576878181992` → `id=61594166402735`) y se quita `SOCIAL_LINKS` de `constants/constans.ts`; la página antigua `/landing` usa la lista nueva con íconos de Hugeicons.
- Archivos: src/core/social.ts, src/components/layout/Footer.tsx, src/app/conocenos/page.tsx, src/app/contacto/page.tsx, src/app/donaciones/muro/page.tsx, src/app/donaciones/layout.tsx, src/app/sitemap.ts, src/components/home/HomeJsonLd.tsx, src/components/landing/{Hero.tsx,Footer.tsx}, src/constants/constans.ts
- GraphQL: ninguna
- Móvil: no aplica (footer, Conócenos y Contacto son páginas web de marketing; la app las abre en el navegador)

## 2026-11-23 · fix: el cartel se imprime en A4 y la imagen para historias se guarda bien en el celular
- Rama: develop
- Qué cambió y por qué: (1) El cartel imprimía en carta (US Letter) y en México se usa A4: `@page` pasa a `A4` con margen de 9 mm, y la hoja se maqueta a 794 × 1123 px (proporción 210:297) para que la vista previa siga igual a lo impreso. (2) «Imagen para historias» descargaba con un enlace `blob:` y `download`; los navegadores dentro de apps (Facebook, Instagram, Messenger…) lo ignoran y abren `blob:https://…` como página, sin poder guardarla. Ahora en celular abre la hoja nativa de compartir con el archivo (en iOS es la que tiene «Guardar imagen» a la galería y deja mandarla directo a Instagram o WhatsApp). Si Safari rechaza la hoja porque pasó mucho tiempo desde el toque (dibujar la imagen tarda), el botón cambia a «Guardar imagen» y el segundo toque la abre al instante. En un navegador dentro de una app sin hoja de compartir, abre la URL real del PNG (no un `blob:`) con un aviso de mantenerla presionada. En computadora sigue la descarga directa.
- Archivos: src/app/cartel/[slug]/page.tsx, src/components/animals/poster/{PosterToolbar.tsx,fit.ts}
- GraphQL: ninguna
- Móvil: no aplica (la app abre el cartel en la web para imprimir y comparte la historia con `expo-sharing`, sin `blob:`)

## 2026-11-23 · fix: la tienda ya no muestra el aviso de enlace de afiliado
- Rama: feat/vet-detail-redesign
- Qué cambió y por qué: se quitan el aviso «Enlace de afiliado: si compras, Kadesh recibe una comisión…» del producto de Mercado Libre y la nota equivalente al pie del listado. Decisión de producto: no se le explica a quien compra. Se queda la etiqueta «En Mercado Libre», el precio aproximado con fecha y el `rel="sponsored"` del enlace (es para buscadores, no se ve).
- Archivos: src/components/store/{ProductBuyBox.tsx,StoreIndexClient.tsx,StoreListingPage.tsx,constants.ts,README.md}
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-23-tienda-sin-aviso-afiliado.md)

## 2026-11-23 · fix: la caja de la tienda solo muestra productos destacados
- Rama: feat/vet-detail-redesign
- Qué cambió y por qué: la caja «De la tienda Kadesh» (ficha de veterinaria y blog) ordenaba los destacados primero, pero si había menos de 3 completaba con cualquier producto. Ahora pide solo los marcados como «Destacado» en el admin (`featured: true`); sin destacados, la caja no aparece.
- Archivos: src/components/store/server.ts
- GraphQL: `StoreShowcase` manda además `featured: true` (filtro que `storeCatalog` ya aceptaba)
- Móvil: [prompt](../mobile-sync/2026-11-23-tienda-en-ficha-veterinaria.md) (actualizado: la consulta lleva `featured: true`)

## 2026-11-23 · feat: rediseño de la ficha de veterinaria
- Rama: feat/vet-detail-redesign
- Qué cambió y por qué: la ficha se veía básica y escondía información. Ahora tiene un encabezado con jerarquía (nombre grande, tipo y ciudad, estrellas, «Abierto ahora · Hoy 9:00–20:00», vistas y acciones), una columna principal en orden de lectura (Acerca de con la descripción que antes no se mostraba y las comodidades; Servicios con su descripción; Horario de la semana con hoy resaltado; Reseñas con promedio, reparto por estrellas y el formulario detrás de «Escribir una reseña»; ¿Es tu clínica?) y a la derecha una tarjeta con el mapa cerca (antes se veía todo el estado), la dirección y el contacto, seguida de la publicidad y la tienda. Las secciones vacías ya no ocupan cajas: un solo aviso dice qué falta y lleva a reclamar la ficha. La descripción automática de Google («Place located at…») no se muestra. En celular, una barra fija abajo con Reservar / Llamar / Cómo llegar; el botón de ayuda de WhatsApp sube para no taparla. El modal de reserva ahora se pinta en `<body>` para poder abrirse desde la barra.
- Archivos: src/app/veterinarias/[slug]/VeterinaryDetailClient.tsx, src/components/veterinaries/detail/ (nuevo: PlaceHeader, PlaceSections, PlaceMobileActions, SharePlaceButton, placeLinks, schedule, mapPlace), src/components/veterinaries/{PetPlaceContactCard,PetPlaceReviewsSection,PetPlaceDetailSkeleton,PetPlaceBookCta,PetPlaceBookingModal,PetPlaceLikeButton,VeterinariesMap}.tsx, src/components/store/StoreShowcase.tsx (se apila en columnas angostas), src/components/layout/KadeshHelpWhatsApp.tsx, src/app/globals.css, DESIGN.md
- GraphQL: ninguna (usa los campos que ya pedía `GET_PET_PLACE`)
- Móvil: no aplica (rediseño visual de la web; la app tiene su propia pantalla de veterinaria y no cambia ningún dato)

## 2026-11-23 · feat: contador de vistas en productos de la tienda y en veterinarias
- Rama: feat/page-views
- Qué cambió y por qué: la página de un producto y la de una veterinaria cuentan sus vistas y muestran «👁 N vistas» junto a las estrellas (producto) o junto a «Abierto/Cerrado» (veterinaria). Un componente compartido (`RecordedViews`) manda una sola mutación al abrir la página y pinta el total que devuelve el back; el número no está en la consulta del servidor, así que la página cacheada no depende de él. El back cuenta una vista por persona cada 30 min, no cuenta admins, bots ni al dueño de la veterinaria, y al público solo le devuelve el número desde 10 vistas. Sin número o con error, no se muestra nada.
- Archivos: src/components/shared/RecordedViews.tsx (nuevo), src/components/store/ProductDetail.tsx, src/app/veterinarias/[slug]/VeterinaryDetailClient.tsx
- GraphQL: `recordStoreProductView`, `recordPetPlaceView` (nuevas, mutaciones)
- Móvil: [prompt](../mobile-sync/2026-11-23-vistas-producto-y-veterinaria.md)

## 2026-11-23 · feat: productos de la tienda en la ficha de la veterinaria y en el blog
- Rama: develop
- Qué cambió y por qué: una caja discreta «De la tienda Kadesh» con 3 productos destacados (miniatura, nombre y precio) y «Ver tienda», para dar a conocer la tienda sin estorbar.
  - Ficha de veterinaria: al final de la columna derecha, como tarjeta. `page.tsx` ahora es de servidor, trae los productos y se los pasa a la ficha (que sigue en el cliente, movida a `VeterinaryDetailClient.tsx`).
  - Blog (índice y artículo): en la columna derecha, debajo de «Lo más leído» / «Artículos relacionados» y antes de la publicidad, con el estilo de esa columna (`variant="sidebar"`).
  - Una sola consulta (`fetchStoreShowcase`) con solo los campos que se pintan, la misma respuesta en caché para todas las páginas. Caché de 10 min (`STORE_SHOWCASE_REVALIDATE_SECONDS`): con 60 s, Next habría regenerado las páginas del blog cada minuto en vez de cada 10. No se consulta si `NEXT_PUBLIC_STORE_ENABLED` está apagado; sin productos o con la API caída, la caja no aparece.
- Archivos: src/app/veterinarias/[slug]/page.tsx (nuevo, servidor), src/app/veterinarias/[slug]/VeterinaryDetailClient.tsx (antes page.tsx), src/app/blog/page.tsx, src/app/blog/[url]/page.tsx, src/components/blog/{BlogSidebar.tsx,BlogIndexClient.tsx,post/BlogPostDetail.tsx,post/BlogPostPageClient.tsx}, src/components/store/StoreShowcase.tsx (nuevo), src/components/store/{server.ts,constants.ts,types.ts}
- GraphQL: `StoreShowcase` (nueva, sobre `storeCatalog` existente: `sort: featured`, `take: 3`)
- Móvil: [prompt](../mobile-sync/2026-11-23-tienda-en-ficha-veterinaria.md)

## 2026-11-23 · fix: el cartel en iPhone se veía con el texto enorme y sin foto
- Rama: develop
- Qué cambió y por qué: el cartel se reducía con CSS `zoom`, pero Safari en iOS no aplica `zoom` a las medidas en `rem` (tamaños de letra, paddings y QR de Tailwind). La caja de la hoja se encogía y el texto no: el título se salía y la foto se quedaba sin alto. En el modo responsive de Chrome se veía bien porque Chrome sí escala los `rem`. Ahora se reduce con `transform: scale` y el alto del contenedor se fija con el de la hoja escalada (en el script previo al pintado y en `PosterFit`, que también vuelve a medir si cambia el alto de la hoja). Al imprimir se quitan la escala y el alto.
- Archivos: src/components/animals/poster/fit.ts, src/components/animals/poster/PosterFit.tsx, src/app/cartel/[slug]/page.tsx
- GraphQL: ninguna
- Móvil: no aplica (cartel para imprimir de la web; la app lo abre en el navegador)

## 2026-11-23 · fix: la tienda ordenada no se indexa; «Reportes recientes» al ancho del mapa
- Rama: feat/pet-store
- Qué cambió y por qué (novena prueba en Chrome):
  - `/tienda?orden=…` seguía indexable y con su `CollectionPage`. Ahora cualquier vista distinta de `/tienda` limpia (filtro u otro orden) es noindex y no lleva JSON-LD (`isStoreVariantView`).
  - «Reportes recientes» en `/animales` no se alineaba con el mapa a 1440: ahora va a todo el ancho con el mismo margen que el panel lateral (`px-5`) y una línea arriba.
- Archivos: src/components/store/searchParams.ts, src/components/store/store-seo.ts, src/app/tienda/page.tsx, src/components/animals/AnimalsRecentReports.tsx
- GraphQL: ninguna
- Móvil: no aplica (SEO y diseño de la web)

## 2026-11-23 · docs: prompts de móvil para huellitas, perfil público y ranking
- Rama: feat/pet-store
- Qué cambió y por qué: los prompts de huellitas y perfil público se escribieron antes del ranking rediseñado, los colores por nivel, la lista de niveles y las huellitas de la tienda. Se reescribieron con lo que hay hoy en la web y se separó el ranking en su propio prompt. Orden: 1) huellitas y sistema visual de niveles (colores, íconos, foto con insignia, lista de niveles), 2) perfil público, autor y ajustes, 3) ranking «Quién apoya más» y su sección de portada.
- Archivos: docs/mobile-sync/{2026-11-17-huellitas-perfil.md,2026-11-18-perfil-publico.md,2026-11-18-ranking-quien-apoya-mas.md (nuevo),README.md}
- GraphQL: ninguna
- Móvil: no aplica (son los prompts para la app)

## 2026-11-23 · feat: envío y devoluciones en la página y el JSON-LD de cada producto
- Rama: feat/pet-store
- Qué cambió y por qué: Google recomienda que la oferta de un producto diga cuánto cuesta el envío y cuál es la política de devoluciones. Regla de la tienda: solo defectuosos, dañados o equivocados, avisar en 5 días, el envío de regreso lo paga quien compra. La oferta del JSON-LD lleva `shippingDetails` (tarifa fija, o 0 si el precio llega al envío gratis; México) y `hasMerchantReturnPolicy` (5 días, por paquetería, el cliente paga el regreso). Lo mismo se ve debajo del botón de compra en los productos que vende Kadesh, porque Google pide que coincida con lo visible.
- Archivos: src/components/store/ProductDetail.tsx, src/components/store/store-seo.ts, src/components/store/server.ts, src/components/store/types.ts
- GraphQL: `StoreCatalogProduct` pide `shippingFlatCents`, `freeShippingMinCents` y `returnDays` (nuevos en kadesh-back: desplegar el back primero o la página del producto da 404)
- Móvil: no aplica (la app puede mostrar la misma línea con esos campos cuando quieras)

## 2026-11-23 · feat: SEO de la tienda y de las fichas de animales
- Rama: feat/pet-store
- Qué cambió y por qué (revisión de SEO y GEO de tienda, blog y animales):
  - **Sitemap**: no tenía la tienda. Ahora lleva `/tienda` y cada producto a la venta, solo con la tienda abierta y con productos (cerrada responde 404). `fetchStoreProductsForSitemap` pide solo el `slug`, 48 por petición.
  - **Imagen de producto**: nueva ruta `/tienda/<slug>/og` que sirve la portada vigente (las fotos subidas caducan en 1 h), con tope de 8 MB, igual que `/blog/<url>/og`. La usan `og:image`, la tarjeta de Twitter y el JSON-LD.
  - **JSON-LD del producto**: suma `image` y migas (Inicio › Tienda › producto). Un producto de Mercado Libre sin reseñas lleva solo las migas, porque Google marca error en un `Product` sin oferta ni estrellas.
  - **`/tienda`**: `CollectionPage` con la lista de los productos de la primera página y migas, solo sin filtros (las vistas filtradas son noindex).
  - **`/animales/<slug>/editar`**: ahora es noindex.
  - **Ficha de animal con `<h1>` en el HTML**: la ficha se carga en el navegador y el HTML del servidor no traía encabezado principal. El layout pasa el nombre (`AnimalServerTitle`) y el estado de carga lo pinta como `<h1>` en vez del bloque gris. Ya cargada, la ficha pinta su propio `<h1>`: nunca hay dos.
  - **Enlaces a fichas en `/animales`**: el mapa y su lista son de navegador, así que el HTML no enlazaba ninguna ficha. Debajo del mapa va «Reportes recientes» pintado en el servidor, con la misma petición y caché (10 min) que la portada.
  - **Fecha de las fichas en el sitemap**: era la de creación. Ahora es el último registro del caso (`lastActivityAt`).
  - El blog ya estaba bien.
- Archivos: src/app/sitemap.ts, src/app/tienda/page.tsx, src/app/tienda/[slug]/og/route.ts, src/app/animales/page.tsx, src/app/animales/[slug]/layout.tsx, src/app/animales/[slug]/page.tsx, src/app/animales/[slug]/editar/layout.tsx, src/components/animals/AnimalsRecentReports.tsx, src/components/animals/detail/ServerTitle.tsx, src/components/animals/server.ts, src/components/store/store-seo.ts, src/components/store/server.ts, src/core/routes.ts
- GraphQL: `StoreCatalogSitemap` (nueva, usa `storeCatalog` con `items { slug }`); `AnimalsForSitemap` pide además `lastActivityAt`
- Móvil: no aplica (SEO de la web)

## 2026-11-21 · fix: panel — margen de enfoque a 1024 px o más
- Rama: feat/pet-store
- Qué cambió y por qué: a 1440 la barra del panel está despegada del borde (`lg:top-3`) y termina en 66 px, pero el margen de 4.5rem dejaba lo enfocado en 61 px: 5 px tapados (botón de la foto, «Ver mi perfil», mapa de «Alertas de zona», avisos del Inicio). Desde `lg`, el margen suma esa separación y un poco de aire (`calc(4.5rem + 0.75rem + 0.5rem)`).
- Archivos: src/app/globals.css
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del navegador)

## 2026-11-21 · fix: panel — los campos enfocados no quedan bajo la barra superior
- Rama: feat/pet-store
- Qué cambió y por qué: al quitar el `scroll-padding-top` del panel (para que la barra no hiciera saltar la página), un campo que se enfocaba subiendo con Shift+Tab quedaba medio tapado por la barra sticky (por ejemplo, la foto en «Datos del perfil»). Ahora los elementos enfocables del contenido (`#app-content`) llevan `scroll-margin-top: 4.5rem`. La barra no lo lleva, así que sus botones siguen sin mover la página.
- Archivos: src/app/globals.css
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del navegador)

## 2026-11-21 · fix: el foco no sale del menú móvil; sin saltos al cerrar el aviso de publicidad ni con Tab en el panel
- Rama: feat/pet-store
- Qué cambió y por qué (quinta prueba en Chrome):
  - **Menú móvil**: con Tab, el foco salía del menú abierto hacia la página de atrás, y el navegador la desplazaba. Ahora el foco da la vuelta dentro del menú (después de lo último vuelve a lo primero, y al revés con Shift+Tab). El menú es `role="dialog"` con `aria-modal`.
  - **«¿Por qué ves publicidad?»**: a veces saltaba al cerrarlo tocando fuera. Ahora todas las formas de cerrar (X, Esc y clic fuera) pasan por un mismo camino: primero regresa el foco al «?» sin desplazar y luego cierra. Si algo aún movió la página, se regresa a donde estaba.
  - **Panel (perfil)**: llegar con Shift+Tab al botón «Abrir menú» subía la página. Los 72 px de `scroll-padding-top` del sitio hacían creer al navegador que la barra sticky tapaba el botón. En el panel ese margen ahora es 0.
- Archivos: src/components/layout/Navigation.tsx, src/components/shared/AdInfoButton.tsx, src/app/globals.css
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del navegador)

## 2026-11-21 · fix: anillo de foco visible dentro del menú móvil
- Rama: feat/pet-store
- Qué cambió y por qué: en tema claro, el anillo de foco (azul kadesh) era del mismo color que el fondo del menú móvil y no se veía en la X ni en los botones. Dentro de `#menu-movil` el anillo ahora es blanco.
- Archivos: src/app/globals.css
- GraphQL: ninguna
- Móvil: no aplica (estilo web)

## 2026-11-21 · fix: menús y aviso de publicidad sin saltos al cerrar, foco dentro del menú móvil
- Rama: feat/pet-store
- Qué cambió y por qué (tercera prueba en Chrome):
  - **Menú lateral del perfil**: al cerrarlo, la página saltaba (de 500 a 69). El foco regresaba al botón «Abrir menú» de la barra fija y el navegador desplazaba hasta él. Ahora regresa con `preventScroll`. El botón dice «Cerrar menú» mientras el menú está abierto.
  - **«¿Por qué ves publicidad?»**: es un `<dialog>` nativo que dejaba desplazar el fondo con la rueda. Ahora bloquea el fondo (`useBodyScrollLock`). Al cerrarlo, el navegador devolvía el foco al «?» de la columna fija y la página saltaba arriba; ahora vuelve a donde estaba.
  - **Menú hamburguesa**: al abrirlo, el foco entra al menú (botón «Cerrar menú», antes solo «×»). Esc lo cierra y el foco vuelve a la hamburguesa sin mover la página.
- Archivos: src/components/app-shell/{AppShell.tsx,AppTopBar.tsx}, src/components/shared/AdInfoButton.tsx, src/components/layout/Navigation.tsx
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del navegador)

## 2026-11-21 · fix: el fondo no se mueve con un menú o modal abierto; mapa de Inicio sin error de hidratación
- Rama: feat/pet-store
- Qué cambió y por qué (segunda prueba del catálogo en Chrome):
  - **Bloqueo del fondo**: menús y modales bloquean el scroll con `body.style.overflow = "hidden"`, pero quien hace scroll es el viewport (toma el overflow de `html`), así que la página de atrás seguía moviéndose (menú del perfil, hamburguesa, etc.). Una regla en `globals.css` bloquea `html` mientras el body tenga ese estilo. Sirve para todos los que ya lo hacen así.
  - **Menú hamburguesa**: ahora bloquea el fondo (`useBodyScrollLock`), tiene `aria-expanded`, `aria-controls` y la etiqueta «Abrir menú» / «Cerrar menú».
  - **Mapa de «Reportes recientes» en Inicio**: la clase del tema (claro u oscuro) se ponía en el HTML del servidor, que no conoce el tema, y en modo oscuro no coincidía con el navegador (error de hidratación). Ahora se pone en un efecto.
  - **Tienda**:
    - El buscador sigue a «Atrás» y «Adelante» (antes la lista volvía, pero el texto se quedaba).
    - El botón de Mercado Libre dice «Mercado Libre» hasta pantallas anchas (`lg`), para que no se parta a 768.
- Archivos: src/app/globals.css, src/components/layout/Navigation.tsx, src/components/home/RecentReportsMiniMap.tsx, src/components/store/{StoreIndexClient.tsx,cart/CardCartButton.tsx}
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del navegador)

## 2026-11-21 · fix: tienda — columnas fijas al bajar, «Atrás» entre filtros y detalles del catálogo
- Rama: feat/pet-store
- Qué cambió y por qué (prueba del catálogo nuevo en Chrome):
  - **Columnas fijas**: ni los filtros ni «Los más vendidos» se quedaban a la vista al bajar. El `body` tenía `overflow-x: hidden`, que lo vuelve contenedor de scroll y rompe `position: sticky` en todo el sitio. Ahora usa `overflow-x: clip`, que recorta igual sin ese efecto. Arregla también la columna del blog. El panel ya lo tenía resuelto.
  - **«Atrás»**: cada filtro agrega una entrada al historial (`router.push`), así que «Atrás» regresa al filtro anterior en vez de salir de la tienda.
  - **Teclado**: la tarjeta marca el foco cuando lo tiene su nombre. «Quién vende» y «Marca» son una sola parada de Tab y se recorren con las flechas, como radios nativos.
  - **Móvil**:
    - «Quitar filtros» visible con el panel cerrado.
    - El encabezado es más bajo, sin el párrafo de introducción.
    - El botón de Mercado Libre dice «Mercado Libre» en una línea.
  - **Agotado**: la tarjeta muestra un botón «Agotado» deshabilitado, así que no queda el hueco.
  - **Entre 768 y 1279 px**: «Los más vendidos» y la publicidad van lado a lado debajo de los productos.
- Archivos: src/app/globals.css, src/components/store/{StoreIndexClient.tsx,StoreListingPage.tsx,ProductCard.tsx,cart/CardCartButton.tsx}
- GraphQL: ninguna
- Móvil: no aplica (son ajustes del acomodo web; en la app no hay columnas fijas ni historial del navegador)

## 2026-11-20 · feat: tienda — catálogo en tres columnas con «Los más vendidos» y publicidad
- Rama: feat/pet-store
- Qué cambió y por qué: el catálogo dejaba mucho espacio vacío a la derecha y los filtros ocupaban una franja arriba. Ahora, en escritorio:
  - **Izquierda**: buscador y filtros en una columna fija al bajar (categorías con subcategorías y conteos, «Solo en oferta», quién vende y marca, «Quitar filtros»). En el celular quedan detrás de un botón «Filtros (n)».
  - **Centro**: productos con «Ordenar» arriba. Tres columnas, o dos entre 1280 y 1360 px.
  - **Derecha** (desde 1280 px; antes va debajo de los productos): «Los más vendidos» (productos con al menos una venta, del más vendido al menos; antes de tener 3 se muestra «Lo más nuevo») y el bloque de publicidad (`AdSlot` con `NEXT_PUBLIC_ADSENSE_SLOT_STORE`, o el del blog si falta; si AdSense no llena, sale un anuncio propio).
  - El encabezado es más bajo, con el texto a la derecha del título.
  - Los destacados ya no llevan el borde amarillo: solo la etiqueta «Destacado».
- Archivos: src/components/store/{StoreIndexClient.tsx,StoreListingPage.tsx,StoreAside.tsx,ProductCard.tsx,StoreStars.tsx,server.ts,types.ts,constants.ts}, src/app/tienda/page.tsx, src/core/ads.ts
- GraphQL: `storeCatalog` acepta `soldOnly` (back). Consultas: una más por carga de `/tienda` en el servidor (5 productos, en caché 1 min; dos si todavía no hay 3 vendidos). Si el back aún no tiene `soldOnly`, la caja muestra «Lo más nuevo».
- Móvil: no aplica (acomodo de escritorio; en la app la lista es de una columna. `soldOnly` queda disponible si se quiere una sección de más vendidos)

## 2026-11-20 · fix: cartel — «Imagen para historias» avisa que se está descargando
- Rama: feat/pet-store
- Qué cambió y por qué: el botón era un `<a download>` y la imagen (PNG de ~1.7 MB que se dibuja en el servidor) tarda unos 3 s; mientras tanto no pasaba nada en pantalla y la gente volvía a tocar. Ahora el botón pide la imagen él mismo: muestra «Preparando imagen…» con un icono girando (queda deshabilitado para no repetir la descarga), al terminar guarda el archivo, cambia a «Imagen descargada» por 2.5 s y sale un aviso con dónde buscarla. Si falla, aviso de error y el botón vuelve a su estado normal. Misma petición que antes (una por toque).
- Archivos: src/components/animals/poster/PosterToolbar.tsx
- GraphQL: ninguna
- Móvil: no aplica (la app baja la imagen con `expo-file-system` y abre la hoja nativa de compartir; su propio indicador va en su flujo)

## 2026-11-20 · fix: cartel — en el celular se ve la hoja completa a escala
- Rama: feat/pet-store
- Qué cambió y por qué: en pantallas angostas el cartel (`/cartel/{slug}`) mantenía la proporción de la hoja pero con letras de tamaño de celular: en vertical la foto desaparecía y en horizontal el texto y el pie con QR quedaban cortados. Ahora el cartel se maqueta siempre al tamaño real de la hoja carta (816 px vertical, 1056 px horizontal, tipografía fija sin `sm:` ni `vw`) y `PosterFit` lo reduce con `zoom` al ancho disponible: en el celular se ve la hoja completa en miniatura, igual que saldrá impresa. Un script en línea aplica la escala antes del primer pintado (sin salto al hidratar) y un `ResizeObserver` la ajusta al girar o cambiar el tamaño. Al imprimir, el zoom vuelve a 1. En escritorio se ve igual que antes.
  - **Impresión horizontal en dos hojas**: con márgenes iguales, el área imprimible horizontal (10.3 × 7.8 in) no es 11:8.5, así que el cartel quedaba unos píxeles más alto que la hoja y Chrome mandaba el pie (QR y teléfono) a una segunda página. Al imprimir, el cartel ahora llena exactamente el área imprimible (`height: 100%`, sin proporción fija, `break-inside: avoid`). Pasaba también antes de este cambio.
- Archivos: src/app/cartel/[slug]/page.tsx, src/components/animals/poster/{PosterFit.tsx,fit.ts}
- GraphQL: ninguna
- Móvil: no aplica (la app abre esta página web del cartel en el navegador; el arreglo le llega solo)

## 2026-11-20 · fix: tienda — modales propios en vez de confirm(), enlace al pedido recién hecho
- Rama: feat/pet-store
- Qué cambió y por qué (tercera prueba en Chrome):
  - **Sin `confirm()` del navegador**: borrar tu reseña y cancelar tu pedido usan `ConfirmModal`. El diálogo nativo congelaba la pestaña.
  - `ConfirmModal` (versión del sitio público) ahora es un `alertdialog` con título y mensaje enlazados, Esc para cancelar y foco inicial en un botón, que regresa al cerrar.
  - **Checkout vacío tras recargar**: el enlace abre el pedido recién hecho (`&pedido=KP-…`), guardado en sessionStorage durante 1 h. Sin ese dato, lleva a la lista.
  - **Aviso de Apollo sobre `onCompleted`**: la bandeja de la campana calcula «hay más» a partir de los datos en vez de usar `onCompleted`.
- Archivos: src/components/shared/ConfirmModal.tsx, src/components/store/{ProductReviews.tsx,orders/OrderDetail.tsx,checkout/CheckoutPage.tsx,constants.ts}, src/components/notifications/hooks/useNotificationInbox.ts
- GraphQL: ninguna
- Móvil: no aplica (la app ya usa diálogos nativos de la plataforma, que no bloquean; el enlace al pedido ya está en el punto 13 del prompt del día)

## 2026-11-20 · fix: tienda — las estrellas de la ficha siguen a la reseña nueva
- Rama: feat/pet-store
- Qué cambió y por qué: al publicar una reseña, la lista se actualizaba pero las estrellas de arriba de la ficha seguían como en la página en caché («Sin reseñas todavía») hasta 2 min. Ahora la sección de reseñas publica las estrellas que respondió el back (al iniciar sesión o reseñar) y el encabezado las sigue, sin petición extra.
- Archivos: src/components/store/{LiveStoreStars.tsx,ProductDetail.tsx,ProductReviews.tsx}
- GraphQL: ninguna
- Móvil: no aplica (la app pinta encabezado y reseñas desde el mismo estado; ya cubierto en el punto 5 del prompt del día)

## 2026-11-20 · fix: tienda — segunda prueba en Chrome
- Rama: feat/pet-store
- Qué cambió y por qué:
  - **Producto agotado desde la tarjeta**: el catálogo viene de caché (hasta 1 min), así que la tarjeta decía «Agregar al carrito» de algo ya agotado; salía «Agregado» y luego el carrito lo quitaba. Ahora, al tocar, la tarjeta pregunta al back por esa línea (`storeCartQuote`, una petición por clic) y, si se agotó, dice «Se acaba de agotar» y queda en «Agotado».
  - **Clics muy seguidos en «+» y «−»** del carrito ya cuentan todos: suman sobre lo guardado (`cart.step`), no sobre lo último que se pintó.
  - **«Mandar comprobante» sale verde**: el botón traía el azul de la clase base y ganaba.
  - **Avisos en tipo oración**: Sileo inyecta su CSS después del nuestro; la regla ahora tiene más especificidad. «Cerrar sesión» e «Iniciar sesión» sin mayúscula de más.
  - **Historial del pedido**: la hora vuelve a terminar en «a.m.» / «p.m.» (solo se quita el punto dentro de una frase).
  - **Tarjeta rechazada**: el aviso se borra al cambiar los datos de la tarjeta.
  - **Checkout vacío** (recargar justo después de pagar): enlace a «Mis pedidos».
  - **Consola**: el `AbortError` de las consultas que Apollo cancela al salir de una página se marca como manejado; `credentials` solo en el enlace de subida (Apollo avisaba).
- Archivos: src/components/store/{cart/CardCartButton.tsx,cart/CartPage.tsx,cart/cartStore.ts,checkout/CheckoutPage.tsx,checkout/StripePayStep.tsx,orders/OrderDetail.tsx}, src/app/globals.css, src/components/layout/Navigation.tsx, src/app/auth/login/page.tsx, src/providers/apollo-client.ts, src/utils/activity/useClientErrorListener.ts
- GraphQL: ninguna nueva (la tarjeta reutiliza `storeCartQuote`). En el back, un cupón de primera compra ya no se acepta si la persona tiene otro pedido sin pagar con ese cupón.
- Móvil: [prompt](../mobile-sync/2026-11-20-tienda-sin-doble-cobro.md) (puntos 10 a 13)

## 2026-11-20 · feat: tienda — mandar el comprobante de la transferencia por WhatsApp
- Rama: feat/pet-store
- Qué cambió y por qué: los comprobantes se reciben por WhatsApp y un admin confirma el pago. En el pedido con transferencia, el botón principal es «Mandar comprobante»: abre WhatsApp con el número de la tienda (`StoreSettings.supportWhatsapp`) y un mensaje ya escrito con folio, total, concepto, a nombre de quién y los productos; la persona solo adjunta la foto. Subirlo en la página queda como «Prefiero subirlo aquí». Sin número configurado se ve como antes. Los correos de transferencia (pedido apartado y comprobante rechazado) llevan el mismo botón. En Operaciones, «El dinero llegó: confirmar pago» sale también en pedidos sin comprobante subido.
- Archivos: src/components/store/orders/OrderDetail.tsx
- GraphQL: ninguna (usa `supportWhatsapp` del detalle del pedido)
- Móvil: [prompt](../mobile-sync/2026-11-20-tienda-sin-doble-cobro.md) (punto 9)

## 2026-11-20 · fix: tienda — sin doble cobro, carrito y checkout que no pierden clics, datos frescos
- Rama: feat/pet-store
- Qué cambió y por qué (errores de la prueba en Chrome):
  - **Doble cobro**: varios clics casi a la vez en «Continuar al pago» creaban varios pedidos y el cobro caía en otro. Ahora el botón se bloquea en el mismo clic y cada intento manda `checkoutKey`: el back responde el mismo pedido y el mismo pago a cada repetición.
  - **Datos viejos**: catálogo y ficha se cachean 1 min (antes 10). Las estrellas y tu propia reseña llegan con la consulta de reseñas, así que se ven al recargar aunque la ficha esté en caché.
  - **Carrito**: «−» y «+» parten de lo que hay en el carrito, no de la última cotización: los clics rápidos ya no se pierden. El botón de la tarjeta no agrega más piezas que el stock («Ya tienes todas»).
  - **Checkout**: todos los campos con problema se marcan en rojo con su mensaje, y el primero recibe el foco. El navegador ya no bloquea el envío por su cuenta. El teléfono acepta «+52 443 123 4567». Cada campo tiene su etiqueta asociada.
  - **Al cerrar sesión** se vacía el carrito y su cupón.
  - Textos: los avisos ya no salen con Mayúsculas En Cada Palabra; sin doble punto en «5:23 p.m.».
- Archivos: src/components/store/{checkout/CheckoutPage.tsx,checkout/AddressFields.tsx,cart/CartPage.tsx,cart/CardCartButton.tsx,ProductReviews.tsx,orders/OrderDetail.tsx,queries.ts,fields.ts,types.ts,constants.ts}, src/app/tienda/{page.tsx,[slug]/page.tsx}, src/components/auth/hooks/useLogout.ts, src/app/globals.css
- GraphQL: `placeStoreOrder` acepta `checkoutKey`; `StoreCatalogItem.singleVariantMaxQuantity`; `storeCatalogReviews` trae `ratingAverage` y `ratingCount`
- Móvil: [prompt](../mobile-sync/2026-11-20-tienda-sin-doble-cobro.md)

## 2026-11-19 · fix: el pago con tarjeta se ve al instante; destacados y Mercado Libre en las tarjetas
- Rama: feat/pet-store
- Qué cambió y por qué:
  - **Pago con tarjeta**: tras pagar, el pedido podía seguir diciendo «sin pagar» hasta que llegara el aviso de Stripe al back (en local nunca llega sin `stripe listen`), y «Pagar» terminaba en un aviso de «ya estaba pagado». Ahora el back le pregunta a Stripe al abrir el pedido y lo marca pagado en ese momento; si aun así se pulsa «Pagar» sobre un pedido cobrado, se muestra como pagado sin aviso de error.
  - **Destacados**: etiqueta «Destacado» y borde ámbar en la tarjeta.
  - **Mercado Libre**: botón «Comprar en Mercado Libre» en la tarjeta, directo al enlace de afiliado (`rel="sponsored nofollow noopener"`, pestaña nueva).
- Archivos: src/components/store/{ProductCard.tsx,cart/CardCartButton.tsx,orders/OrderDetail.tsx}
- GraphQL: ninguna nueva (el back cambió por dentro `myStoreOrder` y `resumeStoreOrderPayment`)
- Móvil: [prompt](../mobile-sync/2026-11-19-tienda-agregar-desde-tarjeta.md) (actualizado)

## 2026-11-19 · feat: agregar al carrito desde la tarjeta y carrito en el menú móvil
- Rama: feat/pet-store
- Qué cambió y por qué:
  - **Tarjetas de producto** (catálogo, relacionados, lista de deseos): «Agregar al carrito» cuando el producto lo vende Kadesh, hay stock y tiene una sola opción; «Elegir opción» lleva a la ficha cuando tiene varias. Mercado Libre y agotados, sin botón. Agregar no hace ninguna petición.
  - **Menú en el celular**: el carrito con su globo sale junto a la campana (antes solo estaba en el menú de escritorio).
  - Comprobado: tipos, lint y `/tienda` en el servidor de desarrollo con los productos del seed (5 tarjetas con «Agregar al carrito», 3 con «Elegir opción»).
- Archivos: src/components/store/cart/CardCartButton.tsx (nuevo), src/components/store/{ProductCard.tsx,types.ts,fields.ts}, src/components/layout/Navigation.tsx
- GraphQL: `StoreCatalogItem` gana `variantsCount` y `singleVariantId` (en `StoreCatalog`, `StoreCatalogProduct` y `MyStoreWishlist`). El back debe publicarse antes.
- Móvil: [prompt](../mobile-sync/2026-11-19-tienda-agregar-desde-tarjeta.md)

## 2026-11-19 · feat: cupones en la tienda y huellitas por comprar y reseñar
- Rama: feat/pet-store-coupons
- Qué cambió y por qué:
  - **Cupón en el carrito y en el checkout**: «¿Tienes un cupón?» abre un campo; el servidor dice si aplica y cuánto descuenta. El resumen muestra la fila del cupón y el total ya descontado, con «Quitar».
  - Un código que no aplica muestra el motivo del servidor (venció, se agotó, no llega al mínimo…) y se borra del carrito, para no mandarlo en cada cotización.
  - **Comprar con cupón**: el checkout manda el código solo si la cotización lo aplicó. Si deja de aplicar justo al comprar (`COUPON_INVALID`), no se crea el pedido, se quita el cupón y se muestra el total sin él.
  - **El pedido muestra el cupón** que usó y lo que descontó.
  - **Huellitas**: «Comprar en la tienda de Kadesh» (10) y «Reseñar un producto que compraste» (5) en «Cómo se ganan» (perfil y `/ranking`) y en el historial. El enlace del pedido entregado ahora dice «Reseñar este producto y ganar huellitas».
  - Comprobado: tipos, lint, las 19 operaciones de la tienda contra el esquema del back, las operaciones reales de punta a punta contra una base de prueba (cotizar con cupón válido y con uno malo, comprar con cupón, cupón agotado, ver el pedido), y el resumen y el campo del cupón pintados en sus cuatro estados. No se probó en el navegador.
- Archivos: src/components/store/cart/CouponField.tsx (nuevo), src/components/store/cart/{cartStore.ts,useCartQuote.ts,CartSummary.tsx,CartPage.tsx}, src/components/store/checkout/CheckoutPage.tsx, src/components/store/orders/OrderDetail.tsx, src/components/store/{constants.ts,fields.ts,queries.ts,types.ts,README.md}, src/components/paws/constants.ts, docs/mobile-sync/2026-11-19-tienda-cupones-y-huellitas.md (nuevo), docs/mobile-sync/README.md
- GraphQL: modificadas `StoreCartQuote` (argumento `couponCode` y campos `couponCode`, `couponApplied`, `couponDiscountCents`, `couponMessage`), `PlaceStoreOrder` (`input.couponCode`, código `COUPON_INVALID`, los campos de cupón en `quote`) y `MyStoreOrder` (`couponCode`, `couponDiscountCents`). El back debe publicarse antes que este front.
- Móvil: [prompt](../mobile-sync/2026-11-19-tienda-cupones-y-huellitas.md)

## 2026-11-19 · feat: tienda con carrito, pago y pedidos
- Rama: feat/pet-store-checkout
- Qué cambió y por qué:
  - **Agregar al carrito** en la ficha de los productos que vende Kadesh (variante y cantidad). El carrito vive en el navegador y solo guarda qué y cuánto; el servidor pone precios, envío y total.
  - **`/tienda/carrito`**: líneas con cantidad, aviso cuando el servidor ajusta algo (se agotó, quedan menos) y «Te faltan $X para envío gratis».
  - **`/tienda/pagar`**: una página con datos, dirección (guardadas o nueva) y forma de pago. Sin cuenta, pide correo y contraseña y crea la cuenta con el pedido.
  - **Tarjeta** con el formulario de Stripe en la misma página; **transferencia** con datos bancarios y comprobante.
  - **Mi cuenta → Pedidos**: lista y detalle con lo que falta (pagar, subir comprobante), paquetes con guía, productos, dirección, línea de tiempo, cancelar y ayuda por WhatsApp.
  - Carrito en el menú con el número de piezas (solo con `NEXT_PUBLIC_STORE_ENABLED`).
  - Comprobado: tipos, lint, las 19 operaciones contra el esquema del back, las operaciones reales ejecutadas de punta a punta contra una base de prueba (cotizar, comprar con y sin cuenta, mis pedidos, reanudar pago), y `/tienda/carrito` y `/tienda/pagar` respondiendo en el servidor de desarrollo. No se probó en el navegador un pago real con Stripe ni la subida del comprobante.
- Archivos: src/app/tienda/carrito/page.tsx (nuevo), src/app/tienda/pagar/page.tsx (nuevo), src/components/store/cart/{cartStore.ts,useCartQuote.ts,CartPage.tsx,CartSummary.tsx,CartLink.tsx} (nuevos), src/components/store/checkout/{CheckoutPage.tsx,AddressFields.tsx,StripePayStep.tsx} (nuevos), src/components/store/orders/{MyOrdersSection.tsx,OrderDetail.tsx} (nuevos), src/components/store/{ProductBuyBox.tsx,constants.ts,fields.ts,queries.ts,types.ts,index.ts,README.md}, src/core/routes.ts, src/components/layout/Navigation.tsx, src/components/profile/shell/profileNav.ts, src/app/(cuenta)/perfil/page.tsx
- GraphQL: nuevas `StoreCartQuote`, `MyStoreAddresses`, `PlaceStoreOrder`, `MyStoreOrders`, `MyStoreOrder`, `UploadStoreTransferProof`, `ResumeStoreOrderPayment` y `CancelMyStoreOrder`
- Móvil: [prompt](../mobile-sync/2026-11-19-tienda-carrito-y-pedidos.md)

## 2026-11-19 · feat: tienda de Kadesh Pet (catálogo, ficha, lista de deseos y reseñas)
- Rama: feat/pet-store
- Qué cambió y por qué:
  - **`/tienda`**: catálogo pintado por el servidor, con buscador, categorías en dos niveles, marca, «Quién vende», «En oferta», orden y «Ver más». Los filtros viven en la URL.
  - **`/tienda/<slug>`**: galería, precio, opciones, disponibilidad, descripción, reseñas y relacionados, con JSON-LD de producto.
  - **Dos tipos de producto**: «Vendido por Kadesh» (la compra en línea llega con el carrito; la ficha lo dice en vez de mostrar un botón que no hace nada) y «En Mercado Libre» (botón al enlace de afiliado con `rel="sponsored nofollow noopener"`, precio aproximado con su fecha y aviso de afiliado).
  - **Lista de deseos**: corazón en tarjetas y ficha, y vista «Lista de deseos» en Mi cuenta (`/perfil?tab=deseos`). Una sola consulta pinta todos los corazones.
  - **Reseñas**: todo producto empieza sin estrellas; solo cuentan las escritas aquí. Una por persona y producto, editable y borrable.
  - **Apagada por defecto**: sin `STORE_ENABLED` en el back, `/tienda` responde 404; sin `NEXT_PUBLIC_STORE_ENABLED` aquí, no sale en el menú ni en Mi cuenta.
  - Comprobado: tipos, lint, las 11 operaciones contra el esquema del back, 404 con la tienda cerrada en el servidor de desarrollo y un render de tarjeta, compra, galería y JSON-LD con datos de prueba. No se vio el catálogo con productos reales en el navegador (la tienda está cerrada en dev).
- Archivos: src/app/tienda/page.tsx (nuevo), src/app/tienda/[slug]/page.tsx (nuevo), src/components/store/{MyWishlistSection.tsx,ProductBuyBox.tsx,ProductCard.tsx,ProductDetail.tsx,ProductGallery.tsx,ProductReviews.tsx,StoreIndexClient.tsx,StoreListingPage.tsx,StoreStars.tsx,StoreWishlist.tsx,constants.ts,fields.ts,format.ts,index.ts,queries.ts,searchParams.ts,server.ts,store-seo.ts,types.ts,README.md} (nuevos), src/core/routes.ts, src/components/layout/Navigation.tsx, src/components/profile/shell/profileNav.ts, src/app/(cuenta)/perfil/page.tsx, CLAUDE.md
- GraphQL: nuevas `StoreCatalog`, `StoreCatalogFacets`, `StoreCatalogProduct`, `StoreCatalogReviews`, `StoreCatalogMore`, `StoreProductReviewsList`, `MyStoreWishlistIds`, `MyStoreWishlist`, `SetStoreWishlist`, `SubmitStoreProductReview` y `DeleteMyStoreProductReview`
- Móvil: [prompt](../mobile-sync/2026-11-19-tienda-catalogo.md)

## 2026-11-19 · fix: ficha del animal recortada cuando hay varios banners
- Rama: feat/ranking-huellitas
- Qué cambió y por qué: en escritorio el bloque de arriba tenía alto fijo de pantalla con `overflow-hidden`. Si había banners encima de la cuadrícula (impulsar en Facebook, recompensa, avistamientos…), le quitaban alto a la foto, el historial, el mapa y las veterinarias, que se cortaban justo encima de «Comentarios». Ahora el alto fijo lo lleva la cuadrícula (pantalla menos el encabezado, mínimo 43.5rem) y los banners empujan la página hacia abajo en lugar de aplastarla.
- Archivos: src/app/animales/[slug]/page.tsx
- GraphQL: ninguna
- Móvil: no aplica (layout de escritorio de la web)

## 2026-11-18 · feat: perfil público, autor con nivel en la ficha y ranking rediseñado
- Rama: feat/ranking-huellitas
- Qué cambió y por qué:
  - **Perfil público `/u/<username>`**: foto con la insignia de su nivel, nombre con inicial («Marco C.»), nivel y barra al siguiente, biografía, contacto si lo eligió, cifras (huellitas, lugar, racha, reportes) y sus reportes (con «Ver más»), eventos, espacios de rescate y clínicas. Apagado o inexistente: 404. `noindex`.
  - **Ficha del animal:** el autor se ve para cualquiera (antes solo lo veía el propio autor), con su nivel y enlace a su perfil.
  - **Insignia de nivel** (`LevelAvatar`): anillo y ícono del color del nivel en la foto, en el ranking, la portada, el perfil y la ficha.
  - **Mi cuenta → Datos del perfil:** tarjeta «Perfil público» con biografía (280), «Mostrar mi perfil público» (encendido) y «Mostrar mi teléfono» / «Mostrar mi correo» (apagados por defecto).
  - **`/ranking` rediseñado:** podio de los tres primeros, lista compacta del 4.º en adelante y columna lateral con tu lugar, cómo se gana y los niveles; todo al ancho del sitio. **Portada:** texto y cifras a la izquierda, podio y siguientes a la derecha.
  - Nombres públicos con inicial del apellido en todos lados (ranking incluido).
  - **Lista de niveles** (`PawLevelsList`): los seis con su ícono, color y umbral, con el nivel de la persona marcado. Sale en `/ranking`, en Mi cuenta → Huellitas («Tú») y en el perfil público («Su nivel»).
  - **Colores por nivel** (`levelColors` en `LevelAvatar.tsx`): Cachorro gris, Explorador verde, Guardián azul cielo, Rescatista violeta, Héroe ámbar, Leyenda dorado. La vista Huellitas los usa en el ícono, el brillo, la barra, «Siguiente: …» y el camino de niveles (ahora una línea con los seis); también la tarjeta de Inicio y la barra del perfil público.
  - Probado con el servidor de desarrollo y datos de prueba: `/ranking`, la portada, `/u/<username>` (con y sin reportes) y 404 de un perfil inexistente o apagado.
- Archivos: src/app/u/[username]/page.tsx (nuevo), src/components/public-profile/{AnimalAuthorByline.tsx,ProfileReports.tsx,PublicProfileSettings.tsx,ReportCard.tsx,queries.ts,server.ts,types.ts,index.ts,README.md} (nuevos), src/components/paws/{LevelAvatar.tsx,RankingPodium.tsx} (nuevos), src/components/paws/{PawRankRow.tsx,RankingBoard.tsx,server.ts,types.ts,index.ts,README.md}, src/components/home/{PawRankingSection.tsx,README.md}, src/app/ranking/page.tsx, src/app/(cuenta)/perfil/page.tsx, src/components/profile/shell/profileNav.ts, src/components/animals/detail/AnimalInfoSection.tsx, src/core/routes.ts
- GraphQL: nuevas `PublicUserProfile`, `PublicUserReports`, `AnimalAuthor`, `MyPublicProfileSettings` y `UpdatePublicProfileSettings` (`updateUser` con `bio`, `publicProfileEnabled`, `showPhoneOnProfile`, `showEmailOnProfile`); `PawLeaderboard` pide también `username`
- Móvil: [prompt](../mobile-sync/2026-11-18-perfil-publico.md)

## 2026-11-18 · feat: ranking público de huellitas («Quién apoya más»)
- Rama: feat/ranking-huellitas
- Qué cambió y por qué: el back ya tenía `pawLeaderboard`, pero ninguna pantalla lo mostraba.
  - **`/ranking`** (pública): pestañas «Este mes» y «De siempre» con los 50 primeros (lugar con oro, plata y bronce, nombre de pila, foto o inicial, nivel con su ícono, racha y huellitas), cómo se ganan y los niveles. Con sesión, franja «Tú» con tu lugar y tu fila marcada; sin nadie todavía, un vacío con enlace a animales perdidos.
  - **Portada:** «Quién apoya más» después de Aliados, con los 5 primeros del mes (o de siempre si este mes hay menos de 3); con menos de 3 personas no sale.
  - Enlaces: «Ranking» en el menú del sitio, «Quién apoya más» en el pie, «Ver el ranking» en Mi cuenta → Huellitas, y `/ranking` en el sitemap.
  - Las listas se piden en el servidor cada 5 min (las fotos firmadas duran 1 h); el back rehace su caché del ranking en cuanto cambia un saldo, así que una huellita nueva sale a lo más en 5 min. En el navegador solo se pide el resumen de huellitas con sesión, que ya comparte la tarjeta de Inicio.
  - Probado con el servidor de desarrollo: `/ranking` responde con el vacío y el menú lleva al ranking. Sin datos en local no se pudo ver la lista llena ni la sección de la portada.
- Archivos: src/app/ranking/page.tsx (nuevo), src/components/paws/{server.ts,RankingBoard.tsx,PawRankRow.tsx} (nuevos), src/components/home/PawRankingSection.tsx (nuevo), src/components/paws/{index.ts,types.ts,queries.ts,PawsSection.tsx,README.md}, src/components/home/{index.ts,README.md}, src/app/page.tsx, src/app/sitemap.ts, src/components/layout/{Navigation.tsx,Footer.tsx}, src/core/routes.ts
- GraphQL: nueva en el front `PawLeaderboard` (`pawLeaderboard`, del servidor); `MyPawsSummary` ahora pide también `rankingHidden` y `rank`
- Móvil: [prompt](../mobile-sync/2026-11-17-huellitas-perfil.md) (se agregó la sección «Ranking»)

## 2026-11-17 · feat: recompensa en reportes de mascota perdida · fix: cartel horizontal que se desbordaba
- Rama: fix/cartel-horizontal-y-recompensa
- Qué cambió y por qué:
  - **Recompensa:** en el formulario de reporte y en el de edición, con estado «Perdido», va la casilla «Ofrezco recompensa» y un monto opcional (`RewardField`). Se ve en la ficha (`RewardBanner`, franja ámbar «Se ofrece recompensa: $2,000» con el aviso «Si alguien te pide dinero por adelantado, es una estafa»), en el cartel (franja bajo «SE BUSCA») y en la imagen para historias. En kadesh-back también entra en el post de Facebook y en el texto del canal. Solo se muestra mientras el caso esté en «Perdido».
  - **Cartel horizontal:** la columna derecha se pasaba del alto (sobre todo con fotos extra y teléfono) y el QR quedaba cortado. Ahora las fotos extra son lo único elástico (ocupan lo que sobra o no salen) y el pie con QR, teléfono, enlace, folio y canal siempre cabe. Letras y QR un poco más chicos en horizontal.
- Archivos: src/components/animals/nuevo/{RewardField.tsx (nuevo),NewAnimalForm.tsx,EditAnimalForm.tsx,reportDraft.ts}, src/components/animals/{reward.ts (nuevo),queries.ts,server.ts}, src/components/animals/detail/{RewardBanner.tsx (nuevo),hooks/useAnimalDetail.ts}, src/app/animales/[slug]/page.tsx, src/app/cartel/[slug]/{page.tsx,historia/route.tsx}
- GraphQL: `GetAnimal` y la consulta del cartel piden `rewardOffered` y `rewardAmount`; `createAnimal`/`updateAnimal` los mandan.
- Móvil: [prompt](../mobile-sync/2026-11-17-recompensa.md)

## 2026-11-17 · feat: Huellitas en el perfil (nivel, progreso y racha)
- Rama: feat/huellitas
- Qué cambió y por qué: kadesh-back ya da huellitas por ayudar (reportes, avisos «Lo vi», casos cerrados, reencuentros, adopciones). Nueva vista **Mi cuenta → Huellitas** (`/perfil?tab=paws`, a la que enlaza la notificación `paws.level_up`):
  - Nivel actual («Nivel 2 de 6 · Explorador»), huellitas que tiene, barra de progreso con «Te faltan N huellitas para Guardián» y el camino de los 6 niveles.
  - Racha semanal: semanas seguidas, si esta semana ya cuenta y la mejor racha.
  - Cómo se ganan (puntos y topes), historial de movimientos con «Cargar más» e interruptor para aparecer o no en el ranking (con su lugar si está en el top 50).
  - Con las huellitas apagadas en el back muestra «Las huellitas llegan pronto». La vista usa todo el ancho, como Inicio.
  - Una consulta al abrir la vista, sin polling; el interruptor corrige la caché con la respuesta.
  - Cada nivel tiene su ícono (Cachorro hueso, Explorador brújula, Guardián escudo, Rescatista salvavidas, Héroe medalla, Leyenda corona): va en el encabezado, en el camino de niveles y en la tarjeta de Inicio.
  - **Inicio del perfil**: tarjeta «Huellitas» bajo «Requiere atención» con nivel, huellitas, barra de progreso, «Te faltan N…», racha y «Ver más». Su propia consulta sin historial; si las huellitas están apagadas o la consulta falla, no sale.
- Archivos: src/components/paws/{PawsSection.tsx,PawsSummaryCard.tsx,useMyPaws.ts,queries.ts,types.ts,constants.ts,index.ts,README.md} (nuevos), src/components/profile/shell/profileNav.ts, src/components/profile/home/ProfileHome.tsx, src/app/(cuenta)/perfil/page.tsx, src/components/profile/README.md
- GraphQL: nuevas en el front `MyPaws` (`myPaws`), `MyPawsSummary` (`myPaws` sin historial), `MyPawHistory` (`myPawHistory`) y `SetPawRankingVisibility` (`setPawRankingVisibility`); existen en kadesh-back
- Móvil: [prompt](../mobile-sync/2026-11-17-huellitas-perfil.md)

## 2026-11-17 · feat: canal de WhatsApp de Kadesh Pet
- Rama: feat/canal-whatsapp
- Qué cambió y por qué: la API oficial de WhatsApp no publica en Canales, así que Kadesh Pet tiene un canal manual («Kadesh Pet», uno para todo el país) y se difunde desde aquí:
  - **`/canal`** (`src/app/canal/route.ts`): redirige al canal. Lo usan el cartel, el correo de reporte publicado (kadesh-back), la portada y Operaciones, así que el enlace de WhatsApp vive en un solo lugar: `src/core/whatsappChannels.ts`. Ahí también va la lista de canales por estado (hoy vacía): `/canal?estado=michoacan` lleva al canal de ese estado si existe; si no, al general.
  - **Cartel impreso:** al pie, «Más casos de tu zona en WhatsApp: pet.kadesh.com.mx/canal».
  - **Portada, Alertas de zona:** «¿Sin cuenta? Sigue el canal de Kadesh Pet en WhatsApp».
  - En kadesh-business (Operaciones → Kadesh Pet → Animales → detalle): «Copiar para el canal», «Imagen para el canal» y «Abrir canal».
- Archivos: src/core/{whatsappChannels.ts (nuevo),routes.ts}, src/app/canal/route.ts (nuevo), src/app/cartel/[slug]/page.tsx, src/components/home/ZoneAlertsSection.tsx
- GraphQL: ninguna en este repo (kadesh-back: `adminAnimalChannelPost`, solo admin)
- Móvil: no aplica (la difusión del canal es del cartel, el correo, la web y Operaciones; si la app quiere enlazarlo, que use `https://pet.kadesh.com.mx/canal`)

## 2026-11-17 · feat: un solo pin en todos los mapas (círculo con punta)
- Rama: feat/portada-orden
- Qué cambió y por qué: cada mapa tenía su pin (gota con punto en `/animales` y la ficha, círculo con huella en el hero, gota con «T» en veterinarias). Ahora es uno solo (`components/shared/kadeshPin.ts`): círculo del color del estado, borde blanco y una punta abajo que marca el lugar exacto, en un solo trazo. Adentro va la huella para animales, la «T» para veterinarias y un punto para el lugar elegido y los eventos. El de «Perdido» late en la punta.
  - Lo usan `createStatusPinIcon`, `createPawPinIcon`, `createVeterinaryPinIcon` y `createBrandPinIcon` (todos los mapas) y la ilustración del hero.
  - Arreglo: en el hero, el mapa real quedaba debajo de los pines ilustrados (la clase de tema del mapa le ponía `position: relative; z-index: 0`). Ahora va en su propia capa y los pines ilustrados se quitan cuando sale.
  - Probado en `/animales` y en la portada con el servidor de desarrollo.
- Archivos: src/components/shared/{kadeshPin.ts (nuevo),free-map.ts}, src/components/home/{HeroMap.tsx,HeroLiveMap.tsx,README.md}, src/app/globals.css
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-17-paleta-de-mapas.md) (se agregó el pin)

## 2026-11-17 · feat: todos los mapas con la paleta del hero (claro y oscuro)
- Rama: feat/portada-orden
- Qué cambió y por qué: los mapas usaban Liberty tal cual en claro y, en oscuro, el mismo estilo oscurecido con filtros CSS (gris y apagado). Ahora todos (`/animales`, ficha, cartel de ubicación, veterinarias, eventos, zona de alertas, mini mapa y hero) usan la paleta del mapa ilustrado del hero:
  - `createFreeMap` usa `kadeshMapStyle(tema)` por defecto. Mientras baja el estilo pinta solo el fondo de la paleta, para que no parpadee.
  - Al cambiar de tema, `applyFreeMapThemeClass` (que ya llamaban todos los mapas) cambia el estilo en vivo con `setStyle`, sin rehacer el mapa ni perder los pines.
  - Fuera los filtros y degradados de `kadesh-free-map--night` / `--standard` en `globals.css`; el fondo es el `ground` de la paleta.
  - El estilo recoloreado se arma una vez por sesión y tema.
  - Probado en `/animales` con el servidor de desarrollo: en claro sale la paleta y, al tocar la luna, el mismo mapa pasa a la oscura.
- Archivos: src/components/shared/{free-map.ts,kadeshMapStyle.ts}, src/components/home/HeroLiveMap.tsx, src/app/globals.css, src/components/home/README.md
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-17-paleta-de-mapas.md)

## 2026-11-17 · feat: mapa del hero con los reportes activos cerca, con la paleta de la ilustración
- Rama: feat/portada-orden
- Qué cambió y por qué: el mapa del hero era solo una ilustración. Ahora, si quien ve ya compartió su ubicación antes y hay reportes activos cerca (perdido, encontrado, rescatado, abandonado, en adopción), la ilustración se cambia por el mapa real con esos pines. Sin ubicación o sin nada cerca, se queda la ilustración.
  - Mismos colores que la ilustración en claro y oscuro: nuevo `kadeshHeroMapStyle` recolorea el estilo Liberty (fondo, calles, parques, agua; sin puntos de interés, escudos ni vías de tren).
  - Pines redondos con huella como los ilustrados (`createPawPinIcon`); «Perdido» late. Cada pin abre su ficha. Va también la ubicación de quien ve, y la pastilla «N reportes activos cerca de ti».
  - Sin arrastre ni zoom. `createFreeMap` acepta ahora `style`, `themeClass: false` e `interactive: false`.
  - Sin peticiones nuevas: usa la misma consulta que «Reportes recientes» (Apollo la comparte). Leaflet y MapLibre solo se bajan cuando sale el mapa real.
- Archivos: src/components/home/{HeroMap.tsx,HeroLiveMap.tsx (nuevo),HeroSection.tsx,README.md}, src/components/shared/{free-map.ts,kadeshMapStyle.ts (nuevo)}, src/app/page.tsx, src/app/globals.css
- GraphQL: ninguna
- Móvil: no aplica (portada de marketing)

## 2026-11-17 · feat: nuevo orden de la portada, «Ya volvieron a casa» y reportes recientes como feed
- Rama: feat/portada-orden
- Qué cambió y por qué: la portada le habla primero a quien perdió a su mascota, pero las veterinarias y los eventos estaban antes de «Cómo funciona», y la FAQ casi al final. Nuevo orden: reportes → **reencuentros** → alertas de zona → cómo funciona → primeras 24 horas → FAQ → espacios de rescate → aliados → veterinarias → historias del blog → eventos → donaciones → negocios → cierre. La FAQ pasa a fondo blanco para no quedar gris entre dos grises.
  - **Nueva sección «Ya volvieron a casa»** (`ReunionsSection`, `#reencuentros`): hasta 6 historias reales de casos cerrados con hogar cuya familia aceptó publicarlas, con foto, «Volvió a casa / Adoptado / Encontró hogar», ciudad y mes. Sale del servidor (`fetchReunionStories`, 10 min) en la misma carga de la portada. Con menos de 2 historias no se pinta.
  - El hero ya tenía «Perdí / Encontré / Lo vi» (fases anteriores).
  - **«Reportes recientes» como feed**: cuadrícula de 12 cuadros cuadrados en lugar de 6 tarjetas con mucho aire. Son 3 × 4 en celular (de orilla a orilla) y 4 × 3 en escritorio. El primero es un cuadro rojo (el rojo del botón del hero) con la misma estructura que los de foto: pastilla «Gratis» arriba y «¿Se perdió tu mascota? Repórtala aquí →» abajo. Los otros 11 son reportes. Cada cuadro lleva el badge de fecha («Hoy», «Ayer», «Antier», «Esta semana», «Este mes», «Hace N meses»), el estado (punto de su color en celular y tablet; pastilla con texto en escritorio) y, sobre un degradado, el nombre y la distancia o ciudad. Todo el cuadro abre la ficha.
  - **Mini mapa** debajo con los pines de esos reportes (en celular, de orilla a orilla como la cuadrícula). Todo el recuadro lleva a `/animales` con el mismo filtro. Leaflet se baja solo cuando el mapa está por verse.
  - Costo: la portada pide 11 reportes en lugar de 6 (en el servidor, cada 10 min; en el navegador, solo con ubicación o filtro).
- Archivos: src/app/page.tsx, src/components/home/{ReunionsSection.tsx (nuevo),RecentReportsMiniMap.tsx (nuevo),RecentReportsSection.tsx,recentReports.ts,server.ts,index.ts,FaqSection.tsx,README.md}
- GraphQL: nueva consulta de servidor `PetReunionStories` (`petReunionStories(take)` en kadesh-back)
- Móvil: no aplica (portada de marketing; la app no la tiene)

## 2026-11-17 · perf: `/animales` paginado en la base y mapa con pines ligeros
- Rama: feat/avistamientos-mapa
- Qué cambió y por qué: `/animales` pedía `limit: 500` en una sola consulta y paginaba en el navegador. El back, para cualquier `limit`, traía todos los animales y todas sus bitácoras a memoria. Con los cambios en kadesh-back (`getNearbyAnimals` en SQL y la nueva `getNearbyAnimalPins`), ahora el directorio hace:
  - **Lista:** una página por petición (`limit` = tarjetas por página, `skip` de la página). El total viene del back. Cambiar de página pide solo esa página.
  - **Mapa:** `GetAnimalPins`, todos los pines del filtro (hasta 1000) con una sola foto de portada y sin autor. No se vuelve a pedir al cambiar de página. El mapa ya no se queda en 500.
  - Con filtro de tipo, se espera al catálogo de tipos para no pedir dos veces (sin tipo y luego con tipo).
  - Se quitan los filtros que solo existían en el cliente (nombre, raza, favoritos: la pantalla no los ofrece) y dos `console.log` en `updateFilters`.
  - Peticiones: al entrar son 2 (lista + pines) en lugar de 1, pero cada una cuesta lo que devuelve. Al cambiar de página, 1 pequeña.
- Archivos: src/components/animals/hooks/useLostAnimals.ts, src/components/animals/queries.ts, CLAUDE.md, src/components/home/README.md
- GraphQL: nueva `GetAnimalPins` (`getNearbyAnimalPins`); `GetDirectoryAnimals` ahora con `limit`/`skip` por página
- Móvil: [prompt](../mobile-sync/2026-11-17-animales-paginados-y-pines.md)

## 2026-11-17 · feat: «Lo vi» en el mapa de `/animales` (últimas 72 h)
- Rama: feat/avistamientos-mapa
- Qué cambió y por qué: el pin de un perdido se queda en el último lugar que registró la familia, a veces de hace días. Los avisos «Lo vi» recientes dicen hacia dónde se movió, pero solo se veían entrando a la ficha. Ahora el directorio los muestra:
  - **En el mapa:** un punto chico con un ojo, del color del estado, por cada avistamiento de las últimas 72 h (máximo 3 por animal; los más viejos, más tenues). Una línea punteada une el pin con el más reciente. Al tocar un punto se abre la tarjeta del animal. Los puntos no se agrupan con los pines.
  - **En la lista y en la ventanita del mapa:** «Lo vieron hace 3 h · Col. Centro».
  - **En el mapa de la ficha** (historial → «Ubicación»): los avistamientos visibles del reporte salen como puntos con ojo. El más reciente va encima y los de más de 72 h, tenues. Si el más reciente es de las últimas 72 h, una línea punteada lo une al pin y el mapa se encuadra para ver ambos. Abajo, «Los puntos con ojo son avistamientos («Lo vi»). Ver la lista», que lleva a «Lo han visto». Salen de `sightings` de la ficha: no es otra petición.
  - **Sin peticiones de más:** van en la misma consulta del directorio (`GetDirectoryAnimals`, mismos campos que `GetNearbyAnimals` más `recentSightings`). La portada y las alertas de zona siguen con `GetNearbyAnimals` sin avistamientos. El back los saca con una sola consulta por página.
- Archivos: src/components/animals/{AnimalsMap.tsx,AnimalCard.tsx,AnimalInfoWindow.tsx,queries.ts,types.ts}, src/components/animals/hooks/useLostAnimals.ts, src/components/animals/detail/{LogMap.tsx,AnimalLocationMap.tsx,LogTimeline.tsx}, src/components/shared/free-map.ts
- GraphQL: nueva `GetDirectoryAnimals` (`getNearbyAnimals` + `recentSightings { id lat lng seenAt placeLabel city }`); `GetNearbyAnimals` pasa a usar el fragmento `NearbyAnimalFields` (mismos campos)
- Móvil: [prompt](../mobile-sync/2026-11-17-lo-vi-en-el-mapa.md)

## 2026-11-13 · feat: «Lo vi»: avistamientos sin cuenta
- Rama: feat/avistamientos
- Qué cambió y por qué: quien ve a un animal perdido casi nunca tiene cuenta, y pedírsela para decir «lo vi en tal esquina» hace que no avise.
  - **Banner «¿Viste a {nombre}?»** en la ficha de animales perdidos o abandonados. No lo ve quien atiende el reporte (su autor o su equipo, nueva `attendsAnimalReport` en `canEditAnimal.ts`); un admin sí, porque puede editar cualquier reporte pero no los atiende todos. Abre una hoja: dónde (pin), cuándo («Ahora / Hoy / Ayer / Otro día», con hora opcional y de máximo 30 días atrás), cómo estaba y, opcional, nombre y teléfono. No pide cuenta y se publica al momento.
  - **Acceso «Vi una mascota perdida» en el hero** (con binoculares). Ocupa uno de los accesos y «Veterinarias cerca de mí» pasa a ocupar las dos columnas. Lleva a `/animales?status=lost&avistamiento=1` (`Routes.animals.sightingSearch`): el directorio de perdidos con la pista «¿Cuál viste? Ábrelo y toca «Lo vi»…», que se puede cerrar. El aviso se manda desde la ficha porque cada avistamiento es de un animal.
  - **Sección «Lo han visto»** antes de los comentarios. Quien atiende el reporte ve el contacto (WhatsApp, llamar) y puede ocultar o mostrar cada avistamiento.
  - **Aviso nuevo `animal.sighted`**: campana, push y WhatsApp. Tiene su categoría en «Avisos por WhatsApp» y se enciende con «Avísame por WhatsApp» al publicar.
  - **Contra abuso:** campo trampa y Cloudflare Turnstile (`TurnstileWidget`), que solo aparece si existe `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Los límites por IP los pone el back.
  - **Sin carga extra:** los avistamientos llegan en la misma consulta de la ficha (`GetAnimal`, campo `sightings(take: 20)`). No es otra petición.
- Archivos: src/components/animals/sightings/ (nuevo: SightingBanner.tsx, ReportSightingSheet.tsx, SightingsSection.tsx, time.ts, constants.ts, index.ts), src/components/shared/TurnstileWidget.tsx (nuevo), src/app/animales/[slug]/page.tsx, src/components/animals/queries.ts, src/components/animals/detail/hooks/useAnimalDetail.ts, src/components/animals/canEditAnimal.ts, src/components/animals/AnimalsDirectory.tsx, src/components/home/HeroSection.tsx, src/core/routes.ts, src/components/notifications/{constants.ts,NotificationList.tsx,WhatsappNotificationsCard.tsx,hooks/useWhatsappNotifications.ts}, CLAUDE.md
- GraphQL: `GetAnimal` pide `sightings(take: 20)`; nuevas `ReportAnimalSighting` y `SetAnimalSightingHidden`
- Móvil: [prompt](../mobile-sync/2026-11-13-lo-vi-avistamientos.md)

## 2026-11-13 · feat: «Agregar registro» más simple
- Rama: feat/cerrar-caso-reencuentros
- Qué cambió y por qué: el formulario pedía todo desde cero (estado que empezaba en «Perdido», selector de fecha de HeroUI con «Fue hoy», pin, dirección, ciudad, estado y país obligatorios, nota) y se sentía complicado. Ahora es una hoja (`Sheet`) con el orden de lo que la persona quiere hacer:
  - **¿Qué hay de nuevo?** Nota con foco al abrir y un ejemplo según el estado.
  - **¿Cuándo?** Chips «Hoy / Ayer / Otra fecha», igual que al reportar. Día y hora nativos solo con «Otra fecha», y nunca en el futuro.
  - **¿Dónde?** «Mismo lugar» (por defecto, con el texto del lugar anterior) u «Otro lugar» con el mapa. Ya solo se exige el pin: la ciudad la completa el back. «Aquí lo vieron por última vez» solo aparece con «Perdido» y otro lugar.
  - **Estado:** «Sigue como [Perdido] · Cambiar», que arranca en el estado actual. Ya no ofrece «Registrado» ni estados finales. Cada chip lleva un punto con el color del estado (`ChoiceChip` acepta `dotColor`).
  - Título «Novedades de {nombre}» y botón «Guardar registro».
  - Un caso de hoy y en el mismo lugar se guarda escribiendo solo la nota.
- Archivos: src/components/animals/detail/AddLogModal.tsx, src/components/animals/detail/LogTimeline.tsx, src/components/animals/nuevo/ChoiceChip.tsx
- GraphQL: ninguna (misma `CreateAnimalLog`)
- Móvil: [prompt](../mobile-sync/2026-11-13-agregar-registro-simple.md)

## 2026-11-13 · fix: los modales ya no hacen scroll en la página de atrás
- Rama: feat/cerrar-caso-reencuentros
- Qué cambió y por qué: con «Agregar registro» abierto (y las hojas como «Cerrar caso»), la rueda o el dedo movían la ficha de atrás. Nuevo hook `useBodyScrollLock`: mientras el modal está abierto bloquea el scroll del `body`, compensa el ancho de la barra para que la página no brinque y funciona con modales anidados. Lo usan `AddLogModal` y `Sheet`. Además, su contenido tiene `overscroll-contain`, para que al llegar al final del scroll interno no se pase a la página.
- Archivos: src/utils/useBodyScrollLock.ts (nuevo), src/components/animals/detail/AddLogModal.tsx, src/components/shared/Sheet.tsx
- GraphQL: ninguna
- Móvil: no aplica (comportamiento del scroll del navegador; las hojas nativas ya bloquean el fondo)

## 2026-11-13 · feat: nombre desconocido vacío y descrito («Perra café») en lugar de «Sin nombre»
- Rama: feat/cerrar-caso-reencuentros
- Qué cambió y por qué: «Sin nombre» se guardaba como nombre y salía en títulos, carteles, el cierre del caso y los recordatorios («¿Sin nombre volvió a casa?»). Casi siempre el animal sí tiene nombre; quien lo encontró no lo sabe.
  - El nombre desconocido se guarda vacío. Para mostrarlo, una sola función (`animalDisplayName` / `animalSentenceName` en `animalName.ts`) lo describe: «Perra café» en títulos, tarjetas, cartel y OG; «esta perra» en frases.
  - La casilla «No tiene nombre» ahora dice «No sé su nombre» y explica cómo se va a mostrar.
  - Al reclamar un reporte se puede decir cómo se llama la mascota (`petName`). Quien atiende el reporte lo ve en el panel («Dice que se llama…») y, si aprueba y el reporte no tenía nombre, ese pasa a ser su nombre.
  - La ficha pide además `animal_type`, para describir también los reportes sin raza.
- Archivos: src/components/animals/animalName.ts (nuevo), src/components/animals/nuevo/{AnimalNameInput.tsx, NewAnimalForm.tsx, EditAnimalForm.tsx, reportDraft.ts, SimilarReportsSheet.tsx}, src/components/animals/{queries.ts, server.ts, animal-seo.ts, similarReportsCopy.ts, hooks/useLostAnimals.ts}, src/components/animals/detail/{CloseCaseBanner.tsx, CloseCaseModal.tsx, KeepAnimalButton.tsx, ShareAnimalButton.tsx, AnimalClaimsPanel.tsx, hooks/useAnimalDetail.ts}, src/components/animals/claim/ClaimReportForm.tsx, src/components/animals/promotion/PromotionSheet.tsx, src/app/animales/[slug]/page.tsx, src/components/home/{RecentReportsSection.tsx, zoneAlerts.ts}, src/components/profile/UserAnimalsSection.tsx, src/components/rescue/RescueAnimalsView.tsx, src/components/adoption/{format.ts, MyAdoptionApplicationDetail.tsx, MyAdoptionApplicationsSection.tsx}
- GraphQL:
  - `GetAnimal` y `GetAnimalForShare` piden `animal_type { name }`.
  - `FindSimilarReports` pide `displayName`.
  - `GetAnimalClaims` pide `petName`, y `CreateAnimalClaim` puede mandarlo.
  - No hay consultas nuevas.
- Móvil: [prompt](../mobile-sync/2026-11-13-nombre-desconocido.md)

## 2026-11-12 · feat: cartel con QR y folio, e imagen para historias
- Rama: feat/cerrar-caso-reencuentros
- Qué cambió y por qué: fase 3 del plan de reencuentros. Es lo más barato de construir y lo que más tráfico trae.
  - La ficha de un caso abierto tiene el botón «Cartel». Abre `/cartel/{slug}`, un cartel tamaño carta para imprimir: titular según el estatus («SE BUSCA», «¿ES TUYO?»…), foto, datos, último lugar, señas, QR, enlace corto y folio `KP-01234`.
  - El teléfono sale por defecto; quien imprime puede quitarlo («Quitar teléfono», `?telefono=0`).
  - Formato vertical u horizontal (`?formato=horizontal`, carta horizontal: foto a la izquierda y datos a la derecha). En horizontal, la columna de datos usa el alto que le sobra: letra más grande, más señas, hasta 3 fotos más del reporte en miniatura, y QR y teléfono más grandes.
  - «Imagen para historias» baja `/cartel/{slug}/historia`: PNG de 1080×1920, sin teléfono, con caché del edge de 10 min.
  - El QR apunta a `/f/{folio}`, que redirige (308) a la ficha con `?src=cartel`.
  - El QR se genera en el servidor con `uqr` (librería nueva, solo servidor; no entra al bundle del navegador).
  - Las páginas del cartel no se indexan.
  - Formulario de reporte: un error del servidor sin motivo en español ya no se muestra como «Elige una ubicación…» (solo si viene de la bitácora o las coordenadas). Antes, el fallo `Animal.folio: missing value` mandaba a corregir un mapa que estaba bien. El mensaje genérico ahora es «No se pudo publicar el reporte. Intenta de nuevo en un momento.».
- Archivos: src/components/animals/nuevo/NewAnimalForm.tsx, src/app/cartel/[slug]/{page.tsx, historia/route.tsx} (nuevos), src/app/f/[folio]/route.ts (nuevo), src/components/animals/poster/{folio.ts, qr.ts, PosterToolbar.tsx} (nuevos), src/components/animals/server.ts, src/core/routes.ts, src/app/animales/[slug]/page.tsx, package.json, pnpm-lock.yaml
- GraphQL: `GetAnimalForShare` pide además `folio`, `physical_description` y `contactNumber`. Nueva consulta de servidor `AnimalByFolio` (caché de 1 h). El cartel y la historia reutilizan `GetAnimalForShare` (60 s); no hay consultas desde el navegador.
- Móvil: [prompt](../mobile-sync/2026-11-12-cartel-qr.md)

## 2026-11-12 · feat: seguimiento de casos (recordatorios, casos inactivos y WhatsApp al reportar)
- Rama: feat/cerrar-caso-reencuentros
- Qué cambió y por qué: fase 2 del plan de reencuentros. kadesh-back recuerda a quien atiende un caso abierto que lo cierre o lo actualice, a la semana y a las 3 semanas sin registros, por campana, push, correo y WhatsApp. Sin respuesta, a los 45 días el caso queda inactivo y deja de salir en el mapa; los reportes sin dueño, a los 30 días. En la web:
  - Al publicar un reporte, casilla desmarcada «Avísame por WhatsApp sobre este reporte». Enciende solo los avisos de los reportes propios (seguimiento, coincidencias, comentarios y solicitudes). Si el perfil no tiene teléfono, guarda el del reporte.
  - Nuevo tipo de aviso `animal.follow_up`, con ícono en la campana y su categoría «Seguimiento de tus reportes» en los ajustes de WhatsApp.
  - El aviso «Cerrar caso» de la ficha explica cuando el caso está inactivo y cómo reactivarlo.
  - Por qué: sin esto, el contador de reencuentros no crece y el mapa se llena de casos viejos.
- Archivos: src/components/animals/nuevo/NewAnimalForm.tsx, src/components/animals/{queries.ts, detail/CloseCaseBanner.tsx, detail/hooks/useAnimalDetail.ts}, src/components/notifications/{constants.ts, queries.ts, NotificationList.tsx, WhatsappNotificationsCard.tsx, hooks/useWhatsappNotifications.ts}
- GraphQL: `GetAnimal` pide además `inactiveAt`. `UpdateWhatsappNotifications` puede mandar `phone` y lo devuelve. El formulario de reporte hace una consulta más al abrirse (`WhatsappNotifications`, una fila, la misma de /notificaciones; se reutiliza desde la caché de Apollo si ya estaba).
- Móvil: [prompt](../mobile-sync/2026-11-12-seguimiento-de-casos.md)

## 2026-11-12 · feat: «Cerrar caso» y contador de reencuentros y adopciones
- Rama: develop
- Qué cambió y por qué: fase 1 del plan de reencuentros.
  - Quien atiende un caso abierto ve en la ficha «¿Ya volvió a casa? / ¿Ya encontró hogar?» con el botón «Cerrar caso». La hoja pregunta cómo terminó, si Kadesh ayudó y por dónde, y deja contar la historia (opcional, con permiso para publicarla). Lo guarda `closeAnimalReport` (kadesh-back), que deja la bitácora final.
  - «Agregar registro» ya no ofrece estatus finales.
  - Nuevo estatus «Caso cerrado» (`closed`) para los casos que terminan sin hogar.
  - `?accion=cerrar` abre la hoja; lo van a usar los recordatorios de seguimiento.
  - El Hero muestra «N reencuentros · M adopciones» desde 10 entre los dos. Antes no se mostraba porque no había una cifra confiable.
  - Por qué: sin registrar cómo termina cada caso, el contador nunca crece y el mapa se llena de casos viejos.
- Archivos: src/components/animals/detail/{CloseCaseBanner.tsx (nuevo), CloseCaseModal.tsx (nuevo), AddLogModal.tsx, index.ts}, src/components/animals/{constants.ts, queries.ts}, src/app/animales/[slug]/page.tsx, src/components/home/{server.ts, HeroSection.tsx}
- GraphQL: nueva mutación `CloseAnimalReport` (`closeAnimalReport`); `petLandingStats` pide además `reunions` y `adoptions`. La consulta de la portada sigue siendo una sola, con la misma caché de 1 h.
- Móvil: [prompt](../mobile-sync/2026-11-12-cerrar-caso-y-reencuentros.md)

## 2026-11-12 · docs: sección «Rendimiento y costo» en CLAUDE.md
- Rama: develop
- Qué cambió y por qué: CLAUDE.md documenta cómo aplicar aquí las reglas globales de costo de infraestructura: utilidades que hay que reutilizar (`useRefetchOnTabReturn`, ventana de caché del blog, modo `passive` de la campana), valores vigentes de polling y caché, pendientes conocidos con archivo y qué revisar en la pestaña Red y en los logs del back.
- Archivos: CLAUDE.md
- GraphQL: ninguna
- Móvil: no aplica (documentación del repo web)

## 2026-11-12 · perf: el blog se cachea en ventanas de 10 minutos
- Rama: develop
- Qué cambió y por qué: las consultas del blog en el servidor mandaban la hora exacta (`now`, `publishedAt: { lte }`) para ocultar los posts programados. Como la hora cambia en cada milisegundo, ninguna consulta se repetía y el caché de datos nunca se usaba: cada visita a `/blog` o a un artículo llegaba a kadesh-back. Ahora se usa el inicio de una ventana de 10 min (`cacheWindowStart`, igual que kadesh-business), con `revalidate: 600` en los fetch y en las páginas, y una cabecera `x-kadesh-cache-window` que rota la llave del caché también en las consultas sin fecha. 10 min y no más porque las imágenes son URLs firmadas que caducan a la hora. Costo: un artículo nuevo, editado o programado tarda hasta 10 min en verse.
- Archivos: src/components/blog/server.ts, src/components/blog/README.md, src/app/blog/page.tsx, src/app/blog/[url]/page.tsx
- GraphQL: ninguna (mismas consultas; cambia el valor de `$now`)
- Móvil: no aplica (caché del render del servidor web)

## 2026-11-12 · perf: menos peticiones a kadesh-back (portada, campana, blog y /animales)
- Rama: develop
- Qué cambió y por qué: el backend y su Postgres cobran por RAM. Se quitaron las peticiones repetidas que más pesaban, sin cambiar lo que ve la persona.
  - **Portada, «Reportes recientes»**: los más recientes del país ya los trae el servidor con la portada (caché de 10 min, `fetchRecentReports`). Antes los pedía el navegador en cada visita, y `getNearbyAnimals` recorre todos los reportes en el back en cada llamada. El navegador solo consulta si la persona comparte su ubicación o elige un filtro. La fecha relativa de la tarjeta («Hoy», «Ayer») se pinta ya en el navegador, porque depende del reloj y de la zona horaria.
  - **`/animales`**: el mapa usa la misma respuesta que la lista. Se quitó la segunda consulta con `limit: 1000` que salía al llegar a 500 reportes (el mapa muestra como máximo esos 500). Los tipos de animal se leen de la caché (`cache-first`). `GetNearbyAnimals` ya no pide `user`, que nadie usaba.
  - **Campana y globos del menú**: se refrescan cada 5 min (antes 60 s) y solo con la pestaña visible (`skipPollAttempt`). Al volver a la pestaña después de 1 min o más se vuelven a pedir (`useRefetchOnTabReturn`). El Inicio del panel lee el contador que ya pide el shell (`passive`), en lugar de consultarlo otra vez.
  - **Blog**: una sola consulta de favoritos por persona (`MyPostFavorites`) en lugar de una por tarjeta, y ninguna sin sesión. Los likes piden el total y el like propio, no la lista. Los comentarios van de 20 en 20 con «Ver más comentarios» y su total sale de `postCommentsCount`. La primera página del índice ya no se vuelve a pedir desde el navegador: se usa la que pintó el servidor.
  - **Pendiente en kadesh-back** (no se tocó): `getNearbyAnimals` sigue cargando todos los animales y sus bitácoras para filtrar en memoria. Mientras no filtre y pagine en SQL, cada llamada cuesta lo mismo sin importar `limit`.
- Archivos: src/app/page.tsx, src/components/home/{recentReports.ts (nuevo), server.ts, RecentReportsSection.tsx}, src/components/home/hooks/useRecentReports.ts, src/components/animals/{queries.ts, hooks/useLostAnimals.ts}, src/components/notifications/{constants.ts, hooks/useUnreadNotifications.ts}, src/components/profile/shell/useProfileNavCounts.ts, src/components/profile/home/ProfileHome.tsx, src/utils/useRefetchOnTabReturn.ts (nuevo), src/components/blog/{queries.ts, post/CommentsSection.tsx}, src/components/blog/hooks/{usePostFavorites.ts, usePostLikes.ts, usePostComments.ts, useBlogPosts.ts}
- GraphQL: nueva `MyPostFavorites` (reemplaza a `GetPostFavorites`) y `HomeRecentReports` (servidor); `GetPostLikes` ahora pide `postLikesCount` y el like propio; `GetPostComments` acepta `take`/`skip` y pide `postCommentsCount`; `GetNearbyAnimals` sin `user`.
- Móvil: [prompt](../mobile-sync/2026-11-12-menos-carga-al-backend.md). La parte de la portada no aplica (página de marketing).

## 2026-11-10 · feat: eventos — vistas de la ficha y portada en pantalla completa
- Rama: develop (aquí y en kadesh-back)
- Qué cambió y por qué:
  - **Pantalla completa**: la portada es 16:9 con `object-cover` y recortaba los carteles verticales. Ahora es un botón con la pastilla «Ver completa». Al tocarla se abre `FullscreenCarousel` (el de la ficha de animal) con la foto entera, flechas, miniaturas y Escape. Al cerrar, la portada queda en la última foto vista.
  - **`FullscreenCarousel`** (también lo usa la ficha de animal): ahora es un diálogo (`role="dialog"`, `aria-modal`). El foco pasa a «Cerrar» al abrir y vuelve al botón que lo abrió al cerrar.
  - **Vistas**: al abrir la ficha, `useEventViews` llama una vez a `recordPetEventView` y `EventActions` muestra el total al inicio de la línea de conteos («1,234 vistas · 2 asistirán · …»). Con 0 o con error no se muestra. «Mis eventos» muestra las vistas de cada evento publicado (y de un cancelado, si tiene).
  - `viewsCount` no va en `EVENT_DETAIL_FIELDS`: si la web saliera antes que el backend, la consulta del servidor fallaría y ninguna ficha cargaría. Sale de la respuesta de la mutación, que además viene más fresca que la ficha en caché.
  - **Backend (kadesh-back)**: campo `PetEvent.viewsCount` y mutación `recordPetEventView`. No cuentan quien lo publicó, los admins ni los bots. Cada persona suma una vez por evento cada 30 min. Suma con SQL directo para no mover `updatedAt` (es el `lastmod` del sitemap). **Necesita migración** (`yarn migrate`).
- Archivos: src/components/events/{EventGallery.tsx, EventActions.tsx, MyEventsSection.tsx, queries.ts, format.ts, README.md}, src/components/events/hooks/useEventViews.ts (nuevo), src/components/animals/detail/FullscreenCarousel.tsx; kadesh-back: models/Pet/PetEvent/{PetEvent.ts, constants.ts, README.md}, graphql/customs/mutations/pet/events/{recordPetEventView.ts (nuevo), index.ts}
- GraphQL: nueva `recordPetEventView(eventId) { counted viewsCount }`; `MyPetEvents` pide `viewsCount`.
- Móvil: [prompt](../mobile-sync/2026-11-10-eventos-vistas-y-foto-completa.md)

## 2026-11-10 · feat: eventos — «Para qué animales» con los tipos de animal
- Rama: develop (aquí y en kadesh-back)
- Qué cambió y por qué:
  - El formulario de evento solo ofrecía Perros, Gatos y Otros. Ahora ofrece los mismos tipos que un reporte (`ANIMAL_TYPE_OPTIONS`): Perros, Gatos, Aves, Peces, Reptiles y Mamíferos. «Otros» no decía para qué animales era el evento.
  - `EVENT_SPECIES` se arma con `ANIMAL_TYPE_OPTIONS` y `animalTypePlural`, para no repetir la lista.
  - **Backend (kadesh-back)**: `PET_EVENT_SPECIES_OPTIONS = ANIMAL_TYPE_OPTIONS`, como `RescueOrganization.species`. No hay migración: `species` es JSON y Keystone solo valida lo que llega.
  - **Eventos viejos con `other`**: la ficha lo sigue mostrando como «Otros» (`eventSpeciesLabels`). Al editarlos, el formulario lo quita (`knownEventSpecies`), porque ya no hay casilla para desmarcarlo y el backend lo descarta.
- Archivos: src/components/events/constants.ts, src/components/events/EventDetail.tsx, src/components/events/form/eventFormModel.ts; kadesh-back: models/Pet/PetEvent/constants.ts, models/Pet/PetEvent/README.md
- GraphQL: ninguna (`species: [String!]` no cambia; cambian los valores aceptados).
- Móvil: [prompt](../mobile-sync/2026-11-10-eventos-especies-tipos-de-animal.md). También se actualizaron los prompts pendientes `2026-11-04-eventos-publicar.md` y `2026-11-04-eventos-ver-y-asistir.md`, para que no lleven la lista vieja.

## 2026-11-10 · feat: correo «Tu reporte ya está publicado» y enlaces directos a «Agregar registro» e «Impulsar en Facebook»
- Rama: feat/correo-reporte-publicado (aquí y en kadesh-back)
- Qué cambió y por qué:
  - **Correo al terminar un reporte (kadesh-back)**: quien publicaba no recibía nada. Ahora, con el primer registro del animal y ya con las fotos, el dueño recibe un correo con:
    - la tarjeta para compartir (`/animales/{slug}/og`) y los datos del animal;
    - «Qué puedes hacer ahora»: compartir (WhatsApp y Facebook), agregar registros, editar, alertas de zona y avisos por WhatsApp. Si ya los tiene activos, se lo dice en vez de ofrecerlos;
    - «Impulsar en Facebook», solo para `lost` y `found`, con las reglas de texto de `promotion/README.md`.
    - No sale al usuario de automatización, a cuentas anonimizadas o suspendidas, ni a reportes unidos a otro.
    - Detalle y motivos en kadesh-back `models/Pet/Animal/README.md` (2026-11-10).
  - **Enlaces directos en la ficha**: `/animales/{slug}?accion=registro` abre «Agregar registro» y `?accion=impulsar` abre «Impulsar en Facebook».
    - Sin sesión pasa por el login y vuelve al mismo enlace.
    - Si quien entra no puede editar, o el estado no se puede impulsar, la ficha se ve normal.
    - El parámetro se quita al abrir, para que al recargar no se repita. El `replace` que corrige el slug lo conserva.
    - Constantes en `ANIMAL_DETAIL_ACTION` (`animals/constants.ts`), las mismas que usa el backend.
- Archivos: src/components/animals/constants.ts, src/components/animals/detail/hooks/useDetailAction.ts (nuevo), src/components/animals/detail/index.ts, src/components/animals/detail/LogTimeline.tsx, src/components/animals/promotion/{PromoteReportBanner.tsx, README.md}, src/app/animales/[slug]/page.tsx
- GraphQL: ninguna (el correo es del backend; la web no cambia queries ni mutaciones).
- Móvil: [prompt](../mobile-sync/2026-11-10-correo-reporte-publicado.md) (la app abre los enlaces `/animales` y `/notificaciones` del correo: debe atender `?accion=` y la ruta `/notificaciones/ajustes`, que hoy no tiene).

## 2026-11-10 · fix+feat: blog sin errores de hidratación; columna con lo más leído, relacionados, publicidad y categorías
- Rama: fix/blog
- Qué cambió y por qué:
  - **Hidratación (#418 en `/blog`)**: reproducido en `next dev` con el servidor en UTC y el navegador en México. La tarjeta, la fecha del artículo, «Actualizado el», los comentarios y «Se unió el» usaban `toLocaleDateString('es-MX')` sin zona horaria. Con el servidor en UTC (Workers), una fecha de las 18:00–24:00 de México salía con otro día en cada lado.
    - Ahora todas van en hora de la Ciudad de México con `formatLongDateMx` / `formatShortDateMx` / `dayKeyMx` (`utils/format-date.tsx`). Intl da los números y los nombres de mes son nuestros, para que no cambien entre motores.
    - El año del pie usa `suppressHydrationWarning` solo en ese `<span>`, porque el HTML de ISR puede ser de antes de Año Nuevo.
    - Verificado con `next build && next start` en UTC y el navegador en México, Tokio y Los Ángeles: índice, filtro por categoría y 3 artículos (incluido uno publicado a las 00:08 UTC) sin errores de hidratación.
  - **Reporte de errores**:
    - El listener de `window` se instala al cargar el módulo, antes de hidratar. En un `useEffect` llegaba tarde y se perdían los errores de hidratación del primer pase.
    - Un error de hidratación (#418/#419/#422/#423/#425) en una página que tradujo el navegador (`translated-ltr`/`-rtl`, `<font>`, `_msttexthash`) se manda como `kind: "warning"` (aviso de baja prioridad), no como `script`. La señal se recuerda porque el render de recuperación de React la borra.
    - Probado forzando un desajuste en producción: con traducción sale `warning`; sin ella, `script`. kadesh-back resume `warning` como «Aviso en …» y el panel de Negocios lo etiqueta «Aviso (baja prioridad)».
  - **Diseño del blog**:
    - **Índice:** columna derecha con «Lo más leído» (top 5 por vistas, numerado) y la cuadrícula a 3 por fila.
    - **Artículo:** columna de lectura de ~68ch y, a la derecha, «Artículos relacionados» (sin coincidencias, «Lo más reciente»). Reemplaza al carrusel del final; se borraron `RelatedPostsSlider` y `useRelatedPosts`.
    - **Debajo, en las dos columnas:** el bloque de publicidad del detalle de animal (`BLOG_AD_SLOT`, que sin slot propio usa el del animal) y las categorías con su conteo de publicados, con la activa marcada.
    - Publicidad y categorías se quedan fijas al hacer scroll solo en escritorio con pantalla alta.
    - Todo se pide en el servidor (`fetchMostViewedPosts`, `fetchRelatedPosts`, `fetchBlogCategories`).
  - Mismo cambio en kadesh-business (fechas, reporte, columna y un `AdSlot` propio con anuncios de Kadesh Pet y Food).
- Archivos: src/utils/format-date.tsx, src/components/blog/{BlogSidebar.tsx (nuevo), BlogIndexClient.tsx, BlogCard.tsx, server.ts, types.ts, README.md}, src/components/blog/post/{BlogPostDetail.tsx, BlogPostPageClient.tsx, CommentsSection.tsx}, src/components/blog/post/RelatedPostsSlider.tsx (borrado), src/components/blog/hooks/useRelatedPosts.ts (borrado), src/app/blog/page.tsx, src/app/blog/[url]/page.tsx, src/components/shared/AuthorCard.tsx, src/components/layout/Footer.tsx, src/core/ads.ts, src/utils/activity/{useClientErrorListener.ts, reportClientError.ts, README.md}, CLAUDE.md
- GraphQL: nuevas `GetSidebarPosts` (posts ligeros para la columna) y `GetBlogCategories` (categorías con `postsCount` de publicados), solo lectura y desde el servidor.
- Móvil: [prompt](../mobile-sync/2026-11-10-blog-mas-leidos-y-categorias.md) (lo más leído, relacionados, categorías y fechas en hora de México; la publicidad y la hidratación no aplican).

## 2026-11-09 · chore: skill de diseño Impeccable actualizado a v4.8.2
- Rama: fix/sesion-y-red-resilientes (sin commit; es independiente de ese fix)
- Qué cambió y por qué: `npx impeccable update` pasó el skill de v4.1.1 a v4.8.2. Los scripts `.mjs` se reemplazan por un motor nativo (`scripts/impeccable`, que usa `scripts/bin/<plataforma>/impeccable`, 18 MB) y se agregan los agentes del skill en `.claude/agents/` (revisor final, documentador, productor de imágenes, aplicador de ediciones manuales). Instala además el hook que revisa el diseño después de editar UI, en `.claude/settings.local.json` (local, no se versiona).
- Archivos: .claude/skills/impeccable/ (referencias actualizadas, scripts reemplazados por el motor), .claude/agents/ (nuevo)
- GraphQL: ninguna.
- Móvil: no aplica (herramienta de desarrollo).

## 2026-11-09 · feat: sección «Espacios de rescate» en la portada
- Rama: fix/sesion-y-red-resilientes (sin commit; es independiente de ese fix)
- Qué cambió y por qué: la portada solo hablaba de los espacios de rescate en el muro de Aliados, que no se pinta mientras no haya aliados, y en un enlace de «Cómo funciona». Ahora tienen su sección, entre Historias y Aliados:
  - **Texto**: H2 «Tu rescate en orden, desde que llega hasta que se va a casa», respuesta directa, los cinco tipos de espacio, tres puntos (equipo con roles, solicitudes de adopción, perfil verificado), **Activar mi espacio de rescate** y «Ver espacios verificados».
  - **Vitrina** (`RescueJourney`): la ficha de ejemplo de Bruno, marcada «Ejemplo», con su recorrido. Llega, recibe una vacuna con recordatorio por WhatsApp, se publica en adopción, le aprueban una solicitud y su cartilla pasa de «Refugio Colibrí» a «Familia Ruiz». Al entrar en pantalla los pasos aparecen uno a uno y la etapa cambia con las etiquetas reales de la ficha interna. Sin JS o con «reducir movimiento» se ve el estado final.
  - **Aliados** queda como la prueba de la sección: pierde su recuadro «¿Rescatas? Únete como aliado», que repetía el botón, y pasa a fondo blanco para alternar con la nueva sección.
  - Revisado con capturas en escritorio, móvil (390 px, sin desborde horizontal) y modo oscuro. tsc, ESLint y el detector de diseño, limpios.
- Archivos: src/components/home/RescueSpacesSection.tsx (nuevo), src/components/home/RescueJourney.tsx (nuevo), src/components/home/index.ts, src/components/home/AlliesSection.tsx, src/components/home/README.md, src/components/rescue/README.md, src/app/page.tsx
- GraphQL: ninguna.
- Móvil: no aplica (sección de la portada; la app abre las páginas de marketing en el navegador).

## 2026-11-09 · fix: sesión y consultas que aguantan cortes de red; sin ruido de «Error de conexión»
- Rama: develop
- Qué cambió y por qué: Operaciones registraba «Error de conexión en AuthenticatedItem» (`Failed to fetch` / Safari `Load failed`) en la ficha y el blog, y lo mismo en GetAnimal, GetPosts, NotificationUnreadCount, ProfileNavCounts… La mayoría eran bots sin sesión que cierran la página a media carga, o celulares que pierden señal. Además, con sesión válida y la red caída al cargar, `/perfil` y otras pantallas **mandaban al login**: el fallo de red se tomaba como "sin sesión".
  - **Sin token no se pide la sesión**: `UserProvider` no manda `AuthenticatedItem` si no hay `keystonejs-session-token`. La API vive en otro sitio (`*.up.railway.app`), así que su cookie no viaja y sin token la respuesta siempre es `null`. NotificationUnreadCount y ProfileNavCounts ya se saltaban sin usuario; ahora tampoco hay usuario sin token.
  - **«No se pudo verificar» ≠ «sin sesión»**: `fetchSessionUser` devuelve `ok` o `unreachable`. Con red caída, la sesión queda `sessionPending`: se ve como invitado (o el usuario que ya había) y nadie sale al login. Se reintenta en silencio al volver la red (`online`), al volver la pestaña (`visibilitychange`) y a los 15/30/60 s. Las pantallas con sesión (`ProfileShell`, reportar, eventos, registro de veterinaria) esperan con `loading || sessionPending`.
  - **Reintentos**: `queryRetryLink` (`RetryLink`) reintenta solo consultas, nunca mutaciones: hasta 3 veces con backoff exponencial y jitter, ante "Failed to fetch" o 502/503/504. Va debajo de `requestErrorLink`, que solo ve el error final.
  - **Reporte**: no se reportan errores de red cancelados (`AbortError`: pantalla desmontada o cambio de ruta; Apollo + `apollo-upload-client` abortan el fetch al desuscribirse), con la página yéndose (`pagehide`), oculta o sin red. Tampoco los recuperados en un reintento ni los de bots. Solo se reporta si fallan todos los reintentos con la persona en línea y la página visible.
  - **Recuperación**: al volver la red o la pestaña, `ApolloProviderWrapper` vuelve a pedir solo las consultas activas que quedaron en error de red.
  - **Ficha**: un refetch fallido ya no esconde la ficha si había datos en caché. Sin datos, sale «No se pudo cargar» con «Reintentar» y se carga sola al volver la red.
  - Mismo cambio en kadesh-business (cliente Apollo, sesión, reporte y filtro de bots).
  - Verificado con Chrome headless por DevTools Protocol contra el dev server, simulando un Chrome normal para que el filtro de bots no tape los resultados:
    - Sin token no sale `AuthenticatedItem`; con token, sí.
    - Offline a media carga sale «No se pudo cargar», sin reporte, y la ficha se recupera sola al volver la red.
    - Salir a media carga no reporta nada.
    - Con red, si fallan los 4 intentos, sí reporta uno; si un reintento sale bien, no reporta.
    - Con token y la sesión caída por red, `/perfil` no manda al login; con token inválido confirmado, sí.
- Archivos: src/utils/network.ts (nuevo), src/utils/sessionToken.ts (nuevo), src/providers/queryRetryLink.ts (nuevo), src/providers/apollo-client.ts, src/providers/ApolloProviderWrapper.tsx, src/utils/getAuthUser.ts, src/utils/UserContext.tsx, src/utils/activity/requestErrorLink.ts, src/utils/activity/README.md, src/app/animales/[slug]/page.tsx, src/app/animales/nuevo/page.tsx, src/app/veterinarias/registro/page.tsx, src/components/events/form/EventFormPage.tsx, src/components/profile/shell/ProfileShell.tsx
- GraphQL: ninguna (misma `AuthenticatedItem`).
- Móvil: [prompt](../mobile-sync/2026-11-09-sesion-y-red-resilientes.md).

## 2026-11-09 · fix: el mapa sin WebGL ya no tumba la ficha del animal; ciclo de vida de los mapas
- Rama: develop
- Qué cambió y por qué: Operaciones registraba «Se cayó la pantalla» en `/animales/[slug]` con `Error: {"requestedAttributes":…}`. Es el `throw` de MapLibre cuando no puede crear el contexto WebGL. Los 22 casos venían de IPs de Meta (crawler de vista previa con Chrome/139 headless, sin GPU ni sesión). Además, en `/veterinarias` salían «reading 'getZoom' / '_leaflet_pos' / 'jumpTo'» por llamadas al mapa después de quitarlo.
  - **Prueba de WebGL** antes de crear cualquier mapa (`utils/webgl.ts`, con los mismos atributos que pide MapLibre). Sin WebGL no se baja Leaflet/MapLibre ni se crea el mapa: sale `MapFallback` con la zona y «Ver en Google Maps».
  - **`createFreeMap`** (`components/shared/free-map.ts`) reemplaza el `L.map` + `attachFreeMapBaseLayer` de cada componente: nunca lanza (try/catch) y avisa con `onUnavailable`. La capa de MapLibre es una subclase segura del plugin (`free-map-layer.ts`). Si `new maplibregl.Map()` falla o MapLibre emite después un `error` de WebGL, queda inerte y el componente cambia al respaldo.
  - **Ciclo de vida**: la capa segura revisa que siga montada en sus callbacks diferidos (throttle, `requestAnimationFrame`, `moveend`), que eran los `getZoom`/`jumpTo` de `null`. `isMapAlive()` protege frames, timeouts, ResizeObserver y efectos; `destroyMap()` cancela el cierre pendiente de la animación de zoom y quita el mapa sin lanzar (el `_leaflet_pos`). Los `requestAnimationFrame` se cancelan en el cleanup.
  - **Ficha**: `AnimalLocationMap` carga `LogMap` con `next/dynamic` (`ssr: false`) y lo envuelve en `MapErrorBoundary`. Si el mapa truena, solo cae el mapa y fotos, datos, contacto y botones siguen. `LogMap` sale del barrel para no meterlo estático al bundle.
  - **Los demás mapas** (directorios de animales y veterinarias, ficha de veterinaria, eventos, selector de ubicación, zona de alertas) usan el mismo hook (`useFreeMapStack`), `createFreeMap` y su respaldo. En el selector de ubicación, «Usar mi ubicación» y la búsqueda siguen funcionando sin mapa.
  - **Reporte de errores**: `reportClientError` ya no manda errores de falta de WebGL ni de bots (UA de crawlers y vistas previas, `HeadlessChrome`, `navigator.webdriver`). El crawler de Meta con UA normal lo descarta kadesh-back por rango de IP (`utils/security/knownCrawlers.ts`, cambio aparte en ese repo).
  - Verificado con Chrome headless y WebGL desactivado (`--disable-webgl --disable-3d-apis`): la ficha sale completa con el respaldo, sin errores en consola. Con WebGL el mapa se dibuja igual que antes.
- Archivos: src/utils/webgl.ts (nuevo), src/components/shared/free-map.ts, src/components/shared/free-map-layer.ts (nuevo), src/components/shared/useFreeMapStack.ts (nuevo), src/components/shared/MapFallback.tsx (nuevo), src/components/shared/MapErrorBoundary.tsx (nuevo), src/components/animals/detail/AnimalLocationMap.tsx (nuevo), src/components/animals/detail/LogMap.tsx, src/components/animals/detail/LogTimeline.tsx, src/components/animals/detail/MapModal.tsx, src/components/animals/detail/index.ts, src/components/animals/AnimalsMap.tsx, src/components/animals/nuevo/LocationPicker.tsx, src/components/events/EventMap.tsx, src/components/veterinaries/VeterinariesMap.tsx, src/components/notifications/AlertZoneMap.tsx, src/utils/activity/reportClientError.ts, src/utils/activity/useClientErrorListener.ts, src/utils/activity/index.ts, src/utils/activity/README.md
- GraphQL: ninguna.
- Móvil: no aplica (la app dibuja el mapa con `@maplibre/maplibre-react-native`, nativo: sin WebGL de navegador, sin Leaflet y sin crawlers de vista previa).

## 2026-11-09 · feat: difusión pagada del reporte en Facebook e Instagram (sin lucro, por WhatsApp)
- Rama: feat/difusion-pagada
- Qué cambió y por qué: quien reporta una mascota puede pagar un anuncio para que más gente de su zona vea el reporte. Que no parezca negocio ni estafa (a quien pierde una mascota le escriben estafadores pidiendo dinero).
  - **Ficha del animal**: aviso «Impulsar en Facebook», solo para quien puede editar el reporte (`canEditAnimal`) y si está `lost` o `found`. Recuerda que el reporte ya se publicó gratis en la página de Facebook.
  - **Formulario** (`Sheet`): presupuesto ($150/$300/$500 o libre entre $100 y $5,000) y días (3/5/7). Lo elegido es lo que se transfiere y lo que va al anuncio, sin renglones extra.
  - **Promesa antes de pagar**:
    - KADESH no cobra nada: el 100 % va a Meta.
    - No es una donación.
    - Comprobantes de Meta y avances por WhatsApp.
    - Si aparece, se pausa y se devuelve lo no gastado.
    - No garantiza encontrarlo.

    Aviso antiestafa: solo el WhatsApp oficial; KADESH nunca escribe primero para cobrar ni pide datos de tarjeta. Casilla «Entiendo que el pago es solo para el anuncio…».
  - **WhatsApp**: «Solicitar por WhatsApp» abre el número oficial con el mensaje armado (folio `KP-<6 del reporte>-<4 al azar>`, enlace, zona, días y presupuesto). Después se ven el folio y los siguientes pasos.
  - **Nada en el servidor**: no se guarda la solicitud, ni comprobantes, ni datos bancarios. La CLABE, el comprobante, los recibos de Meta, los avances y la devolución van por WhatsApp. El proceso manual está en el README de la feature.
  - **Términos**: nueva §6 «Difusión pagada de reportes en Facebook e Instagram» (las siguientes se renumeran). §5 aclara que las donaciones no incluyen esta difusión.
- Archivos: src/components/animals/promotion/ (carpeta nueva: constants.ts, promotionRequest.ts, PromoteReportBanner.tsx, PromotionSheet.tsx, index.ts, README.md), src/app/animales/[slug]/page.tsx, src/app/terminos/page.tsx
- GraphQL: ninguna.
- Móvil: [prompt](../mobile-sync/2026-11-09-difusion-pagada.md).

## 2026-11-06 · feat: «Adopciones» en el perfil (ver, seguir y editar mis solicitudes)
- Rama: feat/espacios-de-rescate
- Qué cambió y por qué: quien enviaba una solicitud de adopción solo veía su estado en la ficha del animal. Ahora tiene dónde seguirla y corregirla.
  - **Adopciones** en «Mis animales» (`/perfil?tab=adopciones`): sus solicitudes con foto, estado y quién cuida al animal, con filtros Abiertas/Todas.
  - **Detalle** (`&solicitud=<id>`):
    - qué sigue;
    - «Cómo va»: Enviaste tu solicitud → En revisión → Aprobada → Llega a casa, o cómo terminó;
    - el mensaje de quien cuida al animal;
    - lo que respondió;
    - acciones: Editar (solo «Enviada»), Ver ficha, Retirar y Ver su cartilla al adoptar.
  - **Editar**: es el mismo formulario, prellenado. Solo mientras nadie la ponga en revisión; al guardar se avisa a quien cuida al animal.
  - En la ficha, el aviso «Tu solicitud» tiene **Ver solicitud**.
  - Los avisos de su solicitud (`adoption.application_updated`) abren el detalle.
- Archivos:
  - Nuevos: `src/components/adoption/MyAdoptionApplicationsSection.tsx` y `MyAdoptionApplicationDetail.tsx`.
  - Adopción (`src/components/adoption/`): `AdoptionApplicationModal.tsx` (modo edición), `AdoptionApplyBanner.tsx`, `format.ts`, `queries.ts`, `types.ts`, `hooks/useAdoptionActions.ts`, `index.ts` y `README.md`.
  - Perfil: `src/app/(cuenta)/perfil/page.tsx`, `src/components/profile/shell/profileNav.ts` y `ProfileShell.tsx`.
  - Además: `src/core/routes.ts` (`profileAdoptions`, `profileAdoption`) y `src/utils/activity/clientContext.ts` (`solicitud`).
- GraphQL (kadesh-back, sin migración):
  - Mutación nueva `editAdoptionApplication(applicationId, input)`. No es `updateAdoptionApplication`, que es el CRUD de Keystone.
  - Regla de límite `adoption_application_edit_user`: 20 ediciones al día.
  - Los avisos a quien la envió llevan a `/perfil?tab=adopciones&solicitud=<id>`.
  - Operaciones nuevas del front: `MyAdoptionApplications`, `MyAdoptionApplicationDetail` y `EditAdoptionApplication`.
- Móvil: [prompt](../mobile-sync/2026-11-06-mis-solicitudes-de-adopcion.md)

## 2026-11-06 · fix: errores legibles en toda la web y «Guardar perfil» del espacio de rescate
- Rama: feat/espacios-de-rescate
- Qué cambió y por qué: al verificar un espacio desde Operaciones salió el error crudo de Keystone («RescueOrganization.name: value must not be empty…»). Al guardar el perfil del espacio salió «'other' is not an accepted option». La causa del primero estaba en el backend, que ya quedó corregido. El segundo era de la web:
  - **Perfil del espacio**: los espacios activados con los chips viejos tienen `species` con `other`. El formulario ya no lo mostraba, pero lo reenviaba, y Keystone rechaza el guardado entero (valida lo que llega, antes de los hooks). Ahora `knownRescueSpecies` deja solo los tipos de `ANIMAL_TYPE_OPTIONS`, al cargar y al guardar.
  - **Un solo traductor de errores**, `kadesh/utils/errorText` (`friendlyErrorText`, igual al de kadesh-business):
    - quita la etiqueta «Lista.campo:» de cada viñeta;
    - muestra solo mensajes que parezcan español y no sean técnicos;
    - cambia los de Keystone por uno genérico («Falta un dato obligatorio.», «Una de las opciones elegidas ya no existe…»), y sin red dice «No hay conexión…».
  - Lo usan `petErrorMessage`, `adoptionErrorMessage`, `claimErrorMessage`, `graphqlErrorMessage` (citas), `friendlyAuthError` (su último caso), los formularios de reporte (nuevo y editar), los eventos, el alta de veterinaria, las bitácoras, los avisos (WhatsApp y zona), el blog, la ubicación recordada y las secciones de ventas que mostraban `err.message`.
  - Stripe (planes) va con `locale: "es"`: sus errores de tarjeta llegan en español y se muestran tal cual.
  - El README de rescate dice que la verificación se hace en Operaciones de kadesh-business.
- Archivos:
  - Nuevo: `src/utils/errorText.ts`.
  - Rescate: `src/components/rescue/RescueProfileForm.tsx`, `src/components/rescue/constants.ts` y `src/components/rescue/README.md`.
  - Mascotas y adopción: `src/components/pets/utils.ts` y `src/components/adoption/format.ts`.
  - Auth: `src/components/auth/authErrors.ts`.
  - Animales: `src/components/animals/nuevo/NewAnimalForm.tsx`, `EditAnimalForm.tsx`, `claim/useAnimalClaims.ts`, `detail/AddLogModal.tsx` y `hooks/useLostAnimals.ts`.
  - Veterinarias: `src/components/veterinaries/appointments.ts` y `RegisterVeterinaryForm.tsx`.
  - Eventos: `src/components/events/form/EventForm.tsx`.
  - Avisos: `src/components/notifications/WhatsappNotificationsCard.tsx` y `AlertSettingsForm.tsx`.
  - Blog: `src/components/blog/BlogSection.tsx` y `CategorySection.tsx`.
  - Ubicación: `src/utils/useRememberedLocation.ts`.
  - Ventas: `src/components/profile/sales/SalesSection.tsx`, `agregar-vendedor/AgregarVendedorSection.tsx`, `obtener-clientes/ObtenerClientesSection.tsx`, `planes/hooks/useSubscriptionPayment.ts` y `planes/StripeSubscriptionWrapper.tsx`.
  - Docs móvil: `docs/mobile-sync/2026-11-05-espacios-de-rescate.md` (regla de `species`).
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-06-errores-legibles.md)

## 2026-11-05 · feat: solicitudes de adopción y traspaso de mascotas con código
- Rama: feat/espacios-de-rescate
- Qué cambió y por qué: Fase 3 de los espacios de rescate, más una forma de pasar una mascota de cuenta que sirve a cualquiera.
  - **Solicitudes de adopción** (`components/adoption`):
    - En un animal «En adopción», **Quiero adoptarlo** abre un cuestionario corto: vivienda, si es propia o rentada (y si permiten mascotas), patio, niños, horas solo, otros animales, experiencia y dos compromisos. Sin sesión, pide entrar y vuelve al formulario.
    - Quien la envió ve su estado en la ficha y puede retirarla.
    - Quien publicó al animal (o su equipo) las ve en la ficha («Solicitudes de adopción») y en la nueva vista **Solicitudes** del espacio. Las pone en revisión, las aprueba o las rechaza con un mensaje que le llega a la persona, y **completa la adopción**.
    - Al completar, la cartilla del animal (o una nueva con los datos del reporte) pasa a la cuenta del adoptante, el reporte queda «Adoptado» y las demás solicitudes se cierran con un aviso amable.
  - **Traspaso con código** (`components/pets`):
    - El dueño principal (**Traspasar** en la cartilla) o admin/coordinación de un espacio (**Entregar con código** en la ficha) generan un código como «7KQ2-M9XA», que vale 7 días y se usa una vez. Se copia, se manda por WhatsApp o va como enlace.
    - Quien la recibe usa **Recibir con código** en Mis mascotas (o abre el enlace), ve qué mascota es y quién se la da, y la acepta. La mascota llega con su cartilla completa y deja la cuenta anterior (y su familia, o el espacio).
    - Así el espacio entrega en adopción sin necesitar el correo de quien adopta. El backend limita los intentos para que nadie adivine códigos.
  - Avisos nuevos en la campana: `adoption.application_received`, `adoption.application_updated` y `pet.transfer_redeemed`.
- Archivos:
  - `src/components/adoption/` (carpeta nueva): `constants.ts`, `types.ts`, `queries.ts`, `format.ts`, `hooks/useAdoptionActions.ts`, `hooks/useMyAdoptionApplication.ts`, `AdoptionApplyBanner.tsx`, `AdoptionApplicationModal.tsx`, `AdoptionApplicationsPanel.tsx`, `AdoptionApplicationList.tsx`, `AdoptionApplicationCard.tsx`, `AdoptionDecisionModal.tsx`, `index.ts` y `README.md`.
  - `src/components/rescue/`: `RescueApplicationsView.tsx` (nuevo), `RescueManagePanel.tsx`, `RescuePetPanel.tsx`, `RescueSummaryView.tsx`, `constants.ts` y `README.md`.
  - `src/components/pets/`: `TransferPetModal.tsx`, `ReceivePetModal.tsx` y `transferCode.ts` (nuevos), más `PetDetail.tsx`, `MyPetsSection.tsx`, `queries.ts`, `types.ts`, `index.ts` y `README.md`.
  - `src/components/notifications/`: `constants.ts`, `inbox.ts` y `NotificationList.tsx`.
  - Además: `src/app/animales/[slug]/page.tsx` y `src/core/routes.ts`.
- GraphQL (kadesh-back, requiere `yarn migrate`):
  - Listas nuevas `AdoptionApplication` y `PetTransfer`.
  - Mutaciones nuevas: `submitAdoptionApplication`, `reviewAdoptionApplication`, `withdrawAdoptionApplication`, `completeAdoptionApplication`, `createPetTransferCode`, `cancelPetTransferCode`, `previewPetTransferCode` y `redeemPetTransferCode`.
  - Operaciones del front: `MyAdoptionApplication`, `AnimalAdoptionApplications`, `RescueAdoptionApplications`, `SubmitAdoptionApplication`, `ReviewAdoptionApplication`, `WithdrawAdoptionApplication`, `CompleteAdoptionApplication`, `PetTransferCodes`, `CreatePetTransferCode`, `CancelPetTransferCode`, `PreviewPetTransferCode` y `RedeemPetTransferCode`.
- Móvil: [solicitudes](../mobile-sync/2026-11-05-solicitudes-de-adopcion.md) · [traspaso con código](../mobile-sync/2026-11-05-traspaso-de-mascotas-con-codigo.md)

## 2026-11-05 · feat: fichas de rescate con cartilla, «Se quedó conmigo» y adopción
- Rama: feat/espacios-de-rescate
- Qué cambió y por qué: Fase 2 de los espacios de rescate. El equipo de un espacio lleva la cartilla de cada animal a su cargo y, al adoptarse, la cartilla pasa a la familia.
  - **Fichas** (`/perfil?tab=rescate&org=<id>&vista=fichas`):
    - Cada ficha es la cartilla de siempre (fotos, vacunas y demás registros, recordatorios) sin dueños: la ve el equipo, y quien es hogar temporal solo ve las suyas.
    - Lista con etapa, hogar temporal, estado de su reporte y próximo recordatorio. Filtro por etapa y «Nueva ficha».
    - En la ficha se cambian la etapa, la fecha de llegada y el hogar temporal, se publica en adopción o como rescatado, y se completa la adopción.
    - La sección «Animales» se renombró «Publicados»; cada reporte ahí tiene «Crear ficha» o «Ver ficha».
  - **Publicar desde la ficha**: si ya tiene reporte, solo le agrega la bitácora; si no, pide la zona y crea el reporte a nombre del espacio con los datos y fotos de la ficha.
  - **Completar adopción**: por correo de una cuenta existente. La cartilla, con vacunas y recordatorios, pasa a quien adopta como dueño principal, sale del espacio y el reporte queda «Adoptado». En su cartilla se ve «Adoptado con <espacio>» y le llega `pet.adoption_completed`.
  - **«Se quedó conmigo»** en la ficha pública: quien publicó un reporte sin espacio lo pasa a su cartilla y el reporte se cierra «En familia».
  - Los recordatorios de una ficha les llegan a admin, coordinación y al hogar temporal, con enlace a la ficha.
- Archivos: src/components/rescue/{RescuePetsView.tsx,RescuePetPanel.tsx,PublishRescuePetModal.tsx,CompleteAdoptionModal.tsx (nuevos),RescueManagePanel.tsx,RescueAnimalsView.tsx,RescueSummaryView.tsx,constants.ts,queries.ts,types.ts,README.md}, src/components/pets/{PetDetail.tsx,PetFormModal.tsx,queries.ts,types.ts,index.ts,README.md}, src/components/animals/{queries.ts,detail/KeepAnimalButton.tsx (nuevo),detail/index.ts,detail/hooks/useAnimalDetail.ts}, src/app/animales/[slug]/page.tsx, src/components/notifications/{constants.ts,inbox.ts,NotificationList.tsx}, src/core/routes.ts
- GraphQL (kadesh-back, requiere `yarn migrate`):
  - `Pet` gana `organization`, `stage`, `intakeDate`, `fosterMember`, `publicReport`, `adoptedFromOrganization`, `adoptedAt` y `viewerRole`; `RescueOrganization.pets`.
  - Mutaciones nuevas: `convertAnimalToPet`, `publishRescuePet` y `completeRescueAdoption`.
  - En el front, queries y mutaciones nuevas: `RescuePets`, `ConvertAnimalToPet`, `KeepAnimal`, `PublishRescuePet` y `CompleteRescueAdoption`. `PetDetail` pide los campos de la ficha; `GetAnimal` y `RescueOrganizationAnimals` piden `pet { id }`.
- Móvil: [prompt](../mobile-sync/2026-11-05-fichas-de-rescate-y-adopcion.md)

## 2026-11-05 · fix: tarjeta para compartir de organizaciones en la zona segura
- Rama: feat/espacios-de-rescate
- Qué cambió y por qué: la tarjeta de `/organizaciones/<slug>` pasa a las piezas comunes de `kadesh/core/og-card`, igual que las de animales, veterinarias y eventos en el hotfix `fix/ficha-animal-og-y-lint`. El contenido va centrado en la columna de 760 px (Facebook en móvil recorta los lados): logo arriba, nombre (máx. 2 líneas), «Verificado» con la ciudad y las cifras, y el pie «KADESH · pet.kadesh.com.mx». WhatsApp recibe la variante de 600×315 (94–255 KB) y la tarjeta queda 10 min en la caché del edge. `?formato=logo` (512×512 para el JSON-LD) sigue igual.
- Archivos: src/app/organizaciones/[slug]/og/route.tsx
- GraphQL: ninguna.
- Móvil: no aplica (imagen OG para compartir).

## 2026-11-05 · chore: ESLint instalado y en verde (el CI ya lo pedía)
- Rama: fix/ficha-animal-og-y-lint (hotfix)
- Qué cambió y por qué: el CI corre `pnpm lint` en cada PR, pero ESLint nunca estuvo instalado ni configurado: `next lint` no revisaba nada. Ahora:
  - `eslint` 9 + `eslint-config-next` 15.5.28 (misma versión que `next`) + `@eslint/eslintrc`, con `eslint.config.mjs` en formato plano (`next/core-web-vitals` y `next/typescript`). Se quedó en ESLint 9 porque `eslint-config-next` 15 no soporta la 10.
  - `pnpm lint` pasa de `next lint` (obsoleto desde Next 15.5) a `eslint .`. Se excluyen `.claude/` y `.cursor/` (scripts de skills de terceros).
  - `next.config.ts`: `eslint.ignoreDuringBuilds`. Con ESLint instalado, `next build` también lo correría y cualquier aviso nuevo podría tumbar un deploy desde local. El lint es un paso propio del CI.
  - Se corrigieron los 19 errores que ya había, sin cambiar comportamiento: `any` con tipos reales (`useLostAnimals`, `useSubscriptionPayment`, `getAuthUser` → `AuthenticatedItem`, `blog/types` → tipo del `DocumentRenderer`, `AutocompleteOption` → `unknown` con un helper `optionText`), comillas escapadas (`&quot;`, mismo glifo), `<a href="/blog">` → `<Link>` en Conócenos, `@ts-ignore` → `@ts-expect-error`, `let` → `const`, interfaz vacía → alias.
  - Resultado: 0 errores, 38 avisos (variables sin usar y dependencias de hooks; no bloquean).
- Archivos: package.json, pnpm-lock.yaml, eslint.config.mjs (nuevo), next.config.ts, CLAUDE.md, src/app/conocenos/page.tsx, src/components/animals/{detail/AddLogModal.tsx,hooks/useLostAnimals.ts}, src/components/blog/types.ts, src/components/landing/Testimonials.tsx, src/components/profile/sales/planes/hooks/useSubscriptionPayment.ts, src/components/shared/{Autocomplete.tsx,free-map.ts}, src/providers/apollo-client.ts, src/utils/{activity/track.ts,getAuthUser.ts}
- GraphQL: ninguna.
- Móvil: no aplica (herramientas de la web).

## 2026-11-05 · fix: tarjetas para compartir — vista previa de WhatsApp vacía y recorte de Facebook
- Rama: fix/ficha-animal-og-y-lint (hotfix)
- Qué cambió y por qué:
  - **WhatsApp**: el enlace de una ficha salía solo con el dominio (sin foto ni título); en Facebook sí. El HTML ya traía bien los metadatos (`og:*` en el `<head>` también para el agente de WhatsApp). El problema era la imagen OG: PNG de 1200×630 de **925 KB** que se regeneraba en cada petición (~4 s: pedir los datos, bajar la foto original de S3 y renderizar). WhatsApp arma la vista previa en el teléfono de quien comparte, con poco tiempo y un tope de peso (~300 KB). Ahora a WhatsApp (agente `WhatsApp/…`; Signal se presenta igual) se le sirve la misma tarjeta a la mitad, 600×315. Se maqueta directo a ese tamaño escalando cada medida del JSX: con `transform: scale()` Satori recortaba mal los textos con elipsis. Facebook y los demás siguen recibiendo 1200×630. `?v=wa` fuerza la variante. Respuesta con `Vary: User-Agent`.
  - **Caché**: cada tarjeta se guarda 10 min en la caché del edge de Cloudflare (Cache API, una entrada por variante y parámetros). Un reporte se comparte muchas veces seguidas y ya no se vuelve a renderizar cada vez. En `next dev` no hay caché.
  - **Recorte de Facebook**: en móvil Facebook muestra la tarjeta a ~1.3:1 y se perdían ~190 px por lado (se leía «ido» y «rmes» en vez de «Perdido» y «Hermes»). Ahora todo va centrado en una columna de 760 px; los lados solo llevan fondo. La marca pasó de la esquina a un pie «KADESH · pet.kadesh.com.mx». Títulos con `lineClamp` y tamaño según el largo, y lugares largos con elipsis, para que nada se salga de la columna.
  - Las tres tarjetas (animales, veterinarias, eventos) usan las piezas comunes de `kadesh/core/og-card` (variante, render, caché, foto, pie). La descarga de foto que estaba copiada en dos rutas quedó en un solo lugar. La de organizaciones se migra igual en `feat/espacios-de-rescate`, que todavía no sale.
  - Probado con las rutas reales empaquetadas y datos simulados (cortos y muy largos): con el recorte de Facebook no se pierde nada. Las versiones de WhatsApp pesan 117–276 KB, contra 320–860 KB las de 1200×630. Las siguientes peticiones salen de caché sin llamar a la API.
  - Pendiente de comprobar en WhatsApp y Facebook después de desplegar. WhatsApp guarda en el teléfono la vista previa de cada URL, así que hay que probar con otra ficha o con la URL más `?w=1`. En Facebook, «Volver a extraer» en el Depurador de contenido compartido.
- Archivos: src/core/og-card.tsx (nuevo), src/app/{animales,veterinarias,eventos}/[slug]/og/route.tsx
- GraphQL: ninguna.
- Móvil: no aplica (imágenes OG para compartir; las genera la web para cualquier enlace).

## 2026-11-05 · fix: historial y mapa siempre visibles en la ficha del animal; señas con «Ver más»
- Rama: fix/ficha-animal-og-y-lint (hotfix)
- Qué cambió y por qué: en escritorio la ficha ocupa la pantalla y la fila de datos tomaba todo el alto que pedía su contenido. Con señas particulares largas, el historial y el mapa (lo más importante del reporte) quedaban aplastados a unos pocos píxeles.
  - **Señas particulares** recortadas a 4 líneas (3 en escritorio) con «Ver más / Ver menos». El botón solo aparece si el texto de verdad no cabe (se mide con `ResizeObserver`).
  - **Grid de escritorio**: el historial y el mapa tienen alto mínimo (20rem) y la ficha cede espacio antes que ellos. Si no le alcanza, hace scroll dentro de su tarjeta y el borde inferior se desvanece para avisar que hay más (`.kadesh-scroll-fade`, animación ligada al scroll, sin JS). Con el anuncio lateral (xl) la fila no baja de 284px.
  - **Veterinarias cercanas** pasan bajo la foto en escritorio, para dejarle al historial y al mapa todo el alto de la columna derecha. En móvil siguen después del mapa (el orden del DOM no cambia, solo la colocación en el grid).
  - Columna derecha un poco más ancha (1fr : 1.4fr): con la ficha más ancha, «Color» y el aviso de comunidad ocupan menos líneas y en 1920×1050 o 1797×938 cabe completa sin scroll.
  - En pantallas bajas (laptops de 768px) el alto de la vista tiene un piso de 48rem: la página hace scroll en vez de aplastar el contenido.
- Archivos: src/app/animales/[slug]/page.tsx, src/components/animals/detail/{AnimalInfoSection.tsx,NearbyVeterinariesRow.tsx (acepta `className`)}, src/app/globals.css
- GraphQL: ninguna.
- Móvil: [prompt](../mobile-sync/2026-11-05-senas-ver-mas.md) (solo el «Ver más» de las señas; el reacomodo del grid es exclusivo de escritorio).

## 2026-11-05 · fix: las especies de un espacio de rescate son los tipos de animal
- Rama: develop
- Qué cambió y por qué: «¿Qué animales rescatan?» tenía su propia lista (Perros, Gatos, Otros). Ahora usa los tipos de animal de los reportes, `ANIMAL_TYPE_OPTIONS`: Perro, Gato, Ave, Pez, Reptil y Mamífero. El backend también (kadesh-back: `RescueOrganization.species` y su validación usan `ANIMAL_TYPE_OPTIONS`), para que coincidan con los animales que publica. En el perfil público y en la descripción SEO van en plural («Rescata: perros, gatos y aves»).
- Archivos: src/components/animals/constants.ts (`ANIMAL_TYPE_OPTIONS` y `animalTypePlural`, nuevos), src/components/rescue/{constants.ts (`rescueSpeciesPhrase` reemplaza a `RESCUE_SPECIES_OPTIONS` y `rescueSpeciesLabel`),rescue-seo.ts,RescueProfile.tsx,RescueOnboardingForm.tsx,RescueProfileForm.tsx}, docs/mobile-sync/2026-11-05-espacios-de-rescate.md
- GraphQL: ninguna (el campo sigue siendo `[String!]`; solo cambian los valores aceptados).
- Móvil: [prompt](../mobile-sync/2026-11-05-espacios-de-rescate.md) (sigue pendiente; ahí se corrigió la lista de especies).

## 2026-11-05 · feat: espacios de rescate (organizaciones) y Aliados KADESH
- Rama: develop
- Qué cambió y por qué: rescatistas, refugios, hogares temporales, colectivos y asociaciones no tenían dónde organizar a sus animales; publicaban como «voluntario» sin equipo ni perfil. Fase 1 del plan:
  - **Panel** (`/perfil?tab=rescate`, grupo «Rescate»): lista de espacios de la persona, activación en 3 pasos (`/perfil/rescate/activar`) que deja el espacio «En revisión» con la persona como admin, y administración por espacio con Resumen, Animales, Equipo (agregar por correo de una cuenta existente, roles admin/coordinador/voluntario/hogar temporal, quitar o salirse) y Perfil público (logo, portada, contacto, redes, cómo ayudar). Verificación por WhatsApp; la aprueba un admin en Keystone.
  - **Reportes**: «Publicar como» en el nuevo reporte (`?org=<id>` lo preselecciona) y «Publicado por» en la ficha con «Ver perfil» y WhatsApp. El equipo edita los animales del espacio (`viewerCanEdit` del backend). Mientras el espacio está en revisión el público ve el reporte con el autor, sin la organización.
  - **Inicio del panel**: «Requiere atención» avisa al admin si su espacio sigue en revisión o lo rechazaron. Notificaciones nuevas `rescue.submitted`, `rescue.verified`, `rescue.rejected`, `rescue.member_added`.
  - **Público**: directorio `/organizaciones`, perfil `/organizaciones/<slug>` (animales en adopción, rescatados, historias con final feliz, cómo ayudar, contacto) con imagen OG y JSON-LD `NGO`, y `/aliados`. Solo los verificados existen; los demás dan 404.
  - **Aliados en la portada** (`AlliesSection`, después de Historias): muro de logos al estilo de los contribuidores de GitHub, con etiqueta al pasar o enfocar y burbuja «+N». Los marca un admin (`isAlly`) entre los verificados; sin aliados no se pinta.
  - «Cómo funciona» ahora invita a rescatistas a activar su espacio. Sitemap con `/organizaciones`, `/aliados` y cada perfil verificado.
- Archivos: src/components/rescue/ (carpeta nueva: constants.ts, types.ts, queries.ts, server.ts, rescue-seo.ts, rescueWhatsApp.ts, hooks/usePublishableRescueOrgs.ts, RescueSection.tsx, RescueManagePanel.tsx, RescueSummaryView.tsx, RescueAnimalsView.tsx, RescueTeamView.tsx, RescueProfileForm.tsx, RescueOnboardingForm.tsx, RescueByline.tsx, RescueAvatar.tsx, AlliesWall.tsx, AlliesWallFrame.tsx, RescueProfile.tsx, RescueDirectory.tsx, RescueDirectoryFilters.tsx, index.ts, README.md), src/app/(cuenta)/perfil/{page.tsx,rescate/activar/layout.tsx,rescate/activar/page.tsx}, src/app/organizaciones/{page.tsx,[slug]/page.tsx,[slug]/og/route.tsx}, src/app/aliados/page.tsx, src/app/{page.tsx,sitemap.ts}, src/app/animales/nuevo/page.tsx, src/components/home/{AlliesSection.tsx,AlliesWallReveal.tsx,index.ts,HowItWorksSection.tsx,README.md}, src/components/animals/{queries.ts,canEditAnimal.ts,detail/AnimalInfoSection.tsx,detail/hooks/useAnimalDetail.ts,nuevo/NewAnimalForm.tsx}, src/components/notifications/{constants.ts,inbox.ts,NotificationList.tsx}, src/components/profile/{README.md,home/homeModel.ts,home/queries.ts,home/useProfileHome.ts,shell/ProfileShell.tsx,shell/profileNav.ts}, src/core/routes.ts, src/utils/activity/clientContext.ts
- GraphQL (kadesh-back, requiere `yarn migrate`): listas nuevas `RescueOrganization` y `RescueOrganizationMember`; `Animal.organization` y `Animal.viewerCanEdit`; mutaciones `activateRescueOrganization`, `addRescueOrganizationMember`, `setRescueOrganizationMemberRole`, `removeRescueOrganizationMember` (más `updateRescueOrganization` de Keystone); query `rescueAllies`; `petLandingStats.rescueOrganizations`. Queries del front: `MyRescueOrganizations`, `RescueOrganizationDetail`, `RescueOrganizationAnimals`, y de servidor `PublicRescueOrganization`, `PublicRescueAnimals`, `RescueAllies`, `RescueDirectory`, `RescueOrganizationsForSitemap`; `GetAnimal` pide `viewerCanEdit` y `organization`; `ProfileHome` pide `myRescueOrgs`.
- Móvil: [prompt](../mobile-sync/2026-11-05-espacios-de-rescate.md) (panel, equipo, «Publicar como», «Publicado por», notificaciones). Las páginas públicas, los aliados de la portada, el SEO y la OG no aplican: la app abre el perfil en el navegador.

## 2026-11-05 · fix: SEO y GEO de animales y veterinarias (el blog ya estaba bien)
- Rama: feat/eventos
- Qué cambió y por qué (revisión con el HTML real de producción):
  - **Blog**: bien. Lista y posts llegan completos del servidor con título, descripción, canonical, OG y JSON-LD. Sin cambios.
  - **Fichas de animal y de veterinaria**: tenían buenos metadatos, pero el HTML llegaba vacío (se pintan en el navegador): sin texto ni JSON-LD para buscadores e IA que no ejecutan JavaScript. Ahora el `layout` de servidor agrega:
    - Veterinaria: JSON-LD `VeterinaryCare` (dirección, CP, coordenadas, teléfono y, solo con reseñas de KADESH, `aggregateRating`) + migas, y un resumen visible «Datos de la veterinaria».
    - Animal: JSON-LD `WebPage` (foto, fecha) + migas, y un resumen visible «Resumen del reporte» (especie, raza, rasgos, estado y desde cuándo, última ubicación; sin teléfono ni dirección exacta).
  - **Sitemap**: no tenía ninguna ficha de animal (87 en producción) ni de veterinaria (593). Ahora entran todas (menos los reportes unidos a otro), más `/animales/nuevo` y `/veterinarias/registro`.
  - **`/animales` y `/veterinarias`**: usaban el título y la descripción genéricos de la portada y no tenían canonical. Ahora tienen los suyos y JSON-LD (`CollectionPage` + migas): los directorios de cliente se movieron a `AnimalsDirectory.tsx` / `VeterinariesDirectory.tsx` y `page.tsx` quedó como envoltorio de servidor. `/animales/nuevo` («Reporta gratis una mascota perdida o encontrada») y `/veterinarias/registro` («Registra tu veterinaria gratis») tienen metadatos propios.
  - **Descripción en inglés** de las veterinarias importadas de Google («Place located at… Rating: 4.2/5»): ya no se usa en metadatos; el backend ahora la escribe en español («Ubicada en …», kadesh-back `utils/helpers/nearby_petplaces.ts`).
- Archivos: src/app/animales/{page.tsx (envoltorio nuevo),[slug]/layout.tsx,nuevo/layout.tsx (nuevo)}, src/app/veterinarias/{page.tsx (envoltorio nuevo),[slug]/layout.tsx,registro/layout.tsx (nuevo)}, src/components/animals/{AnimalsDirectory.tsx (movido desde app/animales/page.tsx),animal-seo.ts,server.ts,README.md}, src/components/veterinaries/{VeterinariesDirectory.tsx (movido desde app/veterinarias/page.tsx),pet-place-seo.ts,server.ts,README.md}, src/components/shared/PageSummary.tsx (nuevo), src/app/sitemap.ts
- GraphQL: queries de servidor nuevas `AnimalsForSitemap` y `PetPlacesForSitemap`; `GetPetPlaceForShare` pide además `website`, `cp`, `lat` y `lng`.
- Móvil: no aplica (SEO; la app no usa estas páginas).

---

## 2026-11-05 · feat: SEO de eventos — títulos buscables, páginas por estado y municipio, IndexNow
- Rama: feat/eventos
- Qué cambió y por qué:
  - **Títulos**: la ficha se titula con lo que la gente busca: «Campaña de esterilización en Morelia · Gratis · 10 nov» (agrega «Gratis» y la fecha si caben en ~60 caracteres con « | KADESH» y si el título no los dice ya). El `<h1>` sigue siendo el de quien organiza.
  - **Páginas por lugar con URL propia**: `/eventos/en/michoacan` y `/eventos/en/michoacan/morelia`, con título («Eventos para mascotas en Morelia, Michoacán»), un texto con datos (cuántos eventos hay, en cuántos municipios y cuál es el próximo, con fecha y año), JSON-LD `CollectionPage` + `ItemList` + migas y enlaces entre niveles («Eventos por estado» en `/eventos`, «Eventos por municipio» en cada estado). Sin eventos próximos llevan `noindex`. Entran al sitemap las que tienen eventos. Los filtros de estado y municipio ahora navegan a estas rutas y `/eventos?estado=…` redirige (308). La ficha del evento enlaza a su estado y municipio en las migas (visibles y JSON-LD).
  - **IndexNow**: la web sirve la clave en `/indexnow-key.txt`; el backend avisa a Bing al publicar, cancelar o cambiar un evento (ver kadesh-back@feat/pet-events, `utils/seo/indexNow.ts`).
- Archivos: src/components/events/{EventsListingPage.tsx (nuevo),events-seo.ts,searchParams.ts,EventsIndexClient.tsx,EventDetail.tsx,README.md}, src/app/eventos/{page.tsx,en/page.tsx,en/[estado]/page.tsx,en/[estado]/[ciudad]/page.tsx}, src/app/indexnow-key.txt/route.ts, src/core/indexnow.ts, src/app/sitemap.ts, src/core/routes.ts (`events.place`)
- GraphQL: ninguna nueva.
- Móvil: no aplica (SEO). En el backend `en` quedó reservado como slug de evento (no cambia nada para la app).

---

## 2026-11-05 · feat: tarjeta para compartir de eventos como la de animales; SEO y GEO de eventos
- Rama: feat/eventos
- Qué cambió y por qué:
  - Al compartir un evento (WhatsApp, Facebook, X) la tarjeta era solo texto sobre azul. Ahora es como la de animales: la foto o el cartel de portada de fondo con degradado, el tipo de evento (pastilla de su color), el título, la próxima fecha y «y N fechas más», el costo corto («Gratis», «$100») y el lugar. Sin foto, el fondo va del color del tipo; «Cancelado» o «Terminó» cuando aplica. Si la foto no se puede dibujar, se sirve la portada tal cual (mismo plan B que animales).
  - GEO: la ficha lleva bajo el título una frase que se entiende sola: qué, dónde, fecha con año, costo, quién organiza y cupo.
  - SEO: el JSON-LD del organizador lleva `url` (su sitio o su primer perfil), que Google recomienda. `/eventos` suma 4 preguntas frecuentes visibles con su `FAQPage`. La portada suma «¿Dónde encuentro campañas de esterilización o vacunación?» y el JSON-LD de la organización nombra campañas y ferias de adopción.
  - Arreglos: «Síguelos» mostraba «@profile.php» con perfiles de Facebook por número (ahora «Facebook»); «Ciudad de México, Ciudad de México» se muestra una sola vez.
- Archivos: src/app/eventos/[slug]/og/route.tsx, src/app/eventos/page.tsx, src/components/events/{events-seo.ts,format.ts,socialLinks.ts,EventDetail.tsx,README.md}, src/components/home/{constants.ts,HomeJsonLd.tsx}, docs/mobile-sync/2026-11-04-eventos-ver-y-asistir.md
- GraphQL: ninguna
- Móvil: la tarjeta, el JSON-LD y las preguntas no aplican (SEO). Las dos reglas de texto (perfil de Facebook por número y la ciudad repetida) se agregaron al prompt pendiente de [ver y asistir](../mobile-sync/2026-11-04-eventos-ver-y-asistir.md).

---

## 2026-11-05 · feat: cifra de eventos en el hero y cifras con enlace
- Rama: feat/eventos
- Qué cambió y por qué:
  - El hero solo mostraba «20+ veterinarias» como texto. Ahora cada cifra es un enlace: veterinarias → `/veterinarias`; y una nueva de eventos → la sección `#eventos` de la portada.
  - La de eventos es «N eventos registrados»: todos los publicados, también los que ya pasaron. Sale desde 1 (con 0 no aparece) y se redondea hacia abajo con «+» desde 100. Veterinarias sigue redondeada y oculta debajo de 10.
- Archivos: src/components/home/{HeroSection.tsx,README.md}, src/components/events/server.ts (`publishedTotal` en `fetchHomeEvents`), src/app/page.tsx
- GraphQL: `HomeEventsWeek` agrega `publishedEvents: petEventsCount(where: { status: { equals: "approved" } })`.
- Móvil: no aplica (hero de la portada web).

---

## 2026-11-05 · feat: «Los próximos 7 días» de eventos en la portada
- Rama: feat/eventos
- Qué cambió y por qué:
  - La sección de eventos de la portada mostraba solo 3 tarjetas. Ahora tiene una tira de 7 días (HOY, VIE, SÁB…) con **todos** los eventos publicados de México de la semana, sin filtro: puntitos del color de cada tipo por día y, abajo, las tarjetas del día elegido (arranca en el primer día con eventos). Una fecha de varios días sale en cada día que toca.
  - Si la semana viene vacía muestra los 3 siguientes eventos; si no hay ninguno, invita a publicar.
  - Botón **Ver eventos cerca de ti** → `/eventos?cerca=1`: la lista abre con «Cerca de mí» y pide la ubicación (la persona ya lo pidió). «Cerca de mí» ahora también queda en la URL (`cerca=1`) para recargar o compartir.
  - Todo sale del servidor (SEO) y revalida cada 10 min; la ventana es de día completo en hora de CDMX y al hidratar «hoy» se ajusta al día del navegador.
- Archivos: src/components/events/{week.ts (nuevo),server.ts,searchParams.ts,EventsIndexClient.tsx,README.md}, src/components/home/{HomeEventsWeek.tsx (nuevo),UpcomingEventsSection.tsx,README.md}, src/app/page.tsx
- GraphQL: query de servidor nueva `HomeEventsWeek` (`petEventsFeed` con `to` a 7 días y las fechas de la semana con `sessions(where: …)`).
- Móvil: no aplica (portada web; en la app, la lista de eventos ya tiene «Cerca de mí» y la semana va en el Inicio del perfil).

---

## 2026-11-05 · feat: «Los próximos 7 días» en el Inicio del panel
- Rama: feat/eventos
- Qué cambió y por qué:
  - El Inicio no mostraba qué viene en la semana. Ahora, bajo el saludo, hay 7 fichas (hoy y los 6 días siguientes) con puntitos por tipo: azul = citas, verde = sus eventos (organiza, asistirá o le interesa), morado = eventos para descubrir. Al tocar un día se ve la lista de ese día (hora, título, lugar y etiqueta) con enlace a la ficha o a «Citas».
  - Los eventos para descubrir salen cerca del centro de sus alertas de zona (50 km); si no tiene zona, de la ubicación ya compartida; si tampoco, de todo México, con «Elegir mi zona».
  - Una fecha de varios días aparece en cada día que toca; un evento que la persona sigue y que además está cerca sale una sola vez, como suyo. Las horas van en la zona horaria del evento.
  - No incluye anuncios: el backend solo deja leerlos a los admins.
- Archivos: src/components/profile/home/{WeekStrip.tsx,weekAgenda.ts,useWeekAgenda.ts (nuevos),queries.ts,ProfileHome.tsx}, src/components/profile/README.md, docs/mobile-sync/2026-11-03-inicio-perfil.md
- GraphQL: queries nuevas `ProfileWeek` (`petPlaceAppointments`, `petEventInterests`, `petEvents` de la semana, con `sessions(where: …)`) y `ProfileWeekFeed` (`petEventsFeed` con las fechas de la semana).
- Móvil: agregado al prompt pendiente de [Inicio del perfil](../mobile-sync/2026-11-03-inicio-perfil.md).

---

## 2026-11-05 · fix: «Me interesa» / «Asistiré» no se veían marcados; atajo «Eventos» en el panel
- Rama: feat/eventos
- Qué cambió y por qué:
  - Al tocar «Me interesa» o «Asistiré» se guardaba (el conteo subía), pero el botón no cambiaba: `cn` solo concatena clases y los colores del estado normal (`bg-white`, `dark:bg-night`, `dark:text-white`) le ganaban a los del activo. Ahora cada estado lleva su juego completo de colores: «Me interesa» marcado va relleno azul y «Asistiré» relleno verde, con palomita, y abajo dice «Vas a ir. Te recordamos un día antes. Tócalo otra vez para quitarlo.».
  - El mismo choque de clases en los cuadros de texto del formulario de eventos (descripción, requisitos) y en el motivo de cancelación de «Mis eventos»: ahora usan clases propias (`textareaClass`, `dashTextareaClass`).
  - Inicio del panel: atajo nuevo **Eventos** («Campañas y jornadas», a `/eventos`) entre «Alertas de zona» y «Reportar animal». Son 5 atajos: una fila en escritorio; en 2 columnas el último ocupa la fila completa.
- Archivos: src/components/events/{EventActions.tsx,MyEventsSection.tsx,form/EventForm.tsx,form/styles.ts}, src/components/profile/home/ProfileHome.tsx, src/components/profile/README.md, docs/mobile-sync/2026-11-03-inicio-perfil.md
- GraphQL: ninguna
- Móvil: el atajo se agregó al prompt pendiente de [Inicio del perfil](../mobile-sync/2026-11-03-inicio-perfil.md). Lo de los botones marcados ya está en el prompt de eventos («alternan; tocar el activo lo quita»); el choque de clases es propio de la web.

---

## 2026-11-05 · feat: redes sociales del evento
- Rama: feat/eventos
- Qué cambió y por qué:
  - Quien publica un evento puede poner sus redes (Facebook, Instagram, TikTok, X) y su sitio web en «¿Quién lo organiza?», para que la gente siga a la organización y vea novedades del evento.
  - Se acepta el link o el usuario (`@refugio.morelia`) y se guarda el link completo. Un link de otra red se rechaza («El link de Instagram debe ser de instagram.com.»). Las mismas reglas en el backend (`normalizeSocialUrl`).
  - La ficha muestra un bloque «Síguelos» en la tarjeta lateral, con el usuario o el dominio en cada botón (`rel="nofollow ugc"`). El JSON-LD agrega los perfiles como `sameAs` del organizador.
  - Operaciones muestra las redes en el modal de revisión (kadesh-business@feat/pet-events-admin), para revisar que sean de quien organiza.
- Archivos: src/components/events/{socialLinks.ts (nuevo),types.ts,fields.ts,EventDetail.tsx,events-seo.ts,form/EventForm.tsx,form/eventFormModel.ts}, docs/mobile-sync/{2026-11-04-eventos-ver-y-asistir.md,2026-11-04-eventos-publicar.md}
- GraphQL: campos nuevos de `PetEvent` y de `PetEventInput`: `facebookUrl`, `instagramUrl`, `tiktokUrl`, `xUrl`, `websiteUrl` (kadesh-back@feat/pet-events; entran en la misma migración pendiente).
- Móvil: los dos prompts de eventos seguían pendientes; se actualizaron con los campos y las reglas ([ver y asistir](../mobile-sync/2026-11-04-eventos-ver-y-asistir.md) · [publicar](../mobile-sync/2026-11-04-eventos-publicar.md)).

---

## 2026-11-04 · feat: eventos (campañas, jornadas, ferias de adopción) con revisión y avisos por zona
- Rama: feat/eventos
- Qué cambió y por qué:
  - La comunidad no tenía dónde anunciar campañas de esterilización, vacunación, ferias de adopción, colectas, etc. Ahora cualquiera con sesión publica un evento; el equipo lo revisa en Operaciones (kadesh-business) antes de que sea público.
  - `/eventos`: próximos eventos con filtros por estado y municipio (solo los que tienen eventos, de `petEventFacets`), tipo, «Esta semana» / «Este mes» y «Cerca de mí» (100 km). La primera página llega del servidor; «Cerca de mí» y «Ver más» piden en el navegador.
  - Ficha `/eventos/<slug>`: galería, descripción, requisitos, mapa y «Cómo llegar», fechas en la zona horaria del estado del evento, costo, cupo, a quién va dirigido, registro (link o WhatsApp), «Me interesa» / «Asistiré» (con cupo: «Asistiré» se cierra al llenarse), Google Calendar y `.ics`, compartir y «Editar» para quien lo publicó. Si no es público, quien lo publicó lo ve como vista previa con su estado y el motivo del rechazo.
  - Publicar y editar (`/eventos/nuevo`, `/eventos/<slug>/editar`): formulario en 5 partes; fechas múltiples, de varios días y «Repetir cada semana»; alcance zona (5–50 km) / municipio / estado (nacional solo admins); hasta 6 fotos. Editar uno publicado lo regresa a revisión.
  - Panel: «Mis eventos» (`/perfil?tab=events`) con estado de revisión, asistentes, editar y cancelar (con motivo).
  - Portada: «Campañas y jornadas para tus mascotas» después de las alertas de zona (3 próximos, del servidor, revalida cada 10 min). «Eventos» en el menú, el pie y el panel.
  - Avisos: tipos `event.*` con ícono de calendario en la campana; «Avisos de eventos» (`eventAlertsEnabled`) en Alertas de zona, con la misma zona y el municipio/estado que detecta el backend.
- Archivos: src/components/events/** (nuevo), src/app/eventos/{page.tsx,nuevo/page.tsx,[slug]/page.tsx,[slug]/editar/page.tsx}, src/components/home/{UpcomingEventsSection.tsx,index.ts,README.md}, src/app/page.tsx, src/app/(cuenta)/perfil/page.tsx, src/components/profile/shell/profileNav.ts, src/components/layout/{Navigation.tsx,Footer.tsx}, src/components/changelog/RoadmapSection.tsx («Calendario» pasa a completado), src/components/notifications/{constants.ts,inbox.ts,NotificationList.tsx,AlertSettingsForm.tsx,NotificationChannelsSummary.tsx,queries.ts,types.ts,hooks/useAlertSettings.ts}, src/core/routes.ts
- GraphQL: nuevas `petEventsFeed`, `petEventFacets`, `submitPetEvent`, `updateMyPetEvent`, `cancelPetEvent`, `setPetEventInterest`; lists `PetEvent`, `PetEventSession`, `PetEventMultimedia` (fotos con `createPetEventMultimedias`), `PetEventInterest`; campos nuevos de `User`: `eventAlertsEnabled`, `alertCity`, `alertStateCode`. Backend en kadesh-back@feat/pet-events (requiere `yarn migrate`).
- Móvil: [ver y asistir](../mobile-sync/2026-11-04-eventos-ver-y-asistir.md) · [publicar](../mobile-sync/2026-11-04-eventos-publicar.md)

---

## 2026-11-04 · feat: SEO de eventos (JSON-LD, tarjeta para compartir, calendario y sitemap)
- Rama: feat/eventos
- Qué cambió y por qué:
  - Ficha con JSON-LD `Event` por cada fecha próxima (máx. 10): estado (programado / cancelado), lugar con dirección y coordenadas, oferta en MXN (`SoldOut` con cupo lleno), organizador y migas. El índice lleva `CollectionPage` + `ItemList`.
  - Metadatos: «<título> en <municipio>», descripción con fecha, lugar y costo. Los cancelados y los que ya pasaron quedan `noindex`. El filtro por estado tiene su canónica (`/eventos?estado=…`) y su título («Eventos para mascotas en Michoacán»).
  - Tarjeta para compartir `/eventos/<slug>/og` (como la de veterinarias) y archivo `.ics` en `/eventos/<slug>/calendario`.
  - Sitemap: `/eventos` (diario) y los eventos publicados próximos o de los últimos 30 días. `llms.txt` describe la sección.
- Archivos: src/components/events/events-seo.ts, src/app/eventos/[slug]/og/route.tsx, src/app/eventos/[slug]/calendario/route.ts, src/app/sitemap.ts, public/llms.txt
- GraphQL: `petEvents` (sitemap) y `petEvent(where: { slug })` desde el servidor.
- Móvil: no aplica (SEO, OG y sitemap).

---

## 2026-11-04 · feat: sección «Alertas de zona» en la portada
- Rama: develop (sin rama propia todavía)
- Qué cambió y por qué:
  - Las alertas de zona no se veían en la portada: solo había una invitación para quien tenía sesión sin alertas, y los buscadores y las IA no tenían texto sobre la función.
  - Nueva sección `#alertas` entre «Reportes recientes» y «Cómo funciona». Va ahí porque quien no encontró a su mascota en los reportes sigue con «te avisamos cuando aparezca una cerca».
  - Explica la función con una respuesta directa bajo el H2 (GEO) y tres reglas reales: radio de 1 a 50 km, al momento, máximo 5 al día.
  - Lista de alertas recientes renderizada en el servidor: las 5 más recientes de México, con enlace a su ficha y `<time dateTime>`. Revalida cada 10 min, así que la portada se regenera cada 10 min en vez de cada hora.
  - En el navegador la lista cambia a la zona de quien la ve: la de sus alertas si las tiene activas, o su ubicación (30 km) si ya la compartió. Muestra cuántos perdidos y encontrados hay ahí.
  - Botón «Activar alertas de mi zona»: sin sesión abre el modal de cuenta. Con alertas activas dice el radio y ofrece «Cambiar zona».
  - SEO/GEO: pregunta nueva en la FAQ y su JSON-LD. «¿Quién ve mi reporte?» menciona las alertas. `HOME_DEFINITION` y `knowsAbout` nombran las alertas de zona, `llms.txt` las describe y la FAQ dice «Actualizado en noviembre de 2026».
  - Se borró `ZoneAlertsInvite`: la sección cubre su caso.
- Archivos: src/app/page.tsx, src/components/home/{ZoneAlertsSection.tsx,ZoneAlertsFeed.tsx,ZoneAlertsCta.tsx,zoneAlerts.ts,hooks/useZoneAlerts.ts,server.ts,constants.ts,FaqSection.tsx,HomeJsonLd.tsx,index.ts,README.md}, src/components/notifications/{ZoneAlertsInvite.tsx (borrado),index.ts}, src/core/routes.ts (`navigation.zoneAlerts`), public/llms.txt
- GraphQL: query de servidor nueva `HomeZoneAlerts` (`animalLogs` perdidos/encontrados con la última bitácora de cada animal). En el navegador se reutiliza `getNearbyAnimals` (`status: lost` y `status: found`).
- Móvil: no aplica (sección de la portada web; la app ya tiene sus alertas de zona y no usa la portada).

---

## 2026-11-04 · feat: errores, pantalla y actividad de Kadesh Pet en Operaciones
- Rama: feat/control-actividad
- Qué cambió y por qué:
  - Cada petición al back lleva la app (`x-kadesh-app: pet-web`) y la pantalla (`x-kadesh-page`, con solo `tab`/`vista`/`clinic`/`pet` de la URL). El back las guarda en cada evento de Operaciones → Actividad, junto con la IP y el navegador, para saber dónde y desde qué dispositivo le pasó algo a alguien.
  - Interceptor de Apollo (`requestErrorLink`): reporta como `app.client_error` los errores de red que el back no ve (sin respuesta, 5xx, 413, 429, respuesta no JSON). Los errores de GraphQL ya los registra el back.
  - Pantallas caídas: `src/app/error.tsx` y `global-error.tsx` (antes no había) muestran "Reintentar" y reportan el error. `useClientErrorListener` reporta errores de código no atrapados, sin el ruido de extensiones y scripts de terceros.
  - Sin sesión solo se mandan errores (el back los acepta con tope por IP). Con sesión, la landing ahora registra qué pantallas abre la persona y su tiempo activo (`usePetActivity`, latido cada 5 min), y la salida (`trackLogout`).
  - Ante `RATE_LIMITED` (límites contra abuso) o `IP_BLOCKED`, se muestra el mensaje del back en un aviso.
  - Perfil: si un post con like, favorito o comentario vuelve a borrador, ya no rompe la pestaña de publicaciones (el back ahora oculta borradores y programados).
- Archivos: src/utils/activity/{track.ts,clientContext.ts,reportClientError.ts,requestErrorLink.ts,useClientErrorListener.ts,usePetActivity.ts,index.ts,README.md}, src/providers/apollo-client.ts, src/app/{ClientProviders.tsx,error.tsx,global-error.tsx}, src/components/shared/PetActivityTracker.tsx, src/components/auth/hooks/useLogout.ts, src/components/profile/hooks/{useUserFavoritePosts.ts,useUserLikedPosts.ts,useUserComments.ts}
- GraphQL: `trackEvents` acepta `app.client_error` (también sin sesión). Headers nuevos `x-kadesh-app` y `x-kadesh-page`. Cambios del back en kadesh-back@feat/control-actividad: accesos cerrados en 25 listas, límites contra abuso y bloqueo de IP.
- Móvil: [prompt](../mobile-sync/2026-11-04-errores-contexto-y-abuso.md)

---

## 2026-11-04 · feat: bandeja y Ajustes de avisos por separado
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - En `/notificaciones` la configuración (tarjeta de WhatsApp) quedaba arriba de los avisos y se mezclaba con ellos. Además, a la derecha sobraba espacio.
  - La configuración pasa a su propia página, **Ajustes de avisos** (`/notificaciones/ajustes`, `Routes.notifications.settings`). A la izquierda va la tarjeta de WhatsApp; a la derecha, sticky, el estado de las alertas de zona y "¿No te llega el WhatsApp?". En las migas es el detalle de Notificaciones.
  - La bandeja usa el ancho: en escritorio, la lista y una columna "Cómo te avisamos" con el estado de la campana, WhatsApp (N de M avisos) y la zona, más el botón a los ajustes. En teléfono y tableta, una franja arriba de la lista con el mismo estado.
  - Los enlaces y el toast de Alertas de zona ahora dicen "Ajustes de avisos".
- Archivos: src/core/routes.ts, src/app/(cuenta)/notificaciones/{page.tsx,ajustes/page.tsx,ajustes/layout.tsx}, src/components/notifications/{NotificationChannelsSummary.tsx,NotificationsShell.tsx,AlertSettingsForm.tsx,index.ts,README.md}, docs/mobile-sync/2026-11-03-avisos-whatsapp.md (texto)
- GraphQL: ninguna (usa las consultas de WhatsApp y alertas que ya existían)
- Móvil: no aplica (organización de pantallas propia de la web). El prompt pendiente de WhatsApp ya dice que la tarjeta vive en Ajustes de avisos.

---

## 2026-11-04 · fix: publicar reporte se ve ocupado y no se publica dos veces
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - Al publicar un reporte el botón se veía igual y, tras crearlo, volvía a "Publicar reporte" mientras abría la ficha (`router.push` no espera la navegación). Parecía que no pasaba nada y se podía publicar dos veces.
  - Ahora un candado evita el doble envío, y el botón dice en qué va con spinner: Revisando, Publicando, Subiendo fotos y Abriendo tu reporte.
  - Los campos quedan inertes, "Atrás" se deshabilita y aparece una barra de progreso.
  - Si sale bien, el botón sigue ocupado hasta que abre la ficha.
  - En el teléfono, la ayuda de WhatsApp ya no tapa el botón de las pantallas con pie fijo.
- Archivos: src/components/animals/nuevo/{NewAnimalForm.tsx,EditAnimalForm.tsx}, src/components/veterinaries/RegisterVeterinaryForm.tsx, src/components/ui/skeleton/LoadingBar.tsx (prop `label`), src/app/globals.css, src/components/animals/README.md
- GraphQL: ninguna
- Móvil: [prompt](../mobile-sync/2026-11-04-publicar-reporte-ocupado.md)

---

## 2026-11-03 · feat: avisos por WhatsApp (opt-in y por tipo) en notificaciones
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - `/notificaciones` tiene la tarjeta **Avisos por WhatsApp**, con un interruptor que guarda `User.whatsappNotifications`.
    - Con él, los avisos importantes también llegan por WhatsApp al teléfono del perfil: animal cerca, recordatorio de la cartilla, posible coincidencia, comentarios y solicitudes de los reportes.
    - Sin un teléfono válido no se puede encender y manda a Datos del perfil. Se guarda al tocar, con toast.
  - En kadesh-back hay siete plantillas `kadesh_pet_*` nuevas, con sus variables en cada aviso (ver su `models/Notification/README.md`).
    - **Hay que darlas de alta y aprobarlas en Meta**; hasta entonces el envío falla en el log y la campana sigue igual.
  - El recordatorio sale por WhatsApp con el canal Notificación, sin duplicarse si también trae `whatsapp`.
  - La vista de Notificaciones queda alineada a la izquierda, como las demás del panel.
  - **Por tipo**: con el interruptor general encendido, cada aviso tiene su propio interruptor (las respuestas aceptada y rechazada van juntas; los admins ven además sus tres avisos).
    - Lo apagado se guarda en el campo nuevo `User.whatsappMutedTypes` y el envío lo respeta.
    - **Falta la migración en kadesh-back (`yarn migrate`).**
  - **Alertas de zona integradas**:
    - La pantalla de alertas tiene "Cómo te avisamos" (campana siempre y WhatsApp con interruptor), que se guarda con el mismo botón. Si WhatsApp estaba apagado del todo, encenderlo ahí activa solo las alertas de zona.
    - En la tarjeta de WhatsApp, la fila de zona dice el radio o, si falta, "Te falta configurar tu zona para que te lleguen" y lleva a configurarla.
    - Cada aviso lleva ícono y cada grupo, su contador. Con WhatsApp apagado, la lista se ve atenuada en vez de ocultarse.
    - El centro de la zona también se elige tocando el mapa, y el radio usa los chips del kit.
    - Nuevo `DashSwitch` en el kit.
- Archivos: src/components/notifications/{WhatsappNotificationsCard.tsx (nuevo),hooks/useWhatsappNotifications.ts (nuevo),hooks/index.ts,queries.ts,constants.ts,index.ts,NotificationsShell.tsx,AlertSettingsForm.tsx,AlertZoneMap.tsx,README.md (nuevo)}, src/components/app-shell/{ui.tsx,index.ts,README.md}, src/components/shared/free-map.ts (solo tipos), src/components/profile/shell/profileNav.ts, src/app/(cuenta)/notificaciones/page.tsx, src/components/pets/{constants.ts,README.md}; kadesh-back: models/User/{User.ts,whatsappPrefs.ts (nuevo)}, utils/notifications/{whatsapp.ts,nearbyAnimalAlerts.ts,animalReportAlerts.ts,possibleMatchAlerts.ts}, utils/pet/petReminders.ts, models/Notification/README.md, docs/cartilla/README.md, schema.graphql, schema.prisma
- GraphQL: nuevas `WhatsappNotifications` (query) y `UpdateWhatsappNotifications` (mutación sobre `updateUser` con `UserUpdateInput`), con `whatsappNotifications` (ya existía) y `whatsappMutedTypes` (nuevo)
- Móvil: [prompt](../mobile-sync/2026-11-03-avisos-whatsapp.md)

---

## 2026-11-03 · feat: chip «No verificada» en la ficha de veterinaria
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - Si la clínica no está verificada, la ficha muestra el chip **No verificada** junto a Abierto/Cerrado. Al tocarlo, la ficha baja con scroll suave a **¿Es tu clínica?**. Con «reducir movimiento», el salto no se anima. Antes no había nada que avisara al dueño de que podía reclamarla.
  - El chip y el check del nombre usan la misma regla que la sección de reclamo: está verificada si `verified` **o** `claimStatus === "verified"`. Antes el check solo miraba `verified`.
  - La sección de reclamo tiene `id="reclamar"` (`CLAIM_SECTION_ID`) en todos sus estados y `scroll-mt` para no quedar debajo de la barra fija.
  - Solo va en la ficha: en el directorio sería ruido, porque la mayoría no están verificadas.
- Archivos: src/components/veterinaries/UnverifiedChip.tsx (nuevo), src/components/veterinaries/{ClaimPetPlaceSection.tsx,constants.ts,index.ts,README.md}, src/app/veterinarias/[slug]/page.tsx
- GraphQL: ninguna (usa `verified` y `claimStatus`, que la ficha ya pedía)
- Móvil: [prompt](../mobile-sync/2026-11-03-chip-no-verificada.md)

---

## 2026-11-03 · style: barrido del panel con sesión (perfil, mascotas, clínicas, notificaciones)
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - **Colores:**
    - 307 parejas de hex claro + `dark:` pasan a tokens `dash-*` con un codemod. Solo cambia un token si su pareja está en la misma cadena; se verificó que solo cambiaran clases. Quedan los colores de estatus y el azul de marca.
    - Tarjetas de 24 px con sombra suave.
  - **Botones:** degradado solo en la acción principal, tinta en las acciones de fila y contorno neutro en los secundarios. Los chips elegidos van en tinta.
  - **Componentes del kit:**
    - Las subpestañas de Publicaciones pasan a `DashSegmented`.
    - Los modales de la cartilla (`PetSheet`), los de cancelar cita y `ConfirmModal` dentro del panel pasan a `DashModal`: foco, Escape, scroll bloqueado y animación también al cerrar.
  - **Clínica:** "Administrar" es una vista propia (`?tab=clinics&clinic=<id>&vista=`) con migas, el nombre como título y un segmentado. El calendario ya tiene todo el ancho.
  - **Movimiento:** perfil y mascotas usan la curva del panel, con escalón de 50 ms y tope de 8.
  - **Sitio público:** las piezas compartidas (`NotificationList`, `ConfirmModal`, `ChoiceChip`) solo cambian dentro del panel (`useInDash`). Los selectores del alta de animales toman los neutros del panel por variables CSS.
- Archivos: src/components/profile/{ProfileData,UserAnimalsSection,UserPostsSection,UserVeterinariesSection}.tsx, src/components/profile/motion.ts, src/components/profile/clinics/** (incl. formStyles.ts y README.md), src/components/pets/**, src/components/notifications/{NotificationList,AlertSettingsForm,AlertZoneMap}.tsx, src/components/veterinaries/UserAppointmentsSection.tsx, src/components/shared/ConfirmModal.tsx, src/components/animals/nuevo/ChoiceChip.tsx, src/components/app-shell/{ui.tsx,useLatched.ts,index.ts}, src/app/(cuenta)/perfil/page.tsx, src/app/globals.css, src/components/profile/README.md
- GraphQL: ninguna
- Móvil: no aplica (estilos y navegación propios de la web; la vista de clínica en la app tiene su propia navegación)

---

## 2026-11-03 · fix: tarjetas para compartir (OG) rotas en Cloudflare
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - En el worker de Cloudflare, `readFile(new URL('./poppins-700.woff', import.meta.url))` devolvía un buffer vacío (sin error) y Satori fallaba con `RangeError: Offset is outside the bounds of the DataView`.
  - En `/animales/[slug]/og` se servía la foto tal cual en vez de la tarjeta, y cada petición dejaba un error "Animal share card failed with photo". En `/veterinarias/[slug]/og` siempre caía a `/og-image.png`.
  - Las fuentes (Poppins 700/800, subconjunto latin de `@fontsource/poppins`, ~10 KB cada una) ahora van en base64 en `src/core/og-fonts.ts`, que comparten ambas rutas. Ya no se lee nada del disco.
  - Probado con `opennextjs-cloudflare build` + `wrangler dev`: las dos rutas devuelven PNG 1200×630 sin errores.
- Archivos: src/core/og-fonts.ts (nuevo), src/app/animales/[slug]/og/route.tsx, src/app/veterinarias/[slug]/og/route.tsx; borrados src/app/{animales,veterinarias}/[slug]/og/poppins-{700,800}.woff
- GraphQL: ninguna
- Móvil: no aplica (imágenes OG para compartir en redes; la app no las genera)

---

## 2026-11-03 · feat: Inicio del perfil y kit del panel
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - **Kit del panel** (`app-shell/ui.tsx`): KPIs oscuro/tintado con pastilla de cambio y sparkline, chips en tinta, segmentados con indicador que se desliza, botones, modal y cajón (portal, Escape, foco y scroll bloqueado), tarjetas, estados y clases de campos y tablas.
  - **Inicio** (`/perfil` sin `tab`):
    - Saludo con el resumen en una frase y cuatro atajos.
    - "Requiere atención": recordatorios vencidos o de los próximos 7 días, citas por confirmar en sus clínicas, su cita en menos de 48 h, reclamos de sus reportes en revisión, clínicas en revisión, teléfono faltante y alertas de zona apagadas.
    - KPIs: Mascotas, Próximas citas, Reportes activos (por el último estado) y Sin leer (con el cambio frente a los 7 días anteriores).
    - Con una clínica verificada, la fila "Mi veterinaria": hoy, por confirmar, pacientes y barras de citas por semana.
  - **Correcciones del shell:**
    - La tabla oculta de las gráficas ensanchaba la página en el teléfono.
    - "Reducir movimiento" no apagaba los fundidos de opacidad.
    - El foco no entraba al cajón móvil.
    - La barra no quedaba fija en el teléfono: el `overflow-x: hidden` del `body` rompía el `sticky`.
- Archivos: src/components/app-shell/ui.tsx, src/components/app-shell/{index.ts,charts.tsx,Reveal.tsx,AppSidebar.tsx,AppShell.tsx,UserMenu.tsx,README.md}, src/components/profile/home/{ProfileHome.tsx,homeModel.ts,useProfileHome.ts,queries.ts}, src/components/profile/shell/dates.ts, src/components/notifications/NotificationBell.tsx, src/app/(cuenta)/perfil/page.tsx, src/app/(cuenta)/notificaciones/page.tsx, src/app/globals.css, src/components/profile/README.md
- GraphQL: nuevas `ProfileHome` (alias de `petsCount`, `petReminders(Count)`, `petPlaceAppointments(Count)`, `animalClaimsCount`, `petPlaces`, `user`, `notificationsCount` ×8) y `ProfileClinicHome` (`petPlaceAppointmentsCount` ×10, `petPlaces { patientsCount }`)
- Móvil: [prompt](../mobile-sync/2026-11-03-inicio-perfil.md)

---

## 2026-11-03 · feat: panel con sesión (shell, tokens e Inter variable)
- Rama: feat/panel-cuenta
- Qué cambió y por qué:
  - `/perfil` y `/notificaciones` dejan la barra del sitio y viven en un panel propio con el mismo lenguaje que los paneles de kadesh-business, en azul de Kadesh Pet.
  - El panel tiene menú lateral agrupado (Mi cuenta, Mis animales, Mis publicaciones, Mis veterinarias, Kadesh) con globos de pendientes. Se colapsa a iconos en escritorio y en móvil es un cajón.
  - Barra flotante con migas, "Reportar animal", campana, tamaño de texto, tema y menú de cuenta. El menú conserva Mi perfil, Mis citas, el sitio y Cerrar sesión.
  - Tokens `--dash-*` en `globals.css` (neutros cálidos y acento derivado de `--color-kadesh`). Inter pasa a variable.
  - Las rutas pasan al grupo `app/(cuenta)` para compartir el shell; las URLs no cambian.
  - `/perfil` sin `tab` abre Inicio (por ahora un esqueleto) y Datos pasa a `?tab=profile`. Se quita `ProfileTabs`.
  - La guarda de sesión queda en el shell.
  - `ThemeToggle` sale de `Navigation`. Sin cambio visual; su `aria-label` pasa al español.
- Archivos: src/app/globals.css, src/app/layout.tsx, src/app/(cuenta)/layout.tsx, src/app/(cuenta)/perfil/page.tsx (movido), src/app/(cuenta)/notificaciones/** (movido), src/components/app-shell/**, src/components/profile/shell/**, src/components/profile/home/ProfileHome.tsx, src/components/profile/ProfileTabs.tsx (borrado), src/components/notifications/NotificationsShell.tsx, src/components/notifications/NotificationBell.tsx, src/components/layout/ThemeToggle.tsx, src/components/layout/Navigation.tsx, src/components/layout/FontSizeSlider.tsx, src/components/layout/KadeshHelpWhatsApp.tsx, src/core/routes.ts, DESIGN.md
- GraphQL: nueva `ProfileNavCounts` (alias de `petRemindersCount` y `petPlaceAppointmentsCount`) para los globos del menú
- Móvil: no aplica (layout, navegación y estilos propios de la web; los contadores se documentan en el prompt del Inicio del perfil)

---

## 2026-10-30 · chore: Preview URLs del Worker
- Rama: migracion-cloudflare
- Qué cambió y por qué: con `"preview_urls": true`, cada versión subida (`pnpm run upload`) tiene su propia URL de prueba antes de promoverla. `"workers_dev": false` queda explícito: el sitio solo se sirve en `pet.kadesh.com.mx` y wrangler ya no avisa del valor por defecto. `"keep_names": false` se mantiene.
- Archivos: wrangler.jsonc
- GraphQL: ninguna
- Móvil: no aplica (configuración de hosting de la web)

## 2026-10-29 · chore: migrar el hosting de Vercel a Cloudflare Workers (OpenNext)
- Rama: migracion-cloudflare
- Qué cambió y por qué: dejar de pagar el Fast Origin Transfer de Vercel. La app se empaqueta con `@opennextjs/cloudflare` y corre como el worker `kadesh-pet` en `pet.kadesh.com.mx`.
  - `next` 15.5.25 → 15.5.28 (el adaptador lo pide en la rama 15) y `wrangler` en dev.
  - Fuera `@vercel/analytics` y `@vercel/speed-insights`, con `<Analytics />` y `<SpeedInsights />`.
  - Caché ISR en R2 (`kadesh-pet-cache`) y cola de revalidación en un Durable Object, porque blog, home y OG usan `revalidate`.
  - Scripts `preview`, `deploy`, `upload` y `cf-typegen`.
  - `"keep_names": false` en `wrangler.jsonc`, para que esbuild no envuelva las funciones con `__name(...)` al empaquetar el worker.
  - Verificado con `pnpm run preview`: todas las rutas probadas responden bien y `/comunidad` da 308 a `/conocenos`. Worker de 3.7 MB en gzip (límite: 10 MB).
  - Primero se probó en `workers.dev` sin el bloque `routes`. Luego se desplegó con el dominio.
  - Desde el 2026-10-29, `pet.kadesh.com.mx` lo sirve el Worker. El deploy cambió los registros A hacia Vercel (`64.29.17.65` y `216.198.79.1`) por la conexión al Worker, y `workers.dev` quedó apagado. Para regresar a Vercel: quitar el dominio del Worker y volver a crear esos registros A, solo DNS.
  - Las variables se bajaron de Vercel a `.env.production.local`, solo las `NEXT_PUBLIC_*`. Con `.env.production`, `.env.local` le gana y el build usa `localhost`.
- Archivos: package.json, pnpm-lock.yaml, src/app/ClientProviders.tsx, open-next.config.ts (nuevo), wrangler.jsonc (nuevo), .gitignore, CLAUDE.md
- GraphQL: ninguna
- Móvil: no aplica (hosting/infra de la web y analítica de Vercel)

## 2026-10-28 · feat: reportes parecidos, comentar en vez de duplicar y pedir el reporte
- Rama: feat/reportes-duplicados (aquí y en kadesh-back)
- Qué cambió y por qué: tres personas publicaron al mismo perro (Chaneque, Morelia) y la revisión anterior (mismo enlace o mismo teléfono + nombre) no lo detectó.
  - **Detección mientras se llena:** en el paso «Dónde», en cuanto hay ubicación, se consultan reportes parecidos. Un puntaje del backend compara nombre, cercanía (5 km), sexo, color, raza, señas y fecha, sin comparar ciudad. Aparece un aviso que no frena y, al publicar, la revisión se abre sola si hay uno «muy probable».
  - **En la revisión:** se puede dejar un comentario en el reporte existente (`duplicate_report`) o pedir que el reporte pase a tu nombre si es tu mascota (`AnimalClaim`, con mensaje, teléfono y foto opcional). Con un comentario o una solicitud ya no hace falta publicar otro reporte.
  - **Cruce perdido ↔ encontrado:** las coincidencias del otro lado salen en una sección aparte con «Es el mío: avisar» (`possible_match`) y no impiden publicar. El backend también avisa solo cuando se publica uno nuevo muy parecido.
  - **Ficha:** «Es mi mascota» para reportes de la comunidad o de encontrados. Panel de solicitudes para quien atiende el reporte (aprobar o rechazar). Insignias «También lo reportó» y «Posible coincidencia» en comentarios. Ancla `#comentarios`.
  - **Reporte unido a otro** (`duplicateOf`, lo pone un admin): la ficha redirige con 308 a la principal.
  - **Notificaciones:** siete tipos nuevos con su ícono y tono.
  - **Corrección:** «Quien reportó» ya no sale en todos los comentarios cuando la ficha no trae al dueño.
  - Nuevo `Sheet` compartido (hoja modal montada en `body`).
- Archivos: src/components/animals/queries.ts, src/components/animals/server.ts, src/components/animals/similarReportsCopy.ts (nuevo), src/components/animals/nuevo/NewAnimalForm.tsx, src/components/animals/nuevo/hooks/useSimilarReports.ts (nuevo), src/components/animals/nuevo/SimilarReportsNotice.tsx (nuevo), src/components/animals/nuevo/SimilarReportsSheet.tsx (nuevo), src/components/animals/claim/* (nuevo), src/components/animals/detail/ClaimReportButton.tsx (nuevo), src/components/animals/detail/AnimalClaimsPanel.tsx (nuevo), src/components/animals/detail/AnimalCommentsSection.tsx, src/components/animals/detail/hooks/useAnimalDetail.ts, src/components/animals/detail/index.ts, src/app/animales/[slug]/page.tsx, src/app/animales/[slug]/layout.tsx, src/components/shared/Sheet.tsx (nuevo), src/components/shared/index.ts, src/components/notifications/constants.ts, src/components/notifications/inbox.ts, src/components/notifications/NotificationList.tsx, src/components/animals/README.md
- GraphQL:
  - `FindAnimalReportDuplicates` extendida (ubicación, estatus y señas; regresa puntaje, nivel, tipo, razones, distancia, portada e `isMine`).
  - `kind` en `CreateAnimalComment` y `GetAnimalComments`.
  - `duplicateOf` en la ficha y en la consulta del servidor.
  - Nuevas: `GetAnimalClaims`, `CreateAnimalClaim`, `ResolveAnimalClaim` y `CancelAnimalClaim`.
  - Requiere desplegar primero kadesh-back con su migración.
- Móvil: [prompt](../mobile-sync/2026-10-28-reportes-duplicados-y-reclamos.md)

## 2026-10-28 · feat: animación de entrada en el formulario de reporte
- Rama: feat/report-auth-modal
- Qué cambió y por qué: `/animales/nuevo` aparecía de golpe al cargar.
  - Ahora entra en cascada: título, círculos de los pasos, bloques del paso, chips (con un leve escalado) y botones.
  - Al cambiar de paso, además del deslizamiento del panel, sus bloques entran en cascada.
  - Sin animación si el sistema pide menos movimiento.
- Archivos: src/components/animals/nuevo/NewAnimalForm.tsx, src/components/animals/README.md
- GraphQL: ninguna
- Móvil: no aplica (pulido visual de la web; la app maneja su propia animación de pantallas)

## 2026-10-28 · feat: reactivar «Continuar con Google»
- Rama: feat/report-auth-modal
- Qué cambió y por qué: el botón de Google estaba oculto desde el 2026-09-24. Volvió a `/auth/login` (las dos pestañas) y al modal de cuenta al reportar, donde va primero porque crea la cuenta o entra en un toque.
  - Nuevo `GoogleAuthSection` (separador + botón + carga + error).
  - `useGoogleLogin` inicializa Google una sola vez con un despachador. Con varios modales en el home, el clic podía responder con el `redirectTo` de otro.
  - El ancho del botón se ajusta al contenedor (200–400 px). Antes se cortaba en la tarjeta del login en teléfonos.
  - Requiere que el cliente OAuth tenga como orígenes autorizados `https://pet.kadesh.com.mx` y `http://localhost:3000`. En local hoy Google responde "origin is not allowed".
- Archivos: src/components/auth/GoogleAuthSection.tsx (nuevo), src/components/auth/hooks/useGoogleLogin.ts, src/app/auth/login/page.tsx, src/components/auth/AuthGateModal.tsx, src/components/auth/README.md
- GraphQL: ninguna (usa `AuthenticateUserWithGoogle`, ya existente)
- Móvil: se agregó al prompt [cuenta al reportar](../mobile-sync/2026-10-28-cuenta-al-reportar.md) (Google primero en la hoja, si la app lo tiene)

## 2026-10-28 · feat: crear cuenta en un modal al reportar
- Rama: feat/report-auth-modal
- Qué cambió y por qué: sin sesión, los botones de reportar (perdida, encontrada, en adopción, rescate) mandaban a `/auth/login` y la persona perdía el contexto. Ahora se abre un modal (`AuthGateModal`) sin salir de la página.
  - Explica por qué pedimos cuenta y 3 beneficios según el tipo de reporte.
  - Deja **crear cuenta** o **entrar** ahí mismo y luego lleva al formulario con el mismo `?status=`.
  - Lo usan el hero, Cómo funciona, Reportes recientes, Primeras horas y el cierre del home, y el botón Reportar de `/animales`, que antes mostraba un aviso y mandaba al login.
  - Si alguien entra directo a `/animales/nuevo` sin sesión, ve el mismo modal sobre el formulario.
  - El modal se monta en `<body>` con un portal, porque dentro de las secciones animadas del home el `fixed` quedaba encerrado.
- Archivos: src/components/auth/AuthGateModal.tsx (nuevo), src/components/animals/ReportLink.tsx (nuevo), src/components/animals/reportAuthCopy.ts (nuevo), src/components/animals/index.ts, src/components/home/{HeroSection,HowItWorksSection,RecentReportsSection,FirstHoursSection,ClosingSection}.tsx, src/app/animales/page.tsx, src/app/animales/nuevo/page.tsx, src/components/auth/README.md, src/components/animals/README.md
- GraphQL: ninguna (usa `CreateUser` y `AuthenticateUserWithPassword`, ya existentes)
- Móvil: [prompt](../mobile-sync/2026-10-28-cuenta-al-reportar.md)

## 2026-10-23 · feat: pestaña Mascotas con la cartilla digital
- Rama: feat/pet-health-card
- Qué cambió y por qué: el perfil tiene una pestaña nueva, **Mascotas** (`/perfil?tab=pets`), para la cartilla digital que agregó el backend.
  - Lista de mascotas con su próximo recordatorio. **Registrar mascota** abre una hoja con fotos (hasta 3), especie, raza, sexo, fecha de nacimiento o edad aproximada, color, peso, esterilización, microchip y señas.
  - Cartilla de cada mascota (`&pet=<id>`): datos; registros de salud con veterinaria, próxima fecha y fotos; recordatorios (los de la cartilla se crean solos); y familia (el principal agrega por correo, un familiar se puede salir).
  - Si el correo del familiar no tiene cuenta, **Registrar a esta persona** abre un formulario donde el principal le crea la cuenta y elige su contraseña. A la persona le llega un correo avisándole que su familiar la tiene (sin la contraseña).
  - Quedan pendientes, anotados en `src/components/auth/README.md`: **olvidé mi contraseña** en el login y **cambiar contraseña** en el perfil.
  - **Marcar como perdida** publica el reporte con los datos y fotos de la cartilla (mapa, fecha y teléfono). **Ya regresó a casa** lo cierra como «En familia».
  - Depende de `kadesh-back@feat/pet-health-card` desplegado y migrado; antes de eso la pestaña muestra "No pudimos cargar tus mascotas".
- Archivos: src/components/pets/* (nuevo), src/components/profile/ProfileTabs.tsx, src/app/perfil/page.tsx, src/components/profile/README.md, src/components/auth/README.md
- GraphQL: nuevas `MyPets`, `PetDetail`, `SearchVeterinaries`, `CreatePet`, `UpdatePet`, `DeletePet`, `CreatePetPhotos`, `DeletePetPhotos`, `CreatePetHealthRecord`, `UpdatePetHealthRecord`, `DeletePetHealthRecord`, `CreatePetHealthRecordAttachments`, `DeletePetHealthRecordAttachments`, `CreatePetReminder`, `UpdatePetReminder`, `DeletePetReminder`, `MarkPetAsLost`, `MarkPetAsFound`, `AddPetFamilyMember`, `RegisterPetFamilyMember` y `DeletePetOwner` (en `src/components/pets/queries.ts`)
- Móvil: [prompt](../mobile-sync/2026-10-23-cartilla-mascotas.md)

## 2026-10-16 · feat: campana de notificaciones y alertas de zona
- Rama: develop
- Qué cambió y por qué: viene del prompt `kadesh-pet-mobile/docs/web-sync/2026-10-16-campana-y-alertas.md`.
  - Con sesión, el header muestra una campana con el contador de no leídas de Pet (se refresca cada minuto). En desktop abre un panel; en móvil lleva a `/notificaciones`.
  - La bandeja muestra 20 por página, agrupadas en Hoy / Ayer / Esta semana / Antes. Se puede marcar una o todas como leídas. Cada notificación tiene ícono verde si es de un animal encontrado y rojo si es otra alerta de zona.
  - `/notificaciones/alertas` permite configurar el interruptor, el centro (mapa con pin fijo y círculo) y el radio (1–50 km). No deja activarlas sin centro.
  - En la portada aparece la invitación «Alertas de tu zona» para quien tiene sesión y aún no las activó.
  - Depende de que `kadesh-back@feat/pet-push-alerts` esté desplegado: antes de eso la página de alertas falla y la invitación no aparece.
- Archivos: src/components/notifications/* (nuevo), src/app/notificaciones/{layout,page}.tsx, src/app/notificaciones/alertas/page.tsx, src/components/layout/Navigation.tsx, src/app/page.tsx, src/core/routes.ts, src/components/shared/free-map.ts
- GraphQL: nuevas `NotificationInbox`, `NotificationUnreadCount`, `MarkNotificationRead`, `MarkAllNotificationsRead`, `PetAlertSettings` y `UpdatePetAlertSettings` (en `src/components/notifications/queries.ts`)
- Móvil: no aplica (viene de móvil)

## 2026-10-16 · feat: esqueletos de carga con la forma del contenido
- Rama: develop
- Qué cambió y por qué: viene del prompt `kadesh-pet-mobile/docs/web-sync/2026-10-16-skeletons-con-forma.md`.
  - Nuevo kit `src/components/ui/skeleton` (`Bone`, `SkeletonRegion`, `LoadingBar`) con barrido de 1.4s, latido con reduce-motion y aviso de lentitud a los 10s.
  - Cada tarjeta exporta su esqueleto con sus mismas medidas: `AnimalCardSkeleton`, `VeterinaryCardSkeleton`, `HomeVeterinaryCardSkeleton`, `BlogCardSkeleton` y el de reportes de la portada.
  - Aplicado en Inicio (reportes y veterinarias), en los directorios de mascotas y veterinarias, y en el blog (categorías y artículos).
  - Al cambiar filtro, radio, categoría o página, lo anterior se queda atenuado al 50% con la barra de espera (`previousData` en los hooks).
  - Las cifras del Inicio no cambian: se renderizan en el servidor y no tienen estado de carga.
- Archivos: src/components/ui/skeleton/*, src/app/globals.css, src/app/animales/page.tsx, src/app/veterinarias/page.tsx, src/components/animals/{AnimalCard.tsx,index.ts,hooks/useLostAnimals.ts}, src/components/veterinaries/{VeterinaryCard.tsx,index.ts,hooks/useNearbyPetPlaces.ts}, src/components/home/{RecentReportsSection.tsx,VeterinariansSection.tsx,HomeVeterinaryCard.tsx,hooks/useRecentReports.ts}, src/components/blog/{BlogCardSkeleton.tsx,BlogSection.tsx,CategorySection.tsx,hooks/useBlogPosts.ts}
- GraphQL: ninguna
- Móvil: no aplica (viene de móvil)

## 2026-10-16 · fix: relacionados del blog con solo etiquetas o solo categoría
- Rama: develop
- Qué cambió y por qué: viene del prompt `kadesh-pet-mobile/docs/web-sync/2026-10-16-related-posts-filter.md`. `useRelatedPosts` solo filtraba si el post tenía etiquetas **y** categoría; ahora arma el `OR` con lo que exista.
- Archivos: src/components/blog/hooks/useRelatedPosts.ts
- GraphQL: ninguna (solo cambia el `where`)
- Móvil: no aplica (viene de móvil)

## 2026-10-16 · fix: borrar reseña de veterinaria usaba una mutación inexistente
- Rama: develop
- Qué cambió y por qué: viene del prompt `kadesh-pet-mobile/docs/web-sync/2026-10-15-delete-review-mutation.md`. `DELETE_PET_PLACE_REVIEW_MUTATION` llamaba `deletePetPlaceReview`, que no existe en el schema; ahora usa `deleteReview(where: ReviewWhereUniqueInput!)`.
- Archivos: src/components/veterinaries/queries.ts
- GraphQL: `DeletePetPlaceReview` usa `deleteReview`
- Móvil: no aplica (viene de móvil)

## 2026-10-16 · fix: cerrar sesión también en el backend (`endSession`)
- Rama: develop
- Qué cambió y por qué: viene del prompt `kadesh-pet-mobile/docs/web-sync/2026-10-15-logout-end-session.md`. Nuevo hook `useLogout`, que hace lo siguiente en orden: `endSession` → borrar token y cookies → `clearStore()` → `setUser(undefined)` → ir a home. Si `endSession` falla, el cierre local sigue igual. `Navigation` lo usa en desktop y en móvil.
- Archivos: src/components/auth/hooks/useLogout.ts (nuevo), src/components/auth/hooks/index.ts, src/utils/queries.ts, src/components/layout/Navigation.tsx
- GraphQL: nueva `EndSession`
- Móvil: no aplica (viene de móvil)

## 2026-10-16 · fix: agregar registro a un animal fallaba por el teléfono
- Rama: develop
- Qué cambió y por qué: el modal "Registro de …" mandaba `contactNumber` en `createAnimalLog`, pero `AnimalLogCreateInput` no tiene ese campo (el teléfono vive en `Animal`), así que guardar fallaba con "Field contactNumber is not defined". Se quita el campo Teléfono del modal y de la mutación.
- Archivos: src/components/animals/detail/AddLogModal.tsx, src/components/animals/detail/hooks/useCreateLog.ts, src/components/animals/queries.ts
- GraphQL: `CreateAnimalLogVariables` ya no incluye `contactNumber` (la operación no cambia)
- Móvil: no aplica (la app guarda el teléfono en `Animal` y su codegen tipado no permite mandarlo en `AnimalLog`)

## 2026-10-15 · docs: dirección inversa de la sincronización (móvil → web)
- Rama: develop
- Qué cambió y por qué: ya existe `kadesh-pet-mobile` (Expo + Clean Architecture). Se añade a `CLAUDE.md` cómo revisar e implementar los prompts de `../kadesh-pet-mobile/docs/web-sync/`, y se actualiza la plantilla de `mobile-sync` para que no prescriba la estructura antigua de la app (`kadesh/components/<feature>/queries.ts`).
- Archivos: CLAUDE.md, docs/mobile-sync/_TEMPLATE.md, docs/changes/CHANGELOG.md
- GraphQL: ninguna
- Móvil: no aplica (documentación del proceso)

## 2026-10-15 · docs: regla de registro de cambios y sincronización con móvil
- Rama: develop
- Qué cambió y por qué: se añade la regla de registrar cada cambio y generar prompts para la futura app `kadesh-pet-mobile` (Expo), para que la app no se quede atrás de la web.
- Archivos: CLAUDE.md, docs/changes/CHANGELOG.md, docs/mobile-sync/README.md, docs/mobile-sync/_TEMPLATE.md
- GraphQL: ninguna
- Móvil: no aplica (es documentación del proceso, no una funcionalidad)
