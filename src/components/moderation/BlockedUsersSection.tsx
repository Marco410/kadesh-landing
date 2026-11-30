"use client";

import { useState } from 'react';
import { sileo } from 'sileo';
import { DashButton, DashSectionCard } from 'kadesh/components/app-shell';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import { useBlockedUsers } from './hooks/useBlockedUsers';

/** «Personas bloqueadas» in the profile (Datos tab), with «Desbloquear». */
export default function BlockedUsersSection({ index = 0 }: { index?: number }) {
  const { blocks, loading, unblock } = useBlockedUsers();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleUnblock = async (userId: string, name: string) => {
    setPendingId(userId);
    try {
      await unblock(userId);
      sileo.success({ title: `Desbloqueaste a ${name}`, description: 'Vuelves a ver sus comentarios.' });
    } catch (err) {
      sileo.error({ title: friendlyErrorText(err, 'No pudimos desbloquear. Intenta de nuevo.') });
    } finally {
      setPendingId(null);
    }
  };

  return (
    <DashSectionCard
      index={index}
      title="Personas bloqueadas"
      description="No ves sus comentarios en reportes ni en el blog. No se les avisa."
    >
      {loading && blocks.length === 0 ? (
        <div className="dash-shimmer h-12 rounded-2xl" aria-busy="true" />
      ) : blocks.length === 0 ? (
        <p className="text-sm text-dash-muted">No has bloqueado a nadie.</p>
      ) : (
        <ul className="divide-y divide-dash-line">
          {blocks.map((row) => {
            if (!row.blocked) return null;
            const name = [row.blocked.name, row.blocked.lastName].filter(Boolean).join(' ').trim() || 'Usuario';
            return (
              <li key={row.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="min-w-0 truncate text-sm font-medium text-dash-ink">{name}</span>
                <DashButton
                  variant="outline"
                  size="sm"
                  onClick={() => void handleUnblock(row.blocked!.id, name)}
                  disabled={pendingId === row.blocked.id}
                >
                  {pendingId === row.blocked.id ? 'Desbloqueando…' : 'Desbloquear'}
                </DashButton>
              </li>
            );
          })}
        </ul>
      )}
    </DashSectionCard>
  );
}
