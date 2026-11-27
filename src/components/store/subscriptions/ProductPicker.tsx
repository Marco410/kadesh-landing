'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Search01Icon } from '@hugeicons/core-free-icons';
import { Routes } from 'kadesh/core/routes';
import { formatPrice } from '../format';
import {
  STORE_PRODUCT_SEARCH_QUERY,
  type StoreProductSearchResponse,
  type StoreProductSearchVariables,
} from './queries';
import { SUBSCRIPTION_SEARCH_DEBOUNCE_MS, SUBSCRIPTION_SEARCH_TAKE } from './constants';

/**
 * Finds products to add to a recurring order. The search runs on the server (one request per pause,
 * 20 results), filtered by the pet's species when there is one. A product with several options is
 * chosen on its own page («Comprar cada…»), where the person picks the option.
 */
export default function ProductPicker({
  animalType,
  selectedVariantIds,
  onAdd,
}: {
  animalType: string | null;
  selectedVariantIds: string[];
  onAdd: (variantId: string) => void;
}) {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), SUBSCRIPTION_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, loading, error } = useQuery<StoreProductSearchResponse, StoreProductSearchVariables>(
    STORE_PRODUCT_SEARCH_QUERY,
    {
      variables: {
        input: {
          search: search.length >= 2 ? search : null,
          animalType: animalType || null,
          seller: 'kadesh',
          sort: search ? null : 'best_selling',
          take: SUBSCRIPTION_SEARCH_TAKE,
          skip: 0,
        },
      },
      fetchPolicy: 'cache-first',
    },
  );
  const items = data?.storeCatalog.items ?? [];

  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Buscar productos</span>
        <HugeiconsIcon
          icon={Search01Icon}
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-dash-muted"
        />
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Busca croquetas, arena, premios…"
          className="min-h-12 w-full rounded-xl border border-dash-line-strong bg-dash-surface pl-10 pr-3.5 text-[15px] text-dash-ink placeholder:text-dash-muted focus:outline-none focus:ring-2 focus:ring-kadesh"
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-dash-soft">
          No pudimos buscar productos. Intenta de nuevo.
        </p>
      ) : null}
      {loading && items.length === 0 ? (
        <p role="status" className="text-sm text-dash-muted">
          Buscando…
        </p>
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <p className="text-sm text-dash-muted">No encontramos productos con esa búsqueda.</p>
      ) : null}
      <ul className="flex max-h-80 flex-col divide-y divide-dash-line overflow-y-auto rounded-2xl border border-dash-line">
        {items.map((item) => {
          const added = item.singleVariantId ? selectedVariantIds.includes(item.singleVariantId) : false;
          return (
            <li key={item.id} className="flex items-center gap-3 p-3">
              <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-dash-surface-2">
                {item.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold text-dash-ink">{item.name}</p>
                <p className="text-sm tabular-nums text-dash-soft">
                  {formatPrice(item.priceCents)}
                  {!item.inStock ? ' · Agotado por ahora' : ''}
                </p>
              </div>
              {item.singleVariantId ? (
                <button
                  type="button"
                  onClick={() => item.singleVariantId && onAdd(item.singleVariantId)}
                  disabled={added}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-dash-line-strong px-4 text-sm font-semibold text-dash-ink hover:border-kadesh disabled:opacity-50"
                >
                  <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
                  {added ? 'Agregado' : 'Agregar'}
                  <span className="sr-only"> {item.name}</span>
                </button>
              ) : (
                <Link
                  href={Routes.store.product(item.slug)}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300"
                >
                  Elegir opción
                  <span className="sr-only"> de {item.name}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
