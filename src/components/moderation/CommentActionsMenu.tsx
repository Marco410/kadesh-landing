"use client";

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sileo } from 'sileo';
import { HugeiconsIcon } from '@hugeicons/react';
import { Flag02Icon, MoreHorizontalIcon, UserBlock01Icon } from '@hugeicons/core-free-icons';
import { ConfirmModal } from 'kadesh/components/shared';
import { useUser } from 'kadesh/utils/UserContext';
import { Routes } from 'kadesh/core/routes';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import ReportContentSheet from './ReportContentSheet';
import { useBlockedUsers } from './hooks/useBlockedUsers';
import type { ModerationAuthor, ReportableKind } from './types';

interface CommentActionsMenuProps {
  entityType: ReportableKind;
  entityId: string;
  author: ModerationAuthor;
}

const triggerClass =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5a5a5a] hover:bg-[#f0f2f5] hover:text-[#121212] dark:text-[#9aa3b2] dark:hover:bg-white/10 dark:hover:text-[#eef1f6]';

const itemClass =
  'flex min-h-11 w-full items-center gap-2.5 px-3 text-left text-sm text-[#121212] hover:bg-[#f7f8fa] focus:bg-[#f7f8fa] focus:outline-none dark:text-[#eef1f6] dark:hover:bg-white/5 dark:focus:bg-white/5';

/**
 * «⋯» on someone else's comment: report it or block its author. Signed out, it goes to the
 * login and comes back to the same page. Don't render it on the person's own comments.
 */
export default function CommentActionsMenu({ entityType, entityId, author }: CommentActionsMenuProps) {
  const { user } = useUser();
  const pathname = usePathname();
  const menuId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const { block, blocking } = useBlockedUsers();
  const authorName = author.name.trim() || 'esta persona';

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    // The first option gets the focus, like a native menu.
    wrapperRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        href={`${Routes.auth.login}?redirect=${encodeURIComponent(pathname || '/')}`}
        className={triggerClass}
        aria-label="Inicia sesión para reportar o bloquear"
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={1.8} />
      </Link>
    );
  }

  const confirmBlock = async () => {
    try {
      await block(author);
      setBlockOpen(false);
      sileo.success({ title: `Bloqueaste a ${authorName}`, description: 'Ya no verás sus comentarios. Puedes desbloquearlo desde tu perfil.' });
    } catch (err) {
      sileo.error({ title: friendlyErrorText(err, 'No pudimos bloquear a esta persona. Intenta de nuevo.') });
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={triggerClass}
        aria-label="Más opciones del comentario"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={1.8} />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-9 z-20 w-60 overflow-hidden rounded-xl border border-[#ececec] bg-white py-1 shadow-[0_12px_32px_rgba(15,35,80,0.16)] dark:border-white/10 dark:bg-night-raised"
        >
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() => {
              setOpen(false);
              setReportOpen(true);
            }}
          >
            <HugeiconsIcon icon={Flag02Icon} size={16} strokeWidth={1.8} aria-hidden />
            Reportar este comentario
          </button>
          <button
            type="button"
            role="menuitem"
            className={`${itemClass} text-red-600 dark:text-red-400`}
            onClick={() => {
              setOpen(false);
              setBlockOpen(true);
            }}
          >
            <HugeiconsIcon icon={UserBlock01Icon} size={16} strokeWidth={1.8} aria-hidden />
            <span className="min-w-0 truncate">Bloquear a {authorName}</span>
          </button>
        </div>
      ) : null}

      <ReportContentSheet
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType={entityType}
        entityId={entityId}
        title="Reportar este comentario"
      />
      <ConfirmModal
        isOpen={blockOpen}
        onClose={() => setBlockOpen(false)}
        onConfirm={() => void confirmBlock()}
        title={`¿Bloquear a ${authorName}?`}
        message="Dejarás de ver sus comentarios en Kadesh Pet. No le avisamos. Puedes desbloquearlo cuando quieras desde tu perfil."
        confirmText="Bloquear"
        cancelText="Cancelar"
        isLoading={blocking}
        confirmButtonColor="red"
      />
    </div>
  );
}
