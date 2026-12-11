import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, ArrowRight01Icon, FavouriteIcon } from '@hugeicons/core-free-icons';
import ReportLink from 'kadesh/components/animals/ReportLink';
import { ReunionCard } from 'kadesh/components/home';
import { fetchHomeCases, REUNIONS_PAGE_SIZE } from 'kadesh/components/home/server';
import { Footer, Navigation } from 'kadesh/components/layout';
import { Routes } from 'kadesh/core/routes';
import { SITE_URL } from 'kadesh/core/site';

/** Misma ventana de 10 min que la portada; las fotos son URLs firmadas de 1 h. */
export const revalidate = 600;

const TITLE = 'Ya volvieron a casa';
const DESCRIPTION =
  'Mascotas que volvieron con su familia o encontraron hogar gracias a KADESH Pet. Casos reales, con lo que contaron sus familias.';

type SearchParams = Promise<{ pagina?: string | string[] }>;

function pageNumber(raw: string | string[] | undefined): number | null {
  if (raw === undefined) return 1;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!/^\d+$/.test(value)) return null;
  const page = Number(value);
  return page >= 1 ? page : null;
}

function pageHref(page: number): string {
  return page <= 1 ? Routes.reunions : `${Routes.reunions}?pagina=${page}`;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const page = pageNumber((await searchParams).pagina) ?? 1;
  const url = `${SITE_URL}${pageHref(page)}`;
  return {
    title: page > 1 ? `${TITLE} · página ${page}` : TITLE,
    description: DESCRIPTION,
    alternates: { canonical: url },
    openGraph: { title: `${TITLE} | KADESH`, description: DESCRIPTION, url },
  };
}

/**
 * `/reencuentros`: todos los casos cerrados con hogar (volvió con su familia, adoptado, otro
 * hogar), del cierre más reciente al más viejo, 24 por página (`?pagina=2`). Una consulta de
 * servidor por página (`petHomeCases`); el navegador no pide nada. La historia sale solo si la
 * familia aceptó publicarla.
 */
export default async function ReunionsPage({ searchParams }: { searchParams: SearchParams }) {
  const page = pageNumber((await searchParams).pagina);
  if (page === null) notFound();

  const { total, cases } = await fetchHomeCases({
    take: REUNIONS_PAGE_SIZE,
    skip: (page - 1) * REUNIONS_PAGE_SIZE,
  });
  const pages = Math.max(1, Math.ceil(total / REUNIONS_PAGE_SIZE));
  if (page > pages) notFound();

  return (
    <div className="min-h-screen bg-[#f7f8fa] dark:bg-night">
      <Navigation />

      <header className="border-b border-[#ececec] bg-white px-4 pb-10 pt-[calc(72px+2.5rem)] dark:border-white/10 dark:bg-night-raised sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <HugeiconsIcon icon={FavouriteIcon} size={18} strokeWidth={1.8} aria-hidden="true" />
              {total > 0 ? `${total} ${total === 1 ? 'ya tiene' : 'ya tienen'} hogar` : 'Reencuentros'}
            </p>
            <h1 className="text-4xl font-black tracking-[-0.035em] text-[#121212] dark:text-white sm:text-5xl">{TITLE}</h1>
            <p className="mt-3 text-lg leading-relaxed text-[#3a3a3a] dark:text-[#d0d0d0]">
              Casos reales que se cerraron en Kadesh Pet. Cuando la familia quiso contarlo, va su historia.
            </p>
          </div>
          <ReportLink
            href={`${Routes.animals.new}?status=lost`}
            className="inline-flex min-h-11 shrink-0 items-center self-start rounded-full bg-kadesh-600 px-5 text-sm font-semibold text-white hover:bg-kadesh-700 md:self-auto"
          >
            ¿Se perdió la tuya? Repórtala gratis
          </ReportLink>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {cases.length === 0 ? (
          <p className="py-16 text-center text-lg text-[#5a5a5a] dark:text-[#9aa3b2]">
            Todavía no hay casos cerrados con hogar. Cuando una mascota vuelva a casa, aparecerá aquí.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((story) => (
              <li key={story.id} className="relative flex">
                <ReunionCard story={story} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 ? (
          <nav aria-label="Páginas" className="mt-10 flex items-center justify-center gap-4">
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#dcdcdc] bg-white px-4 text-sm font-semibold text-[#212121] hover:bg-[#f2f2f2] dark:border-white/15 dark:bg-night-raised dark:text-white dark:hover:bg-white/5"
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
                Anterior
              </Link>
            ) : null}
            <span className="text-sm tabular-nums text-[#5a5a5a] dark:text-[#9aa3b2]">
              Página {page} de {pages}
            </span>
            {page < pages ? (
              <Link
                href={pageHref(page + 1)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#dcdcdc] bg-white px-4 text-sm font-semibold text-[#212121] hover:bg-[#f2f2f2] dark:border-white/15 dark:bg-night-raised dark:text-white dark:hover:bg-white/5"
              >
                Siguiente
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            ) : null}
          </nav>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
