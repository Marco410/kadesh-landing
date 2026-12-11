import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { FavouriteIcon } from '@hugeicons/core-free-icons';
import ReportLink from 'kadesh/components/animals/ReportLink';
import { Routes } from 'kadesh/core/routes';
import ReunionCard from './ReunionCard';
import type { HomeCasesPage } from './server';

/** Con menos casos la sección se ve vacía: mejor no pintarla. */
const MIN_STORIES = 2;
/** La cifra de arriba solo se muestra desde aquí (misma regla que el hero). */
export const MIN_COUNT_TO_SHOW = 10;

/**
 * «Ya volvieron a casa»: los últimos casos cerrados con hogar (`petHomeCases`), primero los que
 * traen historia publicada por su familia (`storyConsent`). Va justo después de los reportes: a
 * quien busca le dice que sí funciona. Lleva a `/reencuentros`, con todos. Componente de servidor:
 * todo llega en el HTML. Con menos de `MIN_STORIES` no se pinta.
 */
export default function ReunionsSection({
  data,
}: {
  data: HomeCasesPage;
}) {
  const { cases, total } = data;
  if (cases.length < MIN_STORIES) return null;

  return (
    <section
      id="reencuentros"
      aria-labelledby="reencuentros-heading"
      className="relative w-full scroll-mt-20 bg-white py-24 dark:bg-night"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <HugeiconsIcon icon={FavouriteIcon} size={16} strokeWidth={1.8} aria-hidden="true" />
            {total >= MIN_COUNT_TO_SHOW ? `${total} ya tienen hogar` : 'Reencuentros'}
          </p>
          <h2
            id="reencuentros-heading"
            className="mb-4 text-4xl font-black tracking-[-0.03em] text-[#121212] dark:text-white sm:text-5xl"
          >
            Ya volvieron a casa
          </h2>
          <p className="text-lg text-[#5a5a5a] dark:text-[#b0b0b0]">
            Casos reales que se cerraron en Kadesh Pet, con lo que contaron sus familias. Sin testimonios inventados.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((story) => (
            <li key={story.id} className="relative flex">
              <ReunionCard story={story} />
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:gap-8">
          {total > cases.length ? (
            <Link
              href={Routes.reunions}
              className="inline-flex min-h-11 items-center rounded-full bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
            >
              Ver los {total} casos
            </Link>
          ) : null}
          <ReportLink
            href={`${Routes.animals.new}?status=lost`}
            className="inline-flex min-h-11 items-center font-semibold text-kadesh-700 hover:underline dark:text-kadesh-300"
          >
            ¿Se perdió la tuya? Repórtala gratis →
          </ReportLink>
        </div>
      </div>
    </section>
  );
}
