'use client';

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { DirectoryPagination } from 'kadesh/components/shared';
import { cn } from 'kadesh/utils/cn';

export type RescueDirectoryTypeOption = { value: string; label: string; count: number };

/** Pause before the search goes to the URL (and to the back). */
const SEARCH_DEBOUNCE_MS = 300;

const chipClass =
  'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kadesh';
const chipOn = 'border-[#121212] bg-[#121212] text-white dark:border-white dark:bg-white dark:text-[#121212]';
const chipOff =
  'border-[#dcdcdc] bg-white text-[#3a3a3a] hover:border-kadesh dark:border-white/15 dark:bg-night dark:text-[#d0d0d0]';

function buildHref(pathname: string, params: { q: string; tipo: string | null; pagina: number }): string {
  const search = new URLSearchParams();
  if (params.q.trim()) search.set('q', params.q.trim());
  if (params.tipo) search.set('tipo', params.tipo);
  if (params.pagina > 1) search.set('pagina', String(params.pagina));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Search, type and page of the spaces directory. They live in the URL (`?q=&tipo=&pagina=`) and the
 * server answers with that page already painted; here only the URL changes.
 */
export default function RescueDirectoryFilters({
  term,
  type,
  page,
  totalPages,
  total,
  allCount,
  types,
  children,
}: {
  term: string;
  type: string | null;
  page: number;
  totalPages: number;
  total: number;
  allCount: number;
  types: RescueDirectoryTypeOption[];
  /** The cards of this page, painted by the server. */
  children: ReactNode;
}) {
  const searchId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(term);
  const lastSent = useRef(term);

  // Back/forward in the browser: the box follows the URL.
  useEffect(() => {
    setQuery(term);
    lastSent.current = term;
  }, [term]);

  const go = (params: { q: string; tipo: string | null; pagina: number }, scroll = false) => {
    lastSent.current = params.q;
    startTransition(() => router.push(buildHref(pathname, params), { scroll }));
  };

  useEffect(() => {
    if (query.trim() === lastSent.current.trim()) return;
    const timer = window.setTimeout(() => go({ q: query, tipo: type, pagina: 1 }), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
    // `go` changes every render; the search only depends on what is typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const filtered = Boolean(type || term.trim());

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <label htmlFor={searchId} className="mb-1.5 block text-sm font-semibold text-[#3a3a3a] dark:text-[#d0d0d0]">
            Busca por nombre o ciudad
          </label>
          <div className="relative">
            <HugeiconsIcon
              icon={Search01Icon}
              size={18}
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#5a5a5a] dark:text-[#9aa3b2]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ej. Morelia o Patitas"
              autoComplete="off"
              className="min-h-12 w-full rounded-xl border border-[#d8dee8] bg-white pr-4 pl-10 text-[#121212] placeholder:text-[#7a7a7a] focus:border-kadesh focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kadesh dark:border-white/15 dark:bg-night-raised dark:text-white dark:placeholder:text-[#8a93a3]"
            />
          </div>
        </div>
        {types.length > 1 || type ? (
          <div role="group" aria-label="Tipo de espacio" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={type === null}
              onClick={() => go({ q: query, tipo: null, pagina: 1 })}
              className={cn(chipClass, type === null ? chipOn : chipOff)}
            >
              Todos <span className="opacity-70">({allCount})</span>
            </button>
            {types.map((option) => {
              const active = type === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => go({ q: query, tipo: active ? null : option.value, pagina: 1 })}
                  className={cn(chipClass, active ? chipOn : chipOff)}
                >
                  {option.label} <span className="opacity-70">({option.count})</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <p role="status" className="mb-4 text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
        {pending
          ? 'Buscando…'
          : filtered
            ? `${total} ${total === 1 ? 'espacio encontrado' : 'espacios encontrados'}`
            : `${total} ${total === 1 ? 'espacio verificado' : 'espacios verificados'}`}
      </p>

      <div className={cn('transition-opacity', pending && 'opacity-60')} aria-busy={pending}>
        {total > 0 ? (
          children
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d8dee8] bg-white px-6 py-12 text-center dark:border-white/15 dark:bg-night-raised">
            <p className="text-lg font-bold text-[#121212] dark:text-white">No encontramos espacios con esa búsqueda</p>
            <p className="mx-auto mt-1 max-w-md text-[#5a5a5a] dark:text-[#b0b0b0]">Prueba con otra ciudad o quita el filtro.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                go({ q: '', tipo: null, pagina: 1 });
              }}
              className="mt-5 inline-flex min-h-11 items-center rounded-xl border-2 border-kadesh px-5 font-semibold text-kadesh-700 transition-colors hover:bg-kadesh hover:text-white dark:text-kadesh-200"
            >
              Ver todos
            </button>
          </div>
        )}
      </div>

      <DirectoryPagination
        currentPage={page}
        totalPages={totalPages}
        onPage={(next) => go({ q: term, tipo: type, pagina: next }, true)}
        onPrevious={() => go({ q: term, tipo: type, pagina: page - 1 }, true)}
        onNext={() => go({ q: term, tipo: type, pagina: page + 1 }, true)}
        hasPreviousPage={page > 1}
        hasNextPage={page < totalPages}
      />
    </div>
  );
}
