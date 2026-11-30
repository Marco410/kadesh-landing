import { gql } from '@apollo/client';
import { STORE_ADDRESS_FIELDS, STORE_ITEM_FIELDS, STORE_QUOTE_FIELDS } from '../fields';
import type { CartItem, CartQuote, StoreAddressInput, StoreCatalog, StoreCatalogInput } from '../types';
import type {
  StoreSubscriptionDetail,
  StoreSubscriptionResult,
  StoreSubscriptionSummary,
  StoreSubscriptionTerms,
} from './types';

/** Recurring orders («Pedidos recurrentes»). Every query runs when a view opens; none polls. */

const SUMMARY_FIELDS = `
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
`;

const DETAIL_FIELDS = `
  summary { ${SUMMARY_FIELDS} }
  address { ${STORE_ADDRESS_FIELDS} }
  items {
    id
    variantId
    productId
    slug
    name
    variantTitle
    coverUrl
    quantity
    unitPriceCents
    acceptedUnitPriceCents
    priceStatus
    issue
    maxQuantity
  }
  nextQuote { ${STORE_QUOTE_FIELDS} }
  failedAttempts
  maxAttempts
  nextRetryAt
  lastFailureReason
  pausedReason
  pendingOrderCanPay
  createdAt
`;

const RESULT_FIELDS = `
  success
  message
  code
  orderNumber
  chargeStatus
  subscription { ${DETAIL_FIELDS} }
`;

export type MyStoreSubscriptionsResponse = { myStoreSubscriptions: { total: number; items: StoreSubscriptionSummary[] } };
export type MyStoreSubscriptionsVariables = { petId?: string | null; take: number; skip: number };

export const MY_STORE_SUBSCRIPTIONS_QUERY = gql`
  query MyStoreSubscriptions($petId: ID, $take: Int, $skip: Int) {
    myStoreSubscriptions(petId: $petId, take: $take, skip: $skip) {
      total
      items { ${SUMMARY_FIELDS} }
    }
  }
`;

export type MyStoreSubscriptionResponse = { myStoreSubscription: StoreSubscriptionDetail | null };

export const MY_STORE_SUBSCRIPTION_QUERY = gql`
  query MyStoreSubscription($id: ID!) {
    myStoreSubscription(id: $id) { ${DETAIL_FIELDS} }
  }
`;

export type StoreSubscriptionTermsResponse = { storeSubscriptionTerms: StoreSubscriptionTerms };

/** Settings that change rarely: read once per session from the cache. */
export const STORE_SUBSCRIPTION_TERMS_QUERY = gql`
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
`;

export type StoreSubscriptionQuoteResponse = { storeCartQuote: CartQuote };
export type StoreSubscriptionQuoteVariables = { items: CartItem[] };

/** What the lines of a recurring order cost, with its discount (never a coupon). */
export const STORE_SUBSCRIPTION_QUOTE_QUERY = gql`
  query StoreSubscriptionQuote($items: [StoreCartItemInput!]!) {
    storeCartQuote(items: $items, subscription: true) { ${STORE_QUOTE_FIELDS} }
  }
`;

export type StoreProductSearchResponse = { storeCatalog: StoreCatalog };
export type StoreProductSearchVariables = { input: StoreCatalogInput };

/** Products to add to a recurring order (and the suggestions of a pet): searched on the server. */
export const STORE_PRODUCT_SEARCH_QUERY = gql`
  query StoreSubscriptionProducts($input: StoreCatalogInput) {
    storeCatalog(input: $input) {
      total
      items { ${STORE_ITEM_FIELDS} }
    }
  }
`;

export type MyPetsForStoreResponse = { pets: Array<{ id: string; name: string; animal_type: { name: string } | null }> };

/** The person's pets, only what the pet picker needs. */
export const MY_PETS_FOR_STORE_QUERY = gql`
  query MyPetsForStore($where: PetWhereInput!) {
    pets(where: $where, orderBy: [{ name: asc }], take: 50) {
      id
      name
      animal_type { name }
    }
  }
`;

export type StartSubscriptionSetupResponse = {
  startStoreSubscriptionSetup: { success: boolean; message: string; clientSecret: string | null };
};

export const START_SUBSCRIPTION_SETUP_MUTATION = gql`
  mutation StartStoreSubscriptionSetup {
    startStoreSubscriptionSetup {
      success
      message
      clientSecret
    }
  }
`;

export type CreateSubscriptionInput = {
  petId?: string | null;
  name?: string | null;
  items: CartItem[];
  frequencyUnit: 'week' | 'month';
  frequencyInterval: number;
  startDate: string;
  address: StoreAddressInput;
  setupIntentId: string;
};

export type UpdateSubscriptionInput = {
  name?: string | null;
  petId?: string | null;
  clearPet?: boolean | null;
  items?: CartItem[] | null;
  frequencyUnit?: 'week' | 'month' | null;
  frequencyInterval?: number | null;
  nextRunDate?: string | null;
  address?: StoreAddressInput | null;
};

export const CREATE_SUBSCRIPTION_MUTATION = gql`
  mutation CreateMyStoreSubscription($input: StoreCreateSubscriptionInput!) {
    createMyStoreSubscription(input: $input) { ${RESULT_FIELDS} }
  }
`;

export const UPDATE_SUBSCRIPTION_MUTATION = gql`
  mutation UpdateMyStoreSubscription($id: ID!, $input: StoreUpdateSubscriptionInput!) {
    updateMyStoreSubscription(id: $id, input: $input) { ${RESULT_FIELDS} }
  }
`;

export const PAUSE_SUBSCRIPTION_MUTATION = gql`
  mutation PauseMyStoreSubscription($id: ID!) {
    pauseMyStoreSubscription(id: $id) { ${RESULT_FIELDS} }
  }
`;

export const RESUME_SUBSCRIPTION_MUTATION = gql`
  mutation ResumeMyStoreSubscription($id: ID!) {
    resumeMyStoreSubscription(id: $id) { ${RESULT_FIELDS} }
  }
`;

export const SKIP_SUBSCRIPTION_CYCLE_MUTATION = gql`
  mutation SkipMyStoreSubscriptionCycle($id: ID!) {
    skipMyStoreSubscriptionCycle(id: $id) { ${RESULT_FIELDS} }
  }
`;

export const CANCEL_SUBSCRIPTION_MUTATION = gql`
  mutation CancelMyStoreSubscription($id: ID!) {
    cancelMyStoreSubscription(id: $id) { ${RESULT_FIELDS} }
  }
`;

export const ACCEPT_SUBSCRIPTION_PRICES_MUTATION = gql`
  mutation AcceptMyStoreSubscriptionPrices($id: ID!, $itemIds: [ID!]) {
    acceptMyStoreSubscriptionPrices(id: $id, itemIds: $itemIds) { ${RESULT_FIELDS} }
  }
`;

export const UPDATE_SUBSCRIPTION_CARD_MUTATION = gql`
  mutation UpdateMyStoreSubscriptionPaymentMethod($id: ID!, $setupIntentId: String!) {
    updateMyStoreSubscriptionPaymentMethod(id: $id, setupIntentId: $setupIntentId) { ${RESULT_FIELDS} }
  }
`;

/** Every action answers `StoreSubscriptionResult` under its own field name. */
export type SubscriptionMutationResponse = Record<string, StoreSubscriptionResult>;
