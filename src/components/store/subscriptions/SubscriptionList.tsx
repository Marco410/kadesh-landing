'use client';

import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon } from '@hugeicons/core-free-icons';
import { Routes } from 'kadesh/core/routes';
import { formatPrice } from '../format';
import { SubscriptionStatusPill } from './SubscriptionDetail';
import { formatRunDate } from './format';
import type { StoreSubscriptionSummary } from './types';

/** Recurring orders as rows: what, how often, the next date and whether something needs the person. */
export default function SubscriptionList({ items, showPet = true }: { items: StoreSubscriptionSummary[]; showPet?: boolean }) {
  return (
    <ul className="flex flex-col divide-y divide-dash-line">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={Routes.store.subscription(item.id)} className="flex items-center gap-4 p-4 transition-colors hover:bg-dash-surface-2 sm:p-5">
            <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-dash-surface-2">
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-dash-ink">{item.displayName}</span>
                <SubscriptionStatusPill status={item.status} />
              </p>
              <p className="mt-0.5 text-sm text-dash-soft">
                {item.frequencyLabel}
                {showPet && item.pet ? ` · ${item.pet.name}` : ''}
                {` · ${item.itemsCount} ${item.itemsCount === 1 ? 'pieza' : 'piezas'}`}
              </p>
              {item.status === 'active' && item.nextRunDate ? (
                <p className="text-xs text-dash-muted">Siguiente: {formatRunDate(item.nextRunDate)}</p>
              ) : null}
              {item.needsAttention ? (
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-300">
                  <HugeiconsIcon icon={Alert02Icon} size={14} aria-hidden="true" />
                  {item.status === 'payment_failed' || item.pendingOrderNumber ? 'Revisa tu pago' : 'Un precio necesita tu confirmación'}
                </p>
              ) : null}
            </div>
            {item.estimatedTotalCents > 0 ? (
              <p className="shrink-0 font-semibold tabular-nums text-dash-ink">{formatPrice(item.estimatedTotalCents)}</p>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
