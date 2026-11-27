'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { sileo } from 'sileo';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { ConfirmModal } from 'kadesh/components/shared';
import { Routes } from 'kadesh/core/routes';
import { cn } from 'kadesh/utils/cn';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import { useUser } from 'kadesh/utils/UserContext';
import AddressFields, { EMPTY_ADDRESS, addressErrors, addressLine, addressToInput, checkoutFieldClass } from '../checkout/AddressFields';
import { formatPrice, formatStoreDate } from '../format';
import { OrderStatusPill } from '../orders/OrderDetail';
import { MY_STORE_ORDERS_QUERY, type MyStoreOrdersResponse } from '../queries';
import type { CartItem, StoreAddressInput } from '../types';
import CardSetupForm from './CardSetupForm';
import ProductPicker from './ProductPicker';
import SubscriptionLines, { SubscriptionTotals } from './SubscriptionLines';
import {
  FREQUENCY_PRESETS,
  SUBSCRIPTION_HISTORY_SIZE,
  SUBSCRIPTION_MAX_LINES,
  SUBSCRIPTION_NAME_MAX,
  SUBSCRIPTION_STATUS_TEXT,
} from './constants';
import { addDaysYmd, cardText, formatRunDate, mexicoToday } from './format';
import { useSubscriptionQuote } from './hooks/useSubscriptionQuote';
import {
  ACCEPT_SUBSCRIPTION_PRICES_MUTATION,
  CANCEL_SUBSCRIPTION_MUTATION,
  MY_PETS_FOR_STORE_QUERY,
  MY_STORE_SUBSCRIPTION_QUERY,
  PAUSE_SUBSCRIPTION_MUTATION,
  RESUME_SUBSCRIPTION_MUTATION,
  SKIP_SUBSCRIPTION_CYCLE_MUTATION,
  UPDATE_SUBSCRIPTION_CARD_MUTATION,
  UPDATE_SUBSCRIPTION_MUTATION,
  type MyPetsForStoreResponse,
  type MyStoreSubscriptionResponse,
  type SubscriptionMutationResponse,
  type UpdateSubscriptionInput,
} from './queries';
import type { StoreSubscriptionDetail, StoreSubscriptionResult } from './types';

const cardClass = 'rounded-3xl border border-dash-line bg-dash-surface p-4 shadow-dash sm:p-5';
const titleClass = 'text-base font-bold tracking-[-0.02em] text-dash-ink';
const ghostButton =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-dash-line-strong px-4 text-sm font-semibold text-dash-ink hover:border-kadesh disabled:opacity-50';
const primaryButton =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-kadesh px-5 text-sm font-semibold text-white hover:bg-kadesh-600 disabled:opacity-50';

type Editing = 'items' | 'schedule' | 'address' | 'details' | 'card' | null;

const TONE_CLASS: Record<string, string> = {
  ok: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  warn: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  bad: 'bg-red-50 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  neutral: 'bg-dash-surface-2 text-dash-soft',
};

export function SubscriptionStatusPill({ status }: { status: string }) {
  const text = SUBSCRIPTION_STATUS_TEXT[status] ?? { label: status, tone: 'neutral' as const };
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE_CLASS[text.tone])}>{text.label}</span>;
}

function Block({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={cardClass}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className={titleClass}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The items of a recurring order, editable as a whole and saved in one mutation. */
function ItemsEditor({
  detail,
  animalType,
  busy,
  onSave,
  onCancel,
}: {
  detail: StoreSubscriptionDetail;
  animalType: string | null;
  busy: boolean;
  onSave: (items: CartItem[]) => void;
  onCancel: () => void;
}) {
  const [items, setItems] = useState<CartItem[]>(() =>
    detail.items.filter((item) => item.variantId).map((item) => ({ variantId: item.variantId as string, quantity: item.quantity })),
  );
  const { quote } = useSubscriptionQuote(items);
  return (
    <div className="flex flex-col gap-4">
      <SubscriptionLines items={items} quote={quote} onChange={setItems} />
      {items.length < SUBSCRIPTION_MAX_LINES ? (
        <ProductPicker
          animalType={animalType}
          selectedVariantIds={items.map((item) => item.variantId)}
          onAdd={(variantId) => setItems((current) => [...current, { variantId, quantity: 1 }])}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || items.length === 0} onClick={() => onSave(items)} className={primaryButton}>
          {busy ? 'Guardando…' : 'Guardar productos'}
        </button>
        <button type="button" onClick={onCancel} className={ghostButton}>
          Cancelar
        </button>
      </div>
      <p className="text-xs text-dash-muted">Los productos que guardes toman el precio de hoy como el precio aceptado.</p>
    </div>
  );
}

/**
 * One recurring order: what it buys, when, where, with which card, and the actions (edit, skip,
 * pause, cancel, change the card, accept a new price, pay a pending order). Every action answers
 * the recurring order as it is now, which replaces the cached one: no list is asked again.
 */
export default function SubscriptionDetail({ id }: { id: string }) {
  const client = useApolloClient();
  const { user } = useUser();
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'cancel' | 'skip' | null>(null);

  const { data, loading, error } = useQuery<MyStoreSubscriptionResponse>(MY_STORE_SUBSCRIPTION_QUERY, {
    variables: { id },
    // Prices, stock and signed photo URLs must be fresh each time it opens.
    fetchPolicy: 'network-only',
  });
  const detail = data?.myStoreSubscription ?? null;
  const { data: historyData } = useQuery<MyStoreOrdersResponse>(MY_STORE_ORDERS_QUERY, {
    variables: { take: SUBSCRIPTION_HISTORY_SIZE, skip: 0, subscriptionId: id },
    fetchPolicy: 'cache-and-network',
    skip: !detail,
  });
  const { data: petsData } = useQuery<MyPetsForStoreResponse>(MY_PETS_FOR_STORE_QUERY, {
    variables: { where: { owners: { some: { user: { id: { equals: user?.id } } } }, status: { equals: 'active' } } },
    skip: !user?.id || editing !== 'details',
    fetchPolicy: 'cache-first',
  });

  const [updateSubscription] = useMutation<SubscriptionMutationResponse>(UPDATE_SUBSCRIPTION_MUTATION);
  const [pauseSubscription] = useMutation<SubscriptionMutationResponse>(PAUSE_SUBSCRIPTION_MUTATION);
  const [resumeSubscription] = useMutation<SubscriptionMutationResponse>(RESUME_SUBSCRIPTION_MUTATION);
  const [skipCycle] = useMutation<SubscriptionMutationResponse>(SKIP_SUBSCRIPTION_CYCLE_MUTATION);
  const [cancelSubscription] = useMutation<SubscriptionMutationResponse>(CANCEL_SUBSCRIPTION_MUTATION);
  const [acceptPrices] = useMutation<SubscriptionMutationResponse>(ACCEPT_SUBSCRIPTION_PRICES_MUTATION);
  const [updateCard] = useMutation<SubscriptionMutationResponse>(UPDATE_SUBSCRIPTION_CARD_MUTATION);

  // Local drafts of the small editors.
  const [schedule, setSchedule] = useState<{ preset: string; nextRunDate: string }>({ preset: '', nextRunDate: '' });
  const [address, setAddress] = useState<StoreAddressInput>(EMPTY_ADDRESS);
  const [details, setDetails] = useState<{ name: string; petId: string }>({ name: '', petId: '' });

  /** Runs an action and writes its answer into the cache (the list shares the summary by id). */
  const run = async (
    action: () => Promise<{ data?: SubscriptionMutationResponse | null }>,
    field: string,
    fallback: string,
  ): Promise<StoreSubscriptionResult | null> => {
    setBusy(true);
    try {
      const { data: answer } = await action();
      const result = answer?.[field];
      if (!result) {
        sileo.error({ title: fallback });
        return null;
      }
      if (result.subscription) {
        client.writeQuery({ query: MY_STORE_SUBSCRIPTION_QUERY, variables: { id }, data: { myStoreSubscription: result.subscription } });
      }
      if (result.success) {
        if (result.chargeStatus === 'failed') sileo.warning({ title: result.message });
        else sileo.success({ title: result.message });
        // A charge made here leaves a notice: the bell's count catches up once.
        if (result.chargeStatus) void client.refetchQueries({ include: ['NotificationUnreadCount'] });
        setEditing(null);
      } else {
        sileo.error({ title: result.message });
      }
      return result;
    } catch (err) {
      sileo.error({ title: friendlyErrorText(err, fallback) });
      return null;
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const update = (input: UpdateSubscriptionInput) =>
    run(() => updateSubscription({ variables: { id, input } }), 'updateMyStoreSubscription', 'No pudimos guardar tus cambios.');

  if (loading && !detail) {
    return <p className={`${cardClass} text-dash-muted`} role="status">Cargando tu pedido recurrente…</p>;
  }
  if (error && !detail) {
    return (
      <p className={`${cardClass} text-dash-soft`} role="alert">
        No pudimos cargar tu pedido recurrente. Recarga la página para intentar de nuevo.
      </p>
    );
  }
  if (!detail) {
    return (
      <div className={`${cardClass} text-center`}>
        <p className="mb-4 text-dash-soft">No encontramos ese pedido recurrente en tu cuenta.</p>
        <Link href={Routes.store.subscriptions} className="font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300">
          Ver mis pedidos recurrentes
        </Link>
      </div>
    );
  }

  const { summary } = detail;
  const cancelled = summary.status === 'cancelled';
  const active = summary.status === 'active';
  const today = mexicoToday();
  const raised = detail.items.filter((item) => item.priceStatus === 'needs_confirmation');
  const history = historyData?.myStoreOrders.items ?? [];
  const pets = petsData?.pets ?? [];

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={Routes.store.subscriptions}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-dash-soft hover:text-dash-ink"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={16} aria-hidden="true" />
        Mis pedidos recurrentes
      </Link>

      <section className={cardClass}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-dash-ink">{summary.displayName}</h2>
          <SubscriptionStatusPill status={summary.status} />
        </div>
        <p className="mt-1 text-sm text-dash-soft">
          {summary.frequencyLabel}
          {summary.pet ? (
            <>
              {' · para '}
              <Link href={Routes.profilePet(summary.pet.id)} className="font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300">
                {summary.pet.name}
              </Link>
            </>
          ) : null}
        </p>
        {!cancelled && summary.nextRunDate ? (
          <p className="mt-3 text-sm text-dash-ink">
            {active ? 'Siguiente pedido: ' : 'Siguiente fecha (en pausa): '}
            <strong>{formatRunDate(summary.nextRunDate)}</strong>
            {detail.nextQuote ? ` · ${formatPrice(detail.nextQuote.totalCents)} aprox.` : ''}
          </p>
        ) : null}
        {!cancelled ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {active ? (
              <>
                <button type="button" disabled={busy} onClick={() => setConfirm('skip')} className={ghostButton}>
                  Saltar siguiente entrega
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(() => pauseSubscription({ variables: { id } }), 'pauseMyStoreSubscription', 'No pudimos pausarlo.')
                  }
                  className={ghostButton}
                >
                  Pausar
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(() => resumeSubscription({ variables: { id } }), 'resumeMyStoreSubscription', 'No pudimos reanudarlo.')
                }
                className={primaryButton}
              >
                Reanudar
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirm('cancel')}
              className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-500/10"
            >
              Cancelar pedido recurrente
            </button>
          </div>
        ) : null}
      </section>

      {summary.status === 'payment_failed' || (summary.pendingOrderNumber && (detail.failedAttempts > 0 || detail.lastFailureReason)) ? (
        <section role="alert" className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200 sm:p-5">
          <p className="flex items-center gap-2 font-semibold">
            <HugeiconsIcon icon={Alert02Icon} size={18} aria-hidden="true" />
            {summary.status === 'payment_failed' ? 'Pausamos este pedido recurrente' : 'No pudimos procesar tu pago'}
          </p>
          <p className="mt-1">
            {summary.status === 'payment_failed'
              ? detail.pausedReason ?? 'No pudimos cobrar tu tarjeta después de varios intentos.'
              : `Tu pedido ${summary.pendingOrderNumber} está pendiente de pago. ${detail.lastFailureReason ?? ''}`}
          </p>
          {summary.status !== 'payment_failed' && detail.nextRetryAt ? (
            <p className="mt-1">
              Lo intentamos de nuevo el {formatStoreDate(detail.nextRetryAt)} (intento {detail.failedAttempts + 1} de {detail.maxAttempts}).
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing('card')} className={primaryButton}>
              Cambiar tarjeta
            </button>
            {summary.pendingOrderNumber && detail.pendingOrderCanPay ? (
              <Link href={Routes.store.order(summary.pendingOrderNumber)} className={ghostButton}>
                Pagar ahora
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {raised.length > 0 && !cancelled ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 sm:p-5">
          <p className="font-semibold">{raised.length === 1 ? 'Un precio subió' : 'Algunos precios subieron'}</p>
          <ul className="mt-1 list-disc pl-5">
            {raised.map((item) => (
              <li key={item.id}>
                {item.name}: de {formatPrice(item.acceptedUnitPriceCents)} a {formatPrice(item.unitPriceCents)}
              </li>
            ))}
          </ul>
          <p className="mt-1">No los incluimos en tus pedidos hasta que aceptes el precio nuevo.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(
                  () => acceptPrices({ variables: { id, itemIds: raised.map((item) => item.id) } }),
                  'acceptMyStoreSubscriptionPrices',
                  'No pudimos guardar los precios.',
                )
              }
              className={primaryButton}
            >
              Aceptar precio nuevo
            </button>
            <button type="button" onClick={() => setEditing('items')} className={ghostButton}>
              Quitar o cambiar productos
            </button>
          </div>
        </section>
      ) : null}

      {editing === 'card' ? (
        <Block title="Cambiar tarjeta" action={<button type="button" onClick={() => setEditing(null)} className={ghostButton}>Cerrar</button>}>
          <CardSetupForm
            submitLabel={summary.pendingOrderNumber ? 'Guardar tarjeta y pagar mi pedido' : 'Guardar tarjeta'}
            onSaved={async (setupIntentId) => {
              await run(
                () => updateCard({ variables: { id, setupIntentId } }),
                'updateMyStoreSubscriptionPaymentMethod',
                'No pudimos cambiar tu tarjeta.',
              );
            }}
          />
        </Block>
      ) : null}

      <Block
        title="Productos"
        action={
          !cancelled && editing !== 'items' ? (
            <button type="button" onClick={() => setEditing('items')} className={ghostButton}>
              Editar
            </button>
          ) : null
        }
      >
        {editing === 'items' ? (
          <ItemsEditor
            detail={detail}
            animalType={null}
            busy={busy}
            onCancel={() => setEditing(null)}
            onSave={(items) => void update({ items })}
          />
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-dash-line">
              {detail.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5">
                  <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-dash-surface-2">
                    {item.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.coverUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-dash-ink">
                      {item.slug ? (
                        <Link href={Routes.store.product(item.slug)} className="hover:underline">
                          {item.name}
                        </Link>
                      ) : (
                        item.name
                      )}
                      {item.variantTitle ? <span className="font-normal text-dash-soft"> · {item.variantTitle}</span> : null}
                    </p>
                    <p className="text-xs text-dash-muted">
                      {item.quantity} × {formatPrice(item.unitPriceCents || item.acceptedUnitPriceCents)}
                      {item.issue === 'out_of_stock' ? ' · Agotado por ahora' : ''}
                      {item.issue === 'unavailable' ? ' · Ya no está a la venta' : ''}
                      {item.priceStatus === 'needs_confirmation' ? ' · Precio por confirmar' : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {detail.nextQuote ? (
              <div className="mt-3 border-t border-dash-line pt-3">
                <SubscriptionTotals quote={detail.nextQuote} />
              </div>
            ) : null}
          </>
        )}
      </Block>

      <Block
        title="Cada cuándo"
        action={
          !cancelled && editing !== 'schedule' ? (
            <button
              type="button"
              onClick={() => {
                const current = FREQUENCY_PRESETS.find(
                  (entry) => entry.unit === summary.frequencyUnit && entry.interval === summary.frequencyInterval,
                );
                setSchedule({ preset: current?.id ?? '', nextRunDate: summary.nextRunDate ?? addDaysYmd(today, 1) });
                setEditing('schedule');
              }}
              className={ghostButton}
            >
              Cambiar
            </button>
          ) : null
        }
      >
        {editing === 'schedule' ? (
          <div className="flex flex-col gap-3">
            <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold text-dash-soft">
              Frecuencia
              <select
                value={schedule.preset}
                onChange={(event) => setSchedule((current) => ({ ...current, preset: event.target.value }))}
                className={checkoutFieldClass}
              >
                {schedule.preset === '' ? <option value="">{summary.frequencyLabel}</option> : null}
                {FREQUENCY_PRESETS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex max-w-xs flex-col gap-1 text-sm font-semibold text-dash-soft">
              Siguiente pedido
              <input
                type="date"
                min={addDaysYmd(today, 1)}
                max={addDaysYmd(today, 365)}
                value={schedule.nextRunDate}
                onChange={(event) => setSchedule((current) => ({ ...current, nextRunDate: event.target.value }))}
                className={checkoutFieldClass}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const preset = FREQUENCY_PRESETS.find((entry) => entry.id === schedule.preset);
                  void update({
                    ...(preset ? { frequencyUnit: preset.unit, frequencyInterval: preset.interval } : {}),
                    ...(schedule.nextRunDate && schedule.nextRunDate !== summary.nextRunDate ? { nextRunDate: schedule.nextRunDate } : {}),
                  });
                }}
                className={primaryButton}
              >
                {busy ? 'Guardando…' : 'Guardar'}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={ghostButton}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-dash-soft">
            {summary.frequencyLabel}
            {summary.nextRunDate && !cancelled ? ` · siguiente el ${formatRunDate(summary.nextRunDate, false)}` : ''}
          </p>
        )}
      </Block>

      <Block
        title="Envío"
        action={
          !cancelled && editing !== 'address' ? (
            <button
              type="button"
              onClick={() => {
                setAddress(addressToInput(detail.address));
                setEditing('address');
              }}
              className={ghostButton}
            >
              Cambiar
            </button>
          ) : null
        }
      >
        {editing === 'address' ? (
          <div className="flex flex-col gap-3">
            <AddressFields value={address} onChange={setAddress} errors={addressErrors(address)} idPrefix="recurrente-envio" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || Object.keys(addressErrors(address)).length > 0}
                onClick={() => void update({ address })}
                className={primaryButton}
              >
                {busy ? 'Guardando…' : 'Guardar dirección'}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={ghostButton}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-dash-soft">
            <span className="block font-semibold text-dash-ink">{detail.address.recipientName}</span>
            {addressLine(detail.address)}
          </p>
        )}
      </Block>

      <Block
        title="Nombre y mascota"
        action={
          !cancelled && editing !== 'details' ? (
            <button
              type="button"
              onClick={() => {
                setDetails({ name: summary.name ?? '', petId: summary.pet?.id ?? '' });
                setEditing('details');
              }}
              className={ghostButton}
            >
              Cambiar
            </button>
          ) : null
        }
      >
        {editing === 'details' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold text-dash-soft">
              Nombre
              <input
                value={details.name}
                maxLength={SUBSCRIPTION_NAME_MAX}
                onChange={(event) => setDetails((current) => ({ ...current, name: event.target.value }))}
                className={checkoutFieldClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-dash-soft">
              Mascota
              <select
                value={details.petId}
                onChange={(event) => setDetails((current) => ({ ...current, petId: event.target.value }))}
                className={checkoutFieldClass}
              >
                <option value="">Ninguna en especial</option>
                {pets.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void update({
                    name: details.name,
                    ...(details.petId ? { petId: details.petId } : summary.pet ? { clearPet: true } : {}),
                  })
                }
                className={primaryButton}
              >
                {busy ? 'Guardando…' : 'Guardar'}
              </button>
              <button type="button" onClick={() => setEditing(null)} className={ghostButton}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-dash-soft">
            {summary.name ?? 'Sin nombre'} · {summary.pet ? `para ${summary.pet.name}` : 'sin mascota'}
          </p>
        )}
      </Block>

      <Block
        title="Tarjeta"
        action={
          !cancelled && editing !== 'card' ? (
            <button type="button" onClick={() => setEditing('card')} className={ghostButton}>
              Cambiar tarjeta
            </button>
          ) : null
        }
      >
        <p className="text-sm text-dash-soft">
          {summary.card ? cardText(summary.card) : 'Sin tarjeta'}
          {summary.card?.expMonth && summary.card.expYear
            ? ` · vence ${String(summary.card.expMonth).padStart(2, '0')}/${String(summary.card.expYear).slice(-2)}`
            : ''}
        </p>
      </Block>

      <Block title="Pedidos anteriores">
        {history.length === 0 ? (
          <p className="text-sm text-dash-muted">Todavía no se ha creado ningún pedido.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-dash-line">
            {history.map((order) => (
              <li key={order.number}>
                <Link href={Routes.store.order(order.number)} className="flex items-center gap-3 py-2.5 hover:bg-dash-surface-2">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold tabular-nums text-dash-ink">{order.number}</span>
                      <OrderStatusPill order={order} />
                    </span>
                    <span className="text-xs text-dash-muted">{formatStoreDate(order.createdAt)}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-dash-ink">{formatPrice(order.totalCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <ConfirmModal
        isOpen={confirm === 'skip'}
        onClose={() => setConfirm(null)}
        onConfirm={() =>
          void run(() => skipCycle({ variables: { id } }), 'skipMyStoreSubscriptionCycle', 'No pudimos saltar la entrega.')
        }
        title="¿Saltar la siguiente entrega?"
        message={`No crearemos el pedido del ${formatRunDate(summary.nextRunDate)}. El siguiente sale en la fecha que le sigue.`}
        confirmText="Sí, saltarla"
        confirmButtonColor="blue"
        isLoading={busy}
      />
      <ConfirmModal
        isOpen={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        onConfirm={() =>
          void run(() => cancelSubscription({ variables: { id } }), 'cancelMyStoreSubscription', 'No pudimos cancelarlo.')
        }
        title="¿Cancelar este pedido recurrente?"
        message={
          summary.pendingOrderNumber
            ? `No haremos más cobros, y también cancelamos el pedido ${summary.pendingOrderNumber}, que sigue sin pagar.`
            : 'No haremos más pedidos ni cobros. Los pedidos ya pagados siguen su curso.'
        }
        confirmText="Sí, cancelar"
        isLoading={busy}
      />
    </div>
  );
}
