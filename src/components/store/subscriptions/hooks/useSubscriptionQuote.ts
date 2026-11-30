'use client';

import { useEffect, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { STORE_QUOTE_DEBOUNCE_MS } from '../../constants';
import type { CartItem, CartQuote } from '../../types';
import {
  STORE_SUBSCRIPTION_QUOTE_QUERY,
  type StoreSubscriptionQuoteResponse,
  type StoreSubscriptionQuoteVariables,
} from '../queries';

/**
 * Quote of the lines of a recurring order being built or edited (with the recurring discount and
 * shipping). One request per pause after the lines change, like the cart; never on a timer.
 */
export function useSubscriptionQuote(items: CartItem[]): { quote: CartQuote | null; loading: boolean; error: boolean } {
  const client = useApolloClient();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const key = JSON.stringify(items);

  useEffect(() => {
    const id = ++requestId.current;
    if (items.length === 0) {
      setQuote(null);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => {
      client
        .query<StoreSubscriptionQuoteResponse, StoreSubscriptionQuoteVariables>({
          query: STORE_SUBSCRIPTION_QUOTE_QUERY,
          variables: { items },
          fetchPolicy: 'network-only',
        })
        .then(({ data }) => {
          if (id !== requestId.current) return;
          setQuote(data.storeCartQuote);
          setError(false);
        })
        .catch(() => {
          if (id === requestId.current) setError(true);
        })
        .finally(() => {
          if (id === requestId.current) setLoading(false);
        });
    }, STORE_QUOTE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // `key` stands for `items`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, client]);

  return { quote, loading, error };
}
