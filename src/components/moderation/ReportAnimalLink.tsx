"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HugeiconsIcon } from '@hugeicons/react';
import { Flag02Icon } from '@hugeicons/core-free-icons';
import { useUser } from 'kadesh/utils/UserContext';
import { Routes } from 'kadesh/core/routes';
import ReportContentSheet from './ReportContentSheet';
import { REPORTABLE } from './constants';

interface ReportAnimalLinkProps {
  animalId: string;
  /** Author of the report; the link doesn't show on your own reports. */
  ownerId?: string | null;
  className?: string;
}

const linkClass =
  'inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[#5a5a5a] underline-offset-2 hover:text-red-600 hover:underline dark:text-[#9aa3b2] dark:hover:text-red-400';

/** Discreet «Reportar esta publicación» on an animal's page. */
export default function ReportAnimalLink({ animalId, ownerId, className = '' }: ReportAnimalLinkProps) {
  const { user } = useUser();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (user?.id && ownerId && user.id === ownerId) return null;

  const content = (
    <>
      <HugeiconsIcon icon={Flag02Icon} size={14} strokeWidth={1.8} aria-hidden />
      Reportar esta publicación
    </>
  );

  return (
    <div className={className}>
      {user ? (
        <button type="button" onClick={() => setOpen(true)} className={linkClass}>
          {content}
        </button>
      ) : (
        <Link href={`${Routes.auth.login}?redirect=${encodeURIComponent(pathname || '/')}`} className={linkClass}>
          {content}
        </Link>
      )}
      <ReportContentSheet
        isOpen={open}
        onClose={() => setOpen(false)}
        entityType={REPORTABLE.ANIMAL}
        entityId={animalId}
        title="Reportar esta publicación"
      />
    </div>
  );
}
