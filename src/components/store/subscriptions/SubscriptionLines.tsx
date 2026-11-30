'use client';

import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Delete02Icon, MinusSignIcon } from '@hugeicons/core-free-icons';
import { formatPrice } from '../format';
import type { CartItem, CartQuote } from '../types';
import { SUBSCRIPTION_MAX_QUANTITY } from './constants';

const ISSUE_TEXT: Record<string, string> = {
  unavailable: 'Ya no está a la venta',
  out_of_stock: 'Agotado por ahora: se omite mientras no haya',
  quantity_reduced: 'Hay menos piezas de las que pides',
};

/**
 * The lines of a recurring order with their quantity. Names, photos and prices come from the
 * server's quote; only variant and quantity live in the browser.
 */
export default function SubscriptionLines({
  items,
  quote,
  onChange,
}: {
  items: CartItem[];
  quote: CartQuote | null;
  onChange: (next: CartItem[]) => void;
}) {
  const lineOf = (variantId: string) => quote?.lines.find((line) => line.variantId === variantId);
  const setQuantity = (variantId: string, quantity: number) =>
    onChange(
      items.map((item) =>
        item.variantId === variantId ? { ...item, quantity: Math.max(1, Math.min(SUBSCRIPTION_MAX_QUANTITY, quantity)) } : item,
      ),
    );
  const remove = (variantId: string) => onChange(items.filter((item) => item.variantId !== variantId));

  if (items.length === 0) {
    return <p className="rounded-2xl bg-dash-surface-2 p-4 text-sm text-dash-muted">Todavía no agregas productos.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-dash-line rounded-2xl border border-dash-line">
      {items.map((item) => {
        const line = lineOf(item.variantId);
        return (
          <li key={item.variantId} className="flex flex-wrap items-center gap-3 p-3">
            <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-dash-surface-2">
              {line?.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={line.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-semibold text-dash-ink">
                {line?.name ?? 'Cargando…'}
                {line?.variantTitle ? <span className="font-normal text-dash-soft"> · {line.variantTitle}</span> : null}
              </p>
              <p className="text-sm tabular-nums text-dash-soft">
                {line ? `${formatPrice(line.unitPriceCents)} c/u` : ''}
              </p>
              {line?.issue ? (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{ISSUE_TEXT[line.issue] ?? line.issue}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                disabled={item.quantity <= 1}
                aria-label={`Una pieza menos de ${line?.name ?? 'este producto'}`}
                className="inline-flex size-11 items-center justify-center rounded-xl border border-dash-line-strong text-dash-ink hover:border-kadesh disabled:opacity-40"
              >
                <HugeiconsIcon icon={MinusSignIcon} size={16} aria-hidden="true" />
              </button>
              <span className="w-8 text-center font-semibold tabular-nums text-dash-ink" aria-live="polite">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                disabled={item.quantity >= SUBSCRIPTION_MAX_QUANTITY}
                aria-label={`Una pieza más de ${line?.name ?? 'este producto'}`}
                className="inline-flex size-11 items-center justify-center rounded-xl border border-dash-line-strong text-dash-ink hover:border-kadesh disabled:opacity-40"
              >
                <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => remove(item.variantId)}
                aria-label={`Quitar ${line?.name ?? 'este producto'}`}
                className="inline-flex size-11 items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <HugeiconsIcon icon={Delete02Icon} size={18} aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Subtotal, recurring discount, shipping and total of a quote. */
export function SubscriptionTotals({ quote, loading }: { quote: CartQuote | null; loading?: boolean }) {
  if (!quote) return null;
  return (
    <dl className={`flex flex-col gap-1.5 text-sm text-dash-soft ${loading ? 'opacity-60' : ''}`} aria-busy={loading || undefined}>
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd className="tabular-nums">{formatPrice(quote.subtotalCents)}</dd>
      </div>
      {quote.subscriptionDiscountCents > 0 ? (
        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
          <dt>Descuento por pedido recurrente</dt>
          <dd className="tabular-nums">−{formatPrice(quote.subscriptionDiscountCents)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between">
        <dt>Envío</dt>
        <dd className="tabular-nums">{quote.shippingCents > 0 ? formatPrice(quote.shippingCents) : 'Gratis'}</dd>
      </div>
      <div className="flex justify-between border-t border-dash-line pt-2 text-base font-semibold text-dash-ink">
        <dt>Total por pedido</dt>
        <dd className="tabular-nums">{formatPrice(quote.totalCents)}</dd>
      </div>
    </dl>
  );
}
