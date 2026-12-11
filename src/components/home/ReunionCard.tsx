import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { Location01Icon } from '@hugeicons/core-free-icons';
import { animalDetailHref } from 'kadesh/components/animals/animalSlug';
import ReunionCover from './ReunionCover';
import type { ReunionStory } from './server';

const OUTCOME_LABEL: Record<string, string> = {
  reunited: 'Volvió a casa',
  adopted: 'Adoptado',
  other_home: 'Encontró hogar',
};

/** Cuando la familia no publicó su historia, una línea según cómo terminó el caso. */
const OUTCOME_LINE: Record<string, string> = {
  reunited: 'Su familia lo encontró y cerró el caso en Kadesh Pet.',
  adopted: 'Encontró una familia que lo adoptó.',
  other_home: 'Encontró un nuevo hogar.',
};

const COVER_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

function closedMonth(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' });
}

/**
 * Tarjeta de un caso cerrado con hogar («Ya volvieron a casa» en la portada y `/reencuentros`).
 * Todas miden lo mismo: foto 4:3, nombre en una línea, lugar en una línea y tres líneas de texto
 * reservadas, haya historia o no. Va dentro de un `<li className="relative flex">`.
 */
export default function ReunionCard({ story }: { story: ReunionStory }) {
  const month = closedMonth(story.closedAt);
  const place = story.city || story.state;
  const meta = [place, month].filter(Boolean).join(' · ');

  return (
    <article className="group flex w-full flex-col overflow-hidden rounded-2xl border border-[#ececec] bg-white transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(15,35,80,0.1)] dark:border-white/10 dark:bg-night-raised">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#e8edf3] dark:bg-[#2a3548]">
        <ReunionCover src={story.coverUrl} alt={story.displayName} sizes={COVER_SIZES} />
        <span className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-md">
          {OUTCOME_LABEL[story.outcome] ?? 'Con hogar'}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="truncate text-lg font-bold text-[#212121] dark:text-white">
          <Link href={animalDetailHref(story)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {story.displayName}
          </Link>
        </h3>
        <p className="flex min-h-5 items-center gap-1.5 text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
          {place ? (
            <HugeiconsIcon icon={Location01Icon} size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
          ) : null}
          <span className="truncate">{meta}</span>
        </p>
        {story.story ? (
          <blockquote className="mt-1 line-clamp-3 min-h-[4.875em] text-[15px] leading-relaxed text-[#3a3a3a] dark:text-[#d0d0d0]">
            «{story.story}»
          </blockquote>
        ) : (
          <p className="mt-1 line-clamp-3 min-h-[4.875em] text-[15px] leading-relaxed text-[#5a5a5a] dark:text-[#9aa3b2]">
            {OUTCOME_LINE[story.outcome] ?? 'Ya tiene un hogar.'}
          </p>
        )}
      </div>
    </article>
  );
}
