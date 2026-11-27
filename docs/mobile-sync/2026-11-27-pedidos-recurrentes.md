---
estado: pendiente
fecha: 2026-11-27
origen: kadesh-landing@feat/store-recurring-orders
feature: profile
---

# Prompt para kadesh-pet-mobile: pedidos recurrentes y la tienda en la ficha de la mascota

## Contexto
La tienda de Kadesh Pet ahora vende **pedidos recurrentes**. Cualquier persona con sesión, tenga o no mascotas registradas, elige productos, cada cuánto los quiere (cada N semanas o meses) y una tarjeta. El backend crea y cobra el pedido solo en cada fecha. Avisa 3 días antes, reintenta si el cobro falla y pausa el pedido recurrente si falla 3 veces. Además, la ficha de cada mascota muestra productos de la tienda para su especie y sus pedidos recurrentes.

## Qué implementar en la app
Activarlo solo cuando la tienda esté abierta y `storeSubscriptionTerms.enabled` sea `true`. Si es `false`, no se muestra nada de recurrentes; las sugerencias de productos en la ficha de la mascota sí se muestran con la tienda abierta.

1. **Ficha de la mascota** (solo mascotas activas propias, no las fichas de rescate):
   - Bloque «Pedidos recurrentes»: los de esa mascota (`myStoreSubscriptions(petId, take: 5)`), con el botón «Crear pedido recurrente», que abre el alta con la mascota ya elegida.
   - Bloque «Para <nombre> en la tienda»: 8 productos de su especie (`storeCatalog(input: { animalType: <animal_type.name>, sort: "featured", take: 8 })`) en carrusel horizontal. Tocar uno abre la ficha del producto.
2. **Mi cuenta → «Pedidos recurrentes»**:
   - Lista paginada (10 por página) con nombre, estado, frecuencia, siguiente fecha, piezas y total estimado.
   - Una marca roja cuando `needsAttention` es `true`: «Revisa tu pago» si `status = payment_failed` o hay `pendingOrderNumber`; si no, «Un precio necesita tu confirmación».
   - Botón «Nuevo pedido recurrente».
   - Vacío: «Que no te falte nada», con una explicación corta y el mismo botón.
3. **Ficha del producto** (vendido por Kadesh): enlace «Comprar cada semana o cada mes», que abre el alta con esa variante ya agregada. Sin sesión, primero se inicia sesión.
4. **Alta** (una pantalla con secciones):
   1. **Productos**: líneas con cantidad (1 a 20) y quitar; buscador en el servidor (`storeCatalog` con `search`, `seller: "kadesh"` y `animalType` si hay mascota; debounce de 300 ms y `take: 20`). Solo se agregan directo los productos con `singleVariantId`; los de varias opciones abren su ficha para elegir.
   2. **Para quién**, opcional: mascota (sus mascotas activas) y nombre libre (máximo 60).
   3. **Frecuencia**: «Cada semana», «Cada 2 semanas», «Cada mes», «Cada 2 meses» u «Otra» (cada N, de 1 a 12, semanas o meses).
   4. **Primer pedido**: fecha de hoy a 90 días, en hora de Ciudad de México. Si es hoy, el primer pedido se crea y se cobra al terminar.
   5. **Dirección**: una guardada (`myStoreAddresses`) u otra nueva, con los mismos campos que el checkout.
   6. **Tarjeta**: al tocar «Agregar tarjeta» se llama `startStoreSubscriptionSetup`, nunca al abrir la pantalla. Con su `clientSecret` se muestra el PaymentSheet de Stripe en modo setup (`@stripe/stripe-react-native`, `initPaymentSheet({ setupIntentClientSecret })`). Al confirmarse se llama `createMyStoreSubscription` con el id del SetupIntent (`seti_…`, la parte del `clientSecret` antes de `_secret_`). Un SetupIntent se confirma una sola vez: si la mutación falla, el reintento manda el mismo id sin volver a abrir el PaymentSheet. Si se cierra la pantalla, el siguiente intento pide uno nuevo.
   - Resumen: subtotal, «Descuento por pedido recurrente» (si es mayor que 0), envío y «Total por pedido», de `storeCartQuote(items, subscription: true)`, con debounce de 350 ms.
   - Textos de reglas: aviso X días antes, cobro al precio del día, tope de subida de Y %, reintentos. X y Y salen de `storeSubscriptionTerms`.
   - Al crear, ir al detalle y mostrar `message` en un toast: de advertencia si `chargeStatus = failed`, de éxito si no.
5. **Detalle**:
   - Encabezado con nombre, estado, frecuencia, mascota y siguiente fecha con el total aproximado (`nextQuote.totalCents`).
   - Acciones: «Saltar siguiente entrega» y «Cancelar pedido recurrente», las dos con confirmación; «Pausar» o «Reanudar».
   - Alerta roja si `status = payment_failed`, o si hay `pendingOrderNumber` y además `failedAttempts > 0` o `lastFailureReason` (al cambiar la tarjeta los intentos vuelven a 0, pero el motivo sigue mientras el pedido no se pague). Dice el motivo (`lastFailureReason` o `pausedReason`), cuándo se reintenta (`nextRetryAt`, intento `failedAttempts + 1` de `maxAttempts`) y ofrece «Cambiar tarjeta» y «Pagar ahora». «Pagar ahora» abre el pedido pendiente, que se paga con `resumeStoreOrderPayment` como cualquier pedido.
   - Aviso ámbar si hay líneas con `priceStatus = needs_confirmation` («de $A a $B»), con «Aceptar precio nuevo» (`acceptMyStoreSubscriptionPrices`) o «Quitar o cambiar productos».
   - Bloques editables: Productos (reemplaza todas las líneas), Cada cuándo (frecuencia y siguiente fecha desde mañana), Envío, Nombre y mascota (o «ninguna», con `clearPet`) y Tarjeta (otro SetupIntent y `updateMyStoreSubscriptionPaymentMethod`).
   - Pedidos anteriores: `myStoreOrders(subscriptionId, take: 5)`, que abren el detalle del pedido.
6. **Detalle de un pedido**: si trae `subscription`, mostrar «Pedido recurrente de <mascota>: <nombre>» con enlace al pedido recurrente, y la fila «Descuento por pedido recurrente» cuando `subscriptionDiscountCents > 0`.
7. **Notificaciones** (push y campana; la `url` ya lleva a `/perfil?tab=recurrentes&recurrente=<id>` o al pedido): cinco tipos nuevos.
   - Tono de alerta: `store.subscription_payment_failed` y `store.subscription_paused`.
   - Ícono de repetir: `store.subscription_upcoming`, `store.subscription_item_unavailable` y `store.subscription_price_changed`.
   - Hay que mapear la `url` a la pantalla del pedido recurrente.

Después de cada mutación, usa la `subscription` que viene en la respuesta para actualizar el detalle y la fila de la lista; no vuelvas a pedir la lista. Nada de polling. Una mutación nunca se reintenta sola.

## GraphQL

```graphql
fragment StoreSubscriptionSummaryFields on StoreSubscriptionSummary {
  id
  name
  displayName
  status
  frequencyUnit
  frequencyInterval
  frequencyLabel
  nextRunDate
  pet { id name }
  itemsCount
  coverUrl
  estimatedTotalCents
  card { brand last4 expMonth expYear }
  needsAttention
  pendingOrderNumber
}

fragment StoreQuoteFields on StoreCartQuote {
  lines {
    variantId productId slug name variantTitle coverUrl unitPriceCents compareAtPriceCents
    quantity requestedQuantity lineTotalCents maxQuantity issue
  }
  itemsCount
  subtotalCents
  shippingCents
  totalCents
  couponCode
  couponApplied
  couponDiscountCents
  couponMessage
  subscriptionDiscountCents
  currency
  freeShippingMinCents
  missingForFreeShippingCents
  canCheckout
  messages
  paymentMethods
  returnPolicy
}

fragment StoreSubscriptionDetailFields on StoreSubscriptionDetail {
  summary { ...StoreSubscriptionSummaryFields }
  address {
    id label recipientName phone street exteriorNumber interiorNumber neighborhood
    city stateCode stateName postalCode references isDefault
  }
  items {
    id variantId productId slug name variantTitle coverUrl quantity
    unitPriceCents acceptedUnitPriceCents priceStatus issue maxQuantity
  }
  nextQuote { ...StoreQuoteFields }
  failedAttempts
  maxAttempts
  nextRetryAt
  lastFailureReason
  pausedReason
  pendingOrderCanPay
  createdAt
}

fragment StoreSubscriptionResultFields on StoreSubscriptionResult {
  success
  message
  code
  orderNumber
  chargeStatus
  subscription { ...StoreSubscriptionDetailFields }
}

query MyStoreSubscriptions($petId: ID, $take: Int, $skip: Int) {
  myStoreSubscriptions(petId: $petId, take: $take, skip: $skip) {
    total
    items { ...StoreSubscriptionSummaryFields }
  }
}

query MyStoreSubscription($id: ID!) {
  myStoreSubscription(id: $id) { ...StoreSubscriptionDetailFields }
}

query StoreSubscriptionTerms {
  storeSubscriptionTerms {
    enabled
    discountPercent
    freeShipping
    reminderDays
    maxAutoIncreasePercent
    maxAttempts
  }
}

query StoreSubscriptionQuote($items: [StoreCartItemInput!]!) {
  storeCartQuote(items: $items, subscription: true) { ...StoreQuoteFields }
}

# Historial de un pedido recurrente (el mismo de «Pedidos», con un filtro nuevo).
query MyStoreOrders($take: Int, $skip: Int, $subscriptionId: ID) {
  myStoreOrders(take: $take, skip: $skip, subscriptionId: $subscriptionId) {
    total
    items {
      number createdAt status paymentStatus fulfillmentStatus paymentMethod
      totalCents itemsCount firstItemName coverUrl expiresAt subscriptionId
    }
  }
}

# Campos nuevos del detalle de un pedido (añadir a la consulta MyStoreOrder existente).
#   subscriptionDiscountCents
#   subscription { id displayName petName }

mutation StartStoreSubscriptionSetup {
  startStoreSubscriptionSetup { success message clientSecret }
}

mutation CreateMyStoreSubscription($input: StoreCreateSubscriptionInput!) {
  createMyStoreSubscription(input: $input) { ...StoreSubscriptionResultFields }
}

mutation UpdateMyStoreSubscription($id: ID!, $input: StoreUpdateSubscriptionInput!) {
  updateMyStoreSubscription(id: $id, input: $input) { ...StoreSubscriptionResultFields }
}

mutation PauseMyStoreSubscription($id: ID!) {
  pauseMyStoreSubscription(id: $id) { ...StoreSubscriptionResultFields }
}

mutation ResumeMyStoreSubscription($id: ID!) {
  resumeMyStoreSubscription(id: $id) { ...StoreSubscriptionResultFields }
}

mutation SkipMyStoreSubscriptionCycle($id: ID!) {
  skipMyStoreSubscriptionCycle(id: $id) { ...StoreSubscriptionResultFields }
}

mutation CancelMyStoreSubscription($id: ID!) {
  cancelMyStoreSubscription(id: $id) { ...StoreSubscriptionResultFields }
}

mutation AcceptMyStoreSubscriptionPrices($id: ID!, $itemIds: [ID!]) {
  acceptMyStoreSubscriptionPrices(id: $id, itemIds: $itemIds) { ...StoreSubscriptionResultFields }
}

mutation UpdateMyStoreSubscriptionPaymentMethod($id: ID!, $setupIntentId: String!) {
  updateMyStoreSubscriptionPaymentMethod(id: $id, setupIntentId: $setupIntentId) { ...StoreSubscriptionResultFields }
}
```

Inputs del backend:

```graphql
input StoreCreateSubscriptionInput {
  petId: ID                       # opcional; debe ser una mascota de la persona
  name: String                    # opcional, máx. 60
  items: [StoreCartItemInput!]!   # { variantId, quantity } — 1 a 20 líneas, 1 a 20 piezas
  frequencyUnit: String!          # week | month
  frequencyInterval: Int!         # 1 a 12
  startDate: String!              # YYYY-MM-DD (día de CDMX), hoy a 90 días
  address: StoreShippingAddressInput!
  setupIntentId: String!          # seti_… ya confirmado
}

input StoreUpdateSubscriptionInput {
  name: String
  petId: ID
  clearPet: Boolean
  items: [StoreCartItemInput!]    # reemplaza todas las líneas
  frequencyUnit: String
  frequencyInterval: Int
  nextRunDate: String             # YYYY-MM-DD, desde mañana hasta 365 días
  address: StoreShippingAddressInput
}
```

Tipos TypeScript:

```ts
export type StoreSubscriptionStatus = 'active' | 'paused' | 'payment_failed' | 'cancelled';

export type StoreSubscriptionSummary = {
  id: string;
  name: string | null;
  displayName: string;          // su nombre, «Para <mascota>» o su primer producto
  status: StoreSubscriptionStatus;
  frequencyUnit: 'week' | 'month';
  frequencyInterval: number;
  frequencyLabel: string;       // «Cada mes», «Cada 2 semanas»
  nextRunDate: string | null;   // YYYY-MM-DD; mostrarla sin convertir zona horaria
  pet: { id: string; name: string } | null;
  itemsCount: number;
  coverUrl: string | null;
  estimatedTotalCents: number;
  card: { brand: string; last4: string; expMonth: number | null; expYear: number | null } | null;
  needsAttention: boolean;
  pendingOrderNumber: string | null;
};

export type StoreSubscriptionLine = {
  id: string;
  variantId: string | null;
  productId: string | null;
  slug: string | null;
  name: string;
  variantTitle: string | null;
  coverUrl: string | null;
  quantity: number;
  unitPriceCents: number;            // precio de hoy (0 = no se puede comprar)
  acceptedUnitPriceCents: number;    // el que aceptó la persona
  priceStatus: 'ok' | 'needs_confirmation';
  issue: 'unavailable' | 'out_of_stock' | 'quantity_reduced' | null;
  maxQuantity: number;
};

export type StoreSubscriptionDetail = {
  summary: StoreSubscriptionSummary;
  address: StoreAddress;             // el mismo tipo de las direcciones del checkout
  items: StoreSubscriptionLine[];
  nextQuote: CartQuote | null;       // CartQuote del carrito + subscriptionDiscountCents
  failedAttempts: number;
  maxAttempts: number;
  nextRetryAt: string | null;        // ISO 8601
  lastFailureReason: string | null;
  pausedReason: string | null;
  pendingOrderCanPay: boolean;
  createdAt: string | null;
};

export type StoreSubscriptionTerms = {
  enabled: boolean;
  discountPercent: number;
  freeShipping: boolean;
  reminderDays: number;
  maxAutoIncreasePercent: number;
  maxAttempts: number;
};

export type StoreSubscriptionResult = {
  success: boolean;
  message: string;                   // listo para mostrar
  code: string | null;               // STORE_CLOSED | LOGIN_REQUIRED | NOT_FOUND | INVALID | LIMIT | CARD_INVALID | CART_CHANGED | ERROR
  subscription: StoreSubscriptionDetail | null;
  orderNumber: string | null;
  chargeStatus: 'paid' | 'processing' | 'failed' | 'paused' | null;
};

// Cambios a tipos existentes:
// CartQuote: + subscriptionDiscountCents: number
// StoreOrderSummary: + subscriptionId: string | null
// StoreOrderDetail: + subscriptionDiscountCents: number; + subscription: { id: string; displayName: string; petName: string | null } | null
```

## Reglas y constantes
- Estados con su etiqueta y tono: `active` «Activo» (verde), `paused` «En pausa» (neutro), `payment_failed` «Pausado: pago rechazado» (rojo), `cancelled` «Cancelado» (neutro).
- Límites: hasta 20 pedidos recurrentes por persona y 20 líneas por pedido recurrente, de 1 a 20 piezas por línea; frecuencia de 1 a 12 semanas o meses; primer pedido de hoy a 90 días; nombre de hasta 60 caracteres.
- Los mensajes del backend (`message`) ya vienen en español y listos para mostrar. No muestres errores crudos; usa el texto amigable de la app.
- Precio: se cobra el del día con el descuento de recurrente (`discountPercent`) y envío gratis si `freeShipping`. Si un precio sube más de `maxAutoIncreasePercent`, esa línea queda fuera hasta que la persona lo acepte. Nunca lleva cupón.
- Cobro: con la tarjeta guardada, sin la persona. Si falla, el pedido queda pendiente y se reintenta cada 2 días hasta `maxAttempts` (3). Después se cancela (sin cargo) y el pedido recurrente queda `payment_failed`. Cambiar la tarjeta cobra en ese momento el pedido pendiente y reactiva el plan.
- Cancelar un pedido recurrente con un pedido pendiente también cancela ese pedido.
- La tarjeta la guarda Stripe; la app nunca manda datos de tarjeta al backend.
- El backend debe estar publicado antes que la app (campos nuevos: `subscriptionDiscountCents` en la cotización, `subscriptionId` en pedidos), y con `STORE_SUBSCRIPTIONS_ENABLED=true`.

## Referencia web
`kadesh-landing/src/components/store/subscriptions/` (`MySubscriptionsSection.tsx`, `SubscriptionBuilder.tsx`, `SubscriptionDetail.tsx`, `CardSetupForm.tsx`, `PetStoreSection.tsx`, `queries.ts`, `constants.ts`), `src/components/pets/PetDetail.tsx`, `src/components/store/ProductBuyBox.tsx`, `src/components/store/orders/OrderDetail.tsx`. Backend: `kadesh-back/models/Pet/Store/README.md` («Pedidos recurrentes»).

## Criterios de aceptación
- [ ] Una persona sin mascotas puede crear un pedido recurrente desde «Pedidos recurrentes» o desde la ficha de un producto.
- [ ] Desde la ficha de una mascota el alta llega con la mascota elegida y el buscador filtrado por su especie.
- [ ] Con primer pedido hoy, se crea y se cobra al guardar la tarjeta, y el toast lo dice.
- [ ] Saltar, pausar, reanudar, cancelar, editar, aceptar precios y cambiar tarjeta actualizan la pantalla con la respuesta, sin volver a pedir la lista.
- [ ] Las notificaciones nuevas abren el pedido recurrente (o el pedido) correcto.
- [ ] Sin `storeSubscriptionTerms.enabled` no aparece nada de recurrentes.
- [ ] Funciona en iOS y Android, en modo claro y oscuro.
- [ ] Maneja carga, error y vacío.
