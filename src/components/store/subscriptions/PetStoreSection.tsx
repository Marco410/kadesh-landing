'use client';

import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { RepeatIcon } from '@hugeicons/core-free-icons';
import { Routes } from 'kadesh/core/routes';
import ProductCard from '../ProductCard';
import { STORE_NAV_ENABLED } from '../constants';
import SubscriptionList from './SubscriptionList';
import { PET_STORE_SUGGESTIONS_SIZE, PET_SUBSCRIPTIONS_SIZE, STORE_SUBSCRIPTIONS_ENABLED } from './constants';
import {
  MY_STORE_SUBSCRIPTIONS_QUERY,
  STORE_PRODUCT_SEARCH_QUERY,
  type MyStoreSubscriptionsResponse,
  type MyStoreSubscriptionsVariables,
  type StoreProductSearchResponse,
  type StoreProductSearchVariables,
} from './queries';

const sectionClass = 'rounded-3xl border border-dash-line bg-dash-surface p-4 shadow-dash';
const titleClass = 'text-base font-bold tracking-[-0.02em] text-dash-ink';

/** Products of the store for the pet's species: one query, shared from the cache by every pet of that species. */
function PetSuggestions({ petName, animalType }: { petName: string; animalType: string }) {
  const { data, loading } = useQuery<StoreProductSearchResponse, StoreProductSearchVariables>(STORE_PRODUCT_SEARCH_QUERY, {
    variables: { input: { animalType, sort: 'featured', take: PET_STORE_SUGGESTIONS_SIZE, skip: 0 } },
    fetchPolicy: 'cache-first',
  });
  const items = data?.storeCatalog.items ?? [];
  if (!loading && items.length === 0) return null;

  return (
    <section className={sectionClass} aria-labelledby="mascota-tienda">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="mascota-tienda" className={titleClass}>
            Para {petName} en la tienda
          </h3>
          <p className="mt-0.5 text-sm text-dash-muted">Lo que más piden para su especie.</p>
        </div>
        <Link href={Routes.store.index} className="text-sm font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300">
          Ver la tienda
        </Link>
      </div>
      {loading && items.length === 0 ? (
        <p role="status" className="text-sm text-dash-muted">
          Cargando productos…
        </p>
      ) : (
        <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
          {items.map((item) => (
            <li key={item.id} className="w-44 shrink-0 snap-start sm:w-52">
              <ProductCard item={item} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The recurring orders tied to this pet, and the button to create one for it. */
function PetRecurringOrders({ petId, petName }: { petId: string; petName: string }) {
  const { data, loading } = useQuery<MyStoreSubscriptionsResponse, MyStoreSubscriptionsVariables>(MY_STORE_SUBSCRIPTIONS_QUERY, {
    variables: { petId, take: PET_SUBSCRIPTIONS_SIZE, skip: 0 },
    fetchPolicy: 'cache-and-network',
  });
  const items = data?.myStoreSubscriptions.items ?? [];
  const total = data?.myStoreSubscriptions.total ?? 0;

  return (
    <section className={sectionClass} aria-labelledby="mascota-recurrentes">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 id="mascota-recurrentes" className={titleClass}>
            Pedidos recurrentes
          </h3>
          <p className="mt-0.5 text-sm text-dash-muted">
            Que a {petName} no le falte nada: elige qué y cada cuánto, y lo pedimos y cobramos por ti.
          </p>
        </div>
        <Link
          href={Routes.store.newSubscription({ petId })}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-dash-line-strong bg-dash-surface px-4 text-sm font-semibold text-dash-ink transition-colors hover:border-kadesh-400"
        >
          <HugeiconsIcon icon={RepeatIcon} size={16} strokeWidth={1.8} aria-hidden="true" />
          Crear pedido recurrente
        </Link>
      </div>
      {loading && items.length === 0 ? (
        <p role="status" className="text-sm text-dash-muted">
          Cargando…
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-dash-surface-2 p-4 text-sm text-dash-muted">Todavía no tiene pedidos recurrentes.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-dash-line">
          <SubscriptionList items={items} showPet={false} />
        </div>
      )}
      {total > items.length ? (
        <Link href={Routes.store.subscriptions} className="mt-3 inline-block text-sm font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300">
          Ver todos ({total})
        </Link>
      ) : null}
    </section>
  );
}

/**
 * The store inside a pet's page: products for its species and its recurring orders. Hidden until
 * the store is open; the recurring orders, until they are too.
 */
export default function PetStoreSection({
  petId,
  petName,
  animalType,
}: {
  petId: string;
  petName: string;
  animalType: string | null;
}) {
  if (!STORE_NAV_ENABLED) return null;
  return (
    <>
      {STORE_SUBSCRIPTIONS_ENABLED ? <PetRecurringOrders petId={petId} petName={petName} /> : null}
      {animalType ? <PetSuggestions petName={petName} animalType={animalType} /> : null}
    </>
  );
}
