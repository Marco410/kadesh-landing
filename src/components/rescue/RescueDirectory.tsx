import Link from 'next/link';
import { HugeiconsIcon } from '@hugeicons/react';
import { Award01Icon, Location01Icon } from '@hugeicons/core-free-icons';
import { Routes } from 'kadesh/core/routes';
import { RESCUE_DIRECTORY_PAGE_SIZE, RESCUE_ORG_TYPE_OPTIONS, rescueTypeLabel } from './constants';
import RescueAvatar from './RescueAvatar';
import RescueDirectoryFilters from './RescueDirectoryFilters';
import { rescueLocation, rescueTypePluralLabel } from './rescue-seo';
import type { RescueDirectoryItem, RescueDirectoryPage } from './server';

type DirectoryOrg = RescueDirectoryItem & { slug: string };

function countsText(org: RescueDirectoryItem): string {
  const parts = [
    org.inAdoptionCount > 0 ? `${org.inAdoptionCount.toLocaleString('es-MX')} en adopción` : '',
    org.adoptedCount > 0
      ? `${org.adoptedCount.toLocaleString('es-MX')} ${org.adoptedCount === 1 ? 'adoptado' : 'adoptados'}`
      : '',
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(' · ');
  return org.publishedCount > 0
    ? `${org.publishedCount.toLocaleString('es-MX')} ${org.publishedCount === 1 ? 'animal publicado' : 'animales publicados'}`
    : 'Recién llegado a KADESH';
}

/** Tarjeta de un espacio en el directorio (servidor, sin hooks). */
export function RescueOrgCard({ org }: { org: DirectoryOrg }) {
  const where = rescueLocation(org);
  return (
    <article className="group relative flex h-full items-start gap-4 rounded-2xl border border-[#ececec] bg-white p-5 transition-[transform,box-shadow] duration-200 hover:shadow-[0_16px_40px_rgba(15,35,80,0.1)] has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-kadesh has-[a:focus-visible]:ring-offset-2 motion-safe:hover:-translate-y-0.5 dark:border-white/10 dark:bg-night-raised dark:ring-offset-night">
      <RescueAvatar name={org.name} logoUrl={org.logo?.url} size="lg" />
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-bold leading-snug text-[#121212] dark:text-white">
          <Link href={Routes.organizations.detail(org.slug)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {org.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-[#5a5a5a] dark:text-[#b0b0b0]">{rescueTypeLabel(org.type)}</p>
        {where ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5a5a5a] dark:text-[#b0b0b0]">
            <HugeiconsIcon icon={Location01Icon} size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{where}</span>
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {org.isAlly ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-kadesh px-2.5 py-0.5 text-xs font-bold text-white">
              <HugeiconsIcon icon={Award01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
              Aliado KADESH
            </span>
          ) : null}
          <span className="text-sm font-semibold text-[#3a3a3a] dark:text-[#d0d0d0]">{countsText(org)}</span>
        </div>
      </div>
    </article>
  );
}

/**
 * Directorio de espacios verificados (`/organizaciones`). El servidor trae una página ya filtrada
 * (búsqueda y tipo en el back) y pinta sus tarjetas; `RescueDirectoryFilters` solo cambia la URL.
 */
export default function RescueDirectory({
  data,
  term,
  type,
  page,
}: {
  data: RescueDirectoryPage;
  term: string;
  type: string | null;
  page: number;
}) {
  const listed = data.orgs.filter((org): org is DirectoryOrg => Boolean(org.slug));
  const types = RESCUE_ORG_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: rescueTypePluralLabel(option.value),
    count: data.typeCounts[option.value] ?? 0,
  })).filter((option) => option.count > 0 || option.value === type);

  return (
    <RescueDirectoryFilters
      term={term}
      type={type}
      page={page}
      totalPages={Math.max(1, Math.ceil(data.total / RESCUE_DIRECTORY_PAGE_SIZE))}
      total={data.total}
      allCount={data.allCount}
      types={types}
    >
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listed.map((org) => (
          <li key={org.id}>
            <RescueOrgCard org={org} />
          </li>
        ))}
      </ul>
    </RescueDirectoryFilters>
  );
}
