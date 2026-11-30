import { STORE_NAV_ENABLED } from '../constants';

/**
 * Recurring orders («Pedidos recurrentes») show once the store is open and this flag is on. The
 * backend has its own switch (`STORE_SUBSCRIPTIONS_ENABLED`): set both or neither.
 */
export const STORE_SUBSCRIPTIONS_ENABLED =
  STORE_NAV_ENABLED && process.env.NEXT_PUBLIC_STORE_SUBSCRIPTIONS_ENABLED === 'true';

/** URL params of the «Pedidos recurrentes» view: `?tab=recurrentes&recurrente=<id|nuevo>`. */
export const SUBSCRIPTION_PARAM = 'recurrente';
export const NEW_SUBSCRIPTION = 'nuevo';
export const SUBSCRIPTION_PET_PARAM = 'mascota';
export const SUBSCRIPTION_VARIANT_PARAM = 'variante';
export const SUBSCRIPTION_FROM_PARAM = 'desde';

export const SUBSCRIPTIONS_PAGE_SIZE = 10;
/** Recurring orders shown in a pet's page. */
export const PET_SUBSCRIPTIONS_SIZE = 5;
/** Products suggested in a pet's page. */
export const PET_STORE_SUGGESTIONS_SIZE = 8;
/** Past orders in the detail of a recurring order. */
export const SUBSCRIPTION_HISTORY_SIZE = 5;

/** Search of the product picker: one request per pause, 20 results. */
export const SUBSCRIPTION_SEARCH_DEBOUNCE_MS = 300;
export const SUBSCRIPTION_SEARCH_TAKE = 20;

/** Same limits as the backend (`STORE_SUBSCRIPTION_*`). */
export const SUBSCRIPTION_MAX_LINES = 20;
export const SUBSCRIPTION_MAX_QUANTITY = 20;
export const SUBSCRIPTION_MAX_INTERVAL = 12;
export const SUBSCRIPTION_MAX_START_DAYS = 90;
export const SUBSCRIPTION_NAME_MAX = 60;

export type FrequencyUnit = 'week' | 'month';

export const FREQUENCY_PRESETS: Array<{ id: string; label: string; unit: FrequencyUnit; interval: number }> = [
  { id: 'week-1', label: 'Cada semana', unit: 'week', interval: 1 },
  { id: 'week-2', label: 'Cada 2 semanas', unit: 'week', interval: 2 },
  { id: 'month-1', label: 'Cada mes', unit: 'month', interval: 1 },
  { id: 'month-2', label: 'Cada 2 meses', unit: 'month', interval: 2 },
];

export const SUBSCRIPTION_STATUS_TEXT: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'neutral' }> = {
  active: { label: 'Activo', tone: 'ok' },
  paused: { label: 'En pausa', tone: 'neutral' },
  payment_failed: { label: 'Pausado: pago rechazado', tone: 'bad' },
  cancelled: { label: 'Cancelado', tone: 'neutral' },
};
