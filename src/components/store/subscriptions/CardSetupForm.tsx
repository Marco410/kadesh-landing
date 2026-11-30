'use client';

import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@apollo/client';
import { useTheme } from 'next-themes';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { HugeiconsIcon } from '@hugeicons/react';
import { CreditCardIcon } from '@hugeicons/core-free-icons';
import { SITE_URL } from 'kadesh/core/site';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import { getStripe } from 'kadesh/utils/stripe';
import { START_SUBSCRIPTION_SETUP_MUTATION, type StartSubscriptionSetupResponse } from './queries';

function SetupForm({ submitLabel, onSaved }: { submitLabel: string; onSaved: (setupIntentId: string) => Promise<void> | void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A SetupIntent is confirmed once. If saving it in Kadesh fails, trying again sends the same one
  // instead of confirming it again (Stripe would refuse).
  const confirmedId = useRef<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements || saving) return;
    setSaving(true);
    setError(null);
    let setupIntentId = confirmedId.current;
    if (!setupIntentId) {
      const origin = typeof window !== 'undefined' ? window.location.href : SITE_URL;
      // Stripe resolves 3D Secure here, with the person present: later charges go without it.
      const result = await stripe.confirmSetup({ elements, confirmParams: { return_url: origin }, redirect: 'if_required' });
      if (result.error || !result.setupIntent?.id) {
        setError(result.error?.message ?? 'No pudimos guardar tu tarjeta. Intenta con otra.');
        setSaving(false);
        return;
      }
      setupIntentId = result.setupIntent.id;
      confirmedId.current = setupIntentId;
    }
    try {
      await onSaved(setupIntentId);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <PaymentElement onChange={() => setError((current) => (current ? null : current))} />
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!stripe || saving}
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-kadesh px-6 font-semibold text-white hover:bg-kadesh-600 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kadesh"
      >
        {saving ? 'Guardando…' : submitLabel}
      </button>
      <p className="text-center text-xs text-dash-muted">
        Stripe guarda tu tarjeta para los cobros de este pedido recurrente. Kadesh no ve sus datos.
      </p>
    </form>
  );
}

/**
 * Saves a card for recurring charges: asks the backend for a SetupIntent when the person decides to
 * add a card (not on mount), and confirms it with Stripe Elements. `onSaved` gets the SetupIntent id.
 */
export default function CardSetupForm({
  submitLabel,
  onSaved,
}: {
  submitLabel: string;
  onSaved: (setupIntentId: string) => Promise<void> | void;
}) {
  const { resolvedTheme } = useTheme();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startSetup, { loading }] = useMutation<StartSubscriptionSetupResponse>(START_SUBSCRIPTION_SETUP_MUTATION);

  const options = useMemo(
    () =>
      clientSecret
        ? {
            clientSecret,
            locale: 'es' as const,
            appearance: { theme: resolvedTheme === 'dark' ? ('night' as const) : ('stripe' as const) },
          }
        : null,
    [clientSecret, resolvedTheme],
  );

  const begin = async () => {
    setError(null);
    try {
      const { data } = await startSetup();
      const result = data?.startStoreSubscriptionSetup;
      if (result?.success && result.clientSecret) setClientSecret(result.clientSecret);
      else setError(result?.message ?? 'No pudimos preparar el registro de tu tarjeta.');
    } catch (err) {
      setError(friendlyErrorText(err, 'No pudimos preparar el registro de tu tarjeta. Intenta de nuevo.'));
    }
  };

  if (!options) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => void begin()}
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-dash-line-strong px-6 font-semibold text-dash-ink hover:border-kadesh disabled:opacity-60"
        >
          <HugeiconsIcon icon={CreditCardIcon} size={18} aria-hidden="true" />
          {loading ? 'Preparando…' : 'Agregar tarjeta'}
        </button>
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Elements stripe={getStripe()} options={options}>
      <SetupForm submitLabel={submitLabel} onSaved={onSaved} />
    </Elements>
  );
}
