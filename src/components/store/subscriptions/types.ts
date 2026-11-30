import type { CartQuote, StoreAddress } from '../types';

export type StoreSubscriptionStatus = 'active' | 'paused' | 'payment_failed' | 'cancelled';

export type StoreSubscriptionSummary = {
  id: string;
  name: string | null;
  /** Its name, «Para <mascota>» or its first product. */
  displayName: string;
  status: StoreSubscriptionStatus;
  frequencyUnit: 'week' | 'month';
  frequencyInterval: number;
  /** «Cada mes», «Cada 2 semanas». */
  frequencyLabel: string;
  /** YYYY-MM-DD (Mexico City day). */
  nextRunDate: string | null;
  pet: { id: string; name: string } | null;
  itemsCount: number;
  coverUrl: string | null;
  /** Next order at today's prices, with the recurring discount and shipping. */
  estimatedTotalCents: number;
  card: { brand: string; last4: string; expMonth: number | null; expYear: number | null } | null;
  /** A failed payment, a pause for failed payments or a price waiting for confirmation. */
  needsAttention: boolean;
  /** Order of the cycle in progress that is still unpaid. */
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
  /** Today's price. 0 when it cannot be bought. */
  unitPriceCents: number;
  acceptedUnitPriceCents: number;
  priceStatus: 'ok' | 'needs_confirmation';
  issue: 'unavailable' | 'out_of_stock' | 'quantity_reduced' | null;
  maxQuantity: number;
};

export type StoreSubscriptionDetail = {
  summary: StoreSubscriptionSummary;
  address: StoreAddress;
  items: StoreSubscriptionLine[];
  /** What the next order would cost today (only the lines that will be bought). */
  nextQuote: CartQuote | null;
  failedAttempts: number;
  maxAttempts: number;
  nextRetryAt: string | null;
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
  message: string;
  code: string | null;
  subscription: StoreSubscriptionDetail | null;
  orderNumber: string | null;
  chargeStatus: 'paid' | 'processing' | 'failed' | 'paused' | null;
};
