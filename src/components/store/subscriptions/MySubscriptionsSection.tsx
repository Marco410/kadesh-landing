'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@apollo/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon } from '@hugeicons/core-free-icons';
import { Routes } from 'kadesh/core/routes';
import SubscriptionBuilder from './SubscriptionBuilder';
import SubscriptionDetail from './SubscriptionDetail';
import SubscriptionList from './SubscriptionList';
import {
  NEW_SUBSCRIPTION,
  SUBSCRIPTION_FROM_PARAM,
  SUBSCRIPTION_PARAM,
  SUBSCRIPTION_PET_PARAM,
  SUBSCRIPTION_VARIANT_PARAM,
  SUBSCRIPTIONS_PAGE_SIZE,
} from './constants';
import { MY_STORE_SUBSCRIPTIONS_QUERY, type MyStoreSubscriptionsResponse, type MyStoreSubscriptionsVariables } from './queries';

const cardClass = 'rounded-3xl border border-dash-line bg-dash-surface';

/**
 * Mi cuenta → Pedidos recurrentes: the list, one in detail (`?recurrente=<id>`) or a new one
 * (`?recurrente=nuevo`, optionally with `mascota`, `variante` or `desde=carrito`). Any signed-in
 * person can have them, with or without pets. Asked when the view opens; nothing polls.
 */
export default function MySubscriptionsSection() {
  const searchParams = useSearchParams();
  const selected = searchParams.get(SUBSCRIPTION_PARAM);
  const [loadingMore, setLoadingMore] = useState(false);
  const { data, loading, error, fetchMore } = useQuery<MyStoreSubscriptionsResponse, MyStoreSubscriptionsVariables>(
    MY_STORE_SUBSCRIPTIONS_QUERY,
    {
      variables: { take: SUBSCRIPTIONS_PAGE_SIZE, skip: 0 },
      fetchPolicy: 'cache-and-network',
      skip: Boolean(selected),
    },
  );

  if (selected === NEW_SUBSCRIPTION) {
    return (
      <SubscriptionBuilder
        initialPetId={searchParams.get(SUBSCRIPTION_PET_PARAM)}
        initialVariantId={searchParams.get(SUBSCRIPTION_VARIANT_PARAM)}
        fromCart={searchParams.get(SUBSCRIPTION_FROM_PARAM) === 'carrito'}
      />
    );
  }
  if (selected) return <SubscriptionDetail key={selected} id={selected} />;

  const items = data?.myStoreSubscriptions.items ?? [];
  const total = data?.myStoreSubscriptions.total ?? 0;

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      await fetchMore({
        variables: { take: SUBSCRIPTIONS_PAGE_SIZE, skip: items.length },
        updateQuery: (previous, { fetchMoreResult }) => {
          if (!fetchMoreResult) return previous;
          const seen = new Set(previous.myStoreSubscriptions.items.map((item) => item.id));
          return {
            myStoreSubscriptions: {
              ...fetchMoreResult.myStoreSubscriptions,
              items: [
                ...previous.myStoreSubscriptions.items,
                ...fetchMoreResult.myStoreSubscriptions.items.filter((item) => !seen.has(item.id)),
              ],
            },
          };
        },
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const newButton = (
    <Link
      href={Routes.store.newSubscription()}
      className="inline-flex min-h-12 items-center gap-2 rounded-full bg-kadesh px-6 font-semibold text-white hover:bg-kadesh-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kadesh"
    >
      <HugeiconsIcon icon={Add01Icon} size={18} aria-hidden="true" />
      Nuevo pedido recurrente
    </Link>
  );

  if (error && items.length === 0) {
    return (
      <p className={`${cardClass} p-6 text-dash-soft`} role="alert">
        No pudimos cargar tus pedidos recurrentes. Recarga la página para intentar de nuevo.
      </p>
    );
  }
  if (loading && items.length === 0) {
    return <p className={`${cardClass} p-6 text-dash-muted`} role="status">Cargando tus pedidos recurrentes…</p>;
  }
  if (items.length === 0) {
    return (
      <div className={`${cardClass} p-8 text-center`}>
        <p className="mb-2 text-lg font-semibold text-dash-ink">Que no te falte nada</p>
        <p className="mx-auto mb-6 max-w-md text-dash-muted">
          Elige los productos que compras seguido (croquetas, arena, premios) y cada cuánto los quieres. Creamos y cobramos el pedido
          por ti, y te avisamos antes de cada uno.
        </p>
        {newButton}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">{newButton}</div>
      <div className={cardClass}>
        <SubscriptionList items={items} />
      </div>
      {items.length < total ? (
        <div className="text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="inline-flex min-h-12 items-center rounded-full border border-dash-line-strong px-6 font-semibold text-dash-ink hover:border-kadesh disabled:opacity-50"
          >
            {loadingMore ? 'Cargando…' : 'Ver más'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
