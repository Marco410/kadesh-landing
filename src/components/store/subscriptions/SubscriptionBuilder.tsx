'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { sileo } from 'sileo';
import { Routes } from 'kadesh/core/routes';
import { cn } from 'kadesh/utils/cn';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import { useUser } from 'kadesh/utils/UserContext';
import { cart } from '../cart/cartStore';
import AddressFields, {
  EMPTY_ADDRESS,
  addressErrors,
  addressLine,
  addressToInput,
  checkoutFieldClass,
} from '../checkout/AddressFields';
import { MY_STORE_ADDRESSES_QUERY, type MyStoreAddressesResponse } from '../queries';
import type { CartItem, StoreAddressInput } from '../types';
import CardSetupForm from './CardSetupForm';
import ProductPicker from './ProductPicker';
import SubscriptionLines, { SubscriptionTotals } from './SubscriptionLines';
import {
  FREQUENCY_PRESETS,
  SUBSCRIPTION_MAX_INTERVAL,
  SUBSCRIPTION_MAX_LINES,
  SUBSCRIPTION_MAX_START_DAYS,
  SUBSCRIPTION_NAME_MAX,
  type FrequencyUnit,
} from './constants';
import { addDaysYmd, formatRunDate, mexicoToday } from './format';
import { useSubscriptionQuote } from './hooks/useSubscriptionQuote';
import {
  CREATE_SUBSCRIPTION_MUTATION,
  MY_PETS_FOR_STORE_QUERY,
  STORE_SUBSCRIPTION_TERMS_QUERY,
  type CreateSubscriptionInput,
  type MyPetsForStoreResponse,
  type StoreSubscriptionTermsResponse,
  type SubscriptionMutationResponse,
} from './queries';

const cardClass = 'rounded-3xl border border-dash-line bg-dash-surface p-4 shadow-dash sm:p-5';
const titleClass = 'mb-3 text-base font-bold tracking-[-0.02em] text-dash-ink';
const NEW_ADDRESS = 'nueva';
const CUSTOM = 'custom';

/**
 * New recurring order: products, who it is for (optional pet), how often, from when, where it goes
 * and the card it is charged to. The card is saved with a SetupIntent; creating it with today as
 * the first day creates and charges the first order right away.
 */
export default function SubscriptionBuilder({
  initialPetId,
  initialVariantId,
  fromCart,
}: {
  initialPetId: string | null;
  initialVariantId: string | null;
  fromCart: boolean;
}) {
  const router = useRouter();
  const client = useApolloClient();
  const { user } = useUser();
  const today = useMemo(() => mexicoToday(), []);

  const [items, setItems] = useState<CartItem[]>(() => {
    if (fromCart) return cart.items().slice(0, SUBSCRIPTION_MAX_LINES);
    return initialVariantId ? [{ variantId: initialVariantId, quantity: 1 }] : [];
  });
  const [petId, setPetId] = useState<string>(initialPetId ?? '');
  const [name, setName] = useState('');
  const [preset, setPreset] = useState('month-1');
  const [customUnit, setCustomUnit] = useState<FrequencyUnit>('week');
  const [customInterval, setCustomInterval] = useState(3);
  const [startDate, setStartDate] = useState(today);
  const [addressChoice, setAddressChoice] = useState<string | null>(null);
  const [address, setAddress] = useState<StoreAddressInput>(EMPTY_ADDRESS);
  const [showAddressErrors, setShowAddressErrors] = useState(false);

  const { quote, loading: quoting, error: quoteError } = useSubscriptionQuote(items);
  const { data: termsData } = useQuery<StoreSubscriptionTermsResponse>(STORE_SUBSCRIPTION_TERMS_QUERY, {
    fetchPolicy: 'cache-first',
  });
  const { data: petsData } = useQuery<MyPetsForStoreResponse>(MY_PETS_FOR_STORE_QUERY, {
    variables: { where: { owners: { some: { user: { id: { equals: user?.id } } } }, status: { equals: 'active' } } },
    skip: !user?.id,
    fetchPolicy: 'cache-first',
  });
  const { data: addressData } = useQuery<MyStoreAddressesResponse>(MY_STORE_ADDRESSES_QUERY, { fetchPolicy: 'cache-first' });
  const [createSubscription] = useMutation<SubscriptionMutationResponse>(CREATE_SUBSCRIPTION_MUTATION, {
    refetchQueries: ['MyStoreSubscriptions'],
  });

  const terms = termsData?.storeSubscriptionTerms;
  const pets = petsData?.pets ?? [];
  const pet = pets.find((entry) => entry.id === petId) ?? null;
  const saved = addressData?.myStoreAddresses ?? [];
  const choice = addressChoice ?? (saved[0]?.id || NEW_ADDRESS);
  const chosenSaved = saved.find((entry) => entry.id === choice) ?? null;
  const shippingAddress = chosenSaved ? addressToInput(chosenSaved) : address;
  const fieldErrors = addressErrors(shippingAddress);

  const frequency =
    preset === CUSTOM
      ? { unit: customUnit, interval: customInterval }
      : (() => {
          const found = FREQUENCY_PRESETS.find((entry) => entry.id === preset) ?? FREQUENCY_PRESETS[2];
          return { unit: found.unit, interval: found.interval };
        })();

  const maxDate = addDaysYmd(today, SUBSCRIPTION_MAX_START_DAYS);
  const dateOk = startDate >= today && startDate <= maxDate;
  const buyableLines = quote?.lines.filter((line) => !line.issue || line.issue === 'out_of_stock') ?? [];
  const problems: string[] = [];
  if (items.length === 0) problems.push('Agrega al menos un producto.');
  if (quote?.lines.some((line) => line.issue === 'unavailable')) problems.push('Quita los productos que ya no están a la venta.');
  if (!dateOk) problems.push('Elige una fecha de hoy a 90 días.');
  if (Object.keys(fieldErrors).length > 0) problems.push('Completa la dirección de envío.');
  const ready = problems.length === 0 && Boolean(quote) && buyableLines.length > 0 && !quoting && !quoteError;

  const create = async (setupIntentId: string) => {
    const input: CreateSubscriptionInput = {
      petId: petId || null,
      name: name.trim() || null,
      items,
      frequencyUnit: frequency.unit,
      frequencyInterval: frequency.interval,
      startDate,
      address: shippingAddress,
      setupIntentId,
    };
    try {
      const { data } = await createSubscription({ variables: { input } });
      const result = data?.createMyStoreSubscription;
      if (!result?.success || !result.subscription) {
        sileo.error({ title: result?.message ?? 'No pudimos crear tu pedido recurrente.' });
        return;
      }
      if (result.chargeStatus === 'failed') sileo.warning({ title: result.message });
      else sileo.success({ title: result.message });
      // A new address was added to the book: the next screen that lists them asks again.
      if (choice === NEW_ADDRESS) {
        client.cache.evict({ fieldName: 'myStoreAddresses' });
        client.cache.gc();
      }
      // A charge today leaves a notice (paid or failed): the bell's count catches up once.
      if (result.chargeStatus) void client.refetchQueries({ include: ['NotificationUnreadCount'] });
      if (fromCart) cart.clear();
      router.push(Routes.store.subscription(result.subscription.summary.id));
    } catch (err) {
      sileo.error({ title: friendlyErrorText(err, 'No pudimos crear tu pedido recurrente. Intenta de nuevo.') });
    }
  };

  const discountText = terms
    ? [
        terms.discountPercent > 0 ? `${terms.discountPercent} % de descuento` : null,
        terms.freeShipping ? 'envío gratis' : null,
      ]
        .filter(Boolean)
        .join(' y ')
    : '';

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-4">
        <section className={cardClass} aria-labelledby="recurrente-productos">
          <h2 id="recurrente-productos" className={titleClass}>
            1. Qué quieres recibir
          </h2>
          <SubscriptionLines items={items} quote={quote} onChange={setItems} />
          {items.length < SUBSCRIPTION_MAX_LINES ? (
            <div className="mt-4">
              <ProductPicker
                animalType={pet?.animal_type?.name ?? null}
                selectedVariantIds={items.map((item) => item.variantId)}
                onAdd={(variantId) => setItems((current) => [...current, { variantId, quantity: 1 }])}
              />
            </div>
          ) : null}
        </section>

        <section className={cardClass} aria-labelledby="recurrente-para">
          <h2 id="recurrente-para" className={titleClass}>
            2. Para quién es (opcional)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold text-dash-soft">
              Mascota
              <select value={petId} onChange={(event) => setPetId(event.target.value)} className={checkoutFieldClass}>
                <option value="">Ninguna en especial</option>
                {pets.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold text-dash-soft">
              Nombre del pedido
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={SUBSCRIPTION_NAME_MAX}
                placeholder="Ej. Croquetas del mes"
                className={checkoutFieldClass}
              />
            </label>
          </div>
        </section>

        <section className={cardClass} aria-labelledby="recurrente-frecuencia">
          <h2 id="recurrente-frecuencia" className={titleClass}>
            3. Cada cuánto y desde cuándo
          </h2>
          <fieldset>
            <legend className="sr-only">Frecuencia</legend>
            <div className="flex flex-wrap gap-2">
              {[...FREQUENCY_PRESETS.map((entry) => ({ id: entry.id, label: entry.label })), { id: CUSTOM, label: 'Otra' }].map(
                (entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={preset === entry.id}
                    onClick={() => setPreset(entry.id)}
                    className={cn(
                      'inline-flex min-h-11 items-center rounded-xl border-2 px-4 text-sm font-semibold transition-colors',
                      preset === entry.id
                        ? 'border-kadesh bg-kadesh-50 text-kadesh-700 dark:bg-kadesh/15 dark:text-kadesh-300'
                        : 'border-dash-line-strong text-dash-ink hover:border-kadesh',
                    )}
                  >
                    {entry.label}
                  </button>
                ),
              )}
            </div>
          </fieldset>
          {preset === CUSTOM ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-dash-soft">
              <span>Cada</span>
              <label className="sr-only" htmlFor="recurrente-intervalo">
                Número
              </label>
              <input
                id="recurrente-intervalo"
                type="number"
                min={1}
                max={SUBSCRIPTION_MAX_INTERVAL}
                value={customInterval}
                onChange={(event) =>
                  setCustomInterval(Math.max(1, Math.min(SUBSCRIPTION_MAX_INTERVAL, Math.floor(Number(event.target.value)) || 1)))
                }
                className={cn(checkoutFieldClass, 'w-20')}
              />
              <label className="sr-only" htmlFor="recurrente-unidad">
                Semanas o meses
              </label>
              <select
                id="recurrente-unidad"
                value={customUnit}
                onChange={(event) => setCustomUnit(event.target.value as FrequencyUnit)}
                className={cn(checkoutFieldClass, 'w-36')}
              >
                <option value="week">semanas</option>
                <option value="month">meses</option>
              </select>
            </div>
          ) : null}
          <label className="mt-4 flex max-w-xs flex-col gap-1 text-sm font-semibold text-dash-soft" htmlFor="recurrente-inicio">
            Primer pedido
            <input
              id="recurrente-inicio"
              type="date"
              min={today}
              max={maxDate}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className={checkoutFieldClass}
            />
          </label>
          <p className="mt-2 text-sm text-dash-muted">
            {startDate === today
              ? 'Creamos y cobramos tu primer pedido en cuanto guardes tu tarjeta.'
              : dateOk
                ? `Tu primer pedido se crea el ${formatRunDate(startDate)}.`
                : 'Elige una fecha de hoy a 90 días.'}
          </p>
        </section>

        <section className={cardClass} aria-labelledby="recurrente-envio">
          <h2 id="recurrente-envio" className={titleClass}>
            4. A dónde lo enviamos
          </h2>
          {saved.length > 0 ? (
            <fieldset className="mb-4 flex flex-col gap-2">
              <legend className="sr-only">Dirección guardada</legend>
              {saved.map((entry) => (
                <label
                  key={entry.id ?? entry.street}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3',
                    choice === entry.id ? 'border-kadesh bg-kadesh-50 dark:bg-kadesh/15' : 'border-dash-line',
                  )}
                >
                  <input
                    type="radio"
                    name="recurrente-direccion"
                    checked={choice === entry.id}
                    onChange={() => setAddressChoice(entry.id)}
                    className="mt-1 size-4 accent-[var(--color-kadesh)]"
                  />
                  <span className="min-w-0 text-sm text-dash-soft">
                    <span className="block font-semibold text-dash-ink">
                      {entry.label ? `${entry.label} · ` : ''}
                      {entry.recipientName}
                    </span>
                    {addressLine(entry)}
                  </span>
                </label>
              ))}
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 text-sm font-semibold text-dash-ink',
                  choice === NEW_ADDRESS ? 'border-kadesh bg-kadesh-50 dark:bg-kadesh/15' : 'border-dash-line',
                )}
              >
                <input
                  type="radio"
                  name="recurrente-direccion"
                  checked={choice === NEW_ADDRESS}
                  onChange={() => setAddressChoice(NEW_ADDRESS)}
                  className="size-4 accent-[var(--color-kadesh)]"
                />
                Otra dirección
              </label>
            </fieldset>
          ) : null}
          {!chosenSaved ? (
            <div onBlur={() => setShowAddressErrors(true)}>
              <AddressFields
                value={address}
                onChange={setAddress}
                errors={showAddressErrors ? fieldErrors : {}}
                idPrefix="recurrente-direccion"
              />
            </div>
          ) : null}
        </section>

        <section className={cardClass} aria-labelledby="recurrente-tarjeta">
          <h2 id="recurrente-tarjeta" className={titleClass}>
            5. Tarjeta para los cobros
          </h2>
          {ready ? (
            <CardSetupForm
              submitLabel={startDate === today ? 'Guardar tarjeta y hacer mi primer pedido' : 'Guardar tarjeta y crear pedido recurrente'}
              onSaved={create}
            />
          ) : (
            <ul className="list-disc pl-5 text-sm text-dash-muted">
              {(problems.length ? problems : ['Calculando el total…']).map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className={cn(cardClass, 'lg:sticky lg:top-28')} aria-labelledby="recurrente-resumen">
        <h2 id="recurrente-resumen" className={titleClass}>
          Tu pedido recurrente
        </h2>
        {quote ? (
          <SubscriptionTotals quote={quote} loading={quoting} />
        ) : (
          <p className="text-sm text-dash-muted">{quoting ? 'Calculando…' : 'Agrega productos para ver el total.'}</p>
        )}
        {quoteError ? (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
            No pudimos calcular el total. Revisa tu conexión.
          </p>
        ) : null}
        <p className="mt-3 text-sm text-dash-soft">
          {FREQUENCY_PRESETS.find((entry) => entry.unit === frequency.unit && entry.interval === frequency.interval)?.label ??
            `Cada ${frequency.interval} ${frequency.unit === 'week' ? 'semanas' : 'meses'}`}
          {pet ? ` · para ${pet.name}` : ''}
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-xs text-dash-muted">
          {discountText ? <li>Por ser recurrente: {discountText}.</li> : null}
          <li>Te avisamos {terms?.reminderDays ?? 3} días antes de cada pedido: puedes editarlo, saltarlo o pausarlo.</li>
          <li>
            Cobramos el precio del día. Si un precio sube más de {terms?.maxAutoIncreasePercent ?? 10} %, ese producto espera a que
            aceptes el nuevo.
          </li>
          <li>Si un cobro falla, lo intentamos {(terms?.maxAttempts ?? 3) - 1} veces más y te avisamos.</li>
        </ul>
        <Link href={Routes.store.subscriptions} className="mt-3 inline-flex min-h-11 items-center px-1 text-sm font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300">
          Cancelar
        </Link>
      </aside>
    </div>
  );
}
