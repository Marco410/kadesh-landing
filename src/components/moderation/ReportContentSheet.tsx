"use client";

import { useId, useState } from 'react';
import { useMutation } from '@apollo/client';
import { sileo } from 'sileo';
import { Sheet } from 'kadesh/components/shared';
import { friendlyErrorText } from 'kadesh/utils/errorText';
import { REPORT_DETAILS_MAX, REPORT_REASONS, REPORT_SENT_MESSAGE } from './constants';
import { REPORT_CONTENT_MUTATION } from './queries';
import type { ReportableKind, ReportReason } from './types';

interface ReportContentSheetProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: ReportableKind;
  entityId: string;
  title: string;
}

/** Reason (required) and optional details; one `reportContent` on send. */
export default function ReportContentSheet({ isOpen, onClose, entityType, entityId, title }: ReportContentSheetProps) {
  const ids = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reportContent, { loading }] = useMutation(REPORT_CONTENT_MUTATION);

  const close = () => {
    if (loading) return;
    setReason(null);
    setDetails('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!reason || loading) return;
    setError(null);
    try {
      await reportContent({
        variables: { entityType, entityId, reason, details: details.trim() || null },
      });
      sileo.success({ title: 'Reporte enviado', description: REPORT_SENT_MESSAGE });
      setReason(null);
      setDetails('');
      onClose();
    } catch (err) {
      setError(friendlyErrorText(err, 'No pudimos enviar el reporte. Intenta de nuevo.'));
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={close}
      busy={loading}
      size="md"
      title={title}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={close}
            disabled={loading}
            className="min-h-11 rounded-xl border border-[#d8dee8] px-5 text-sm font-semibold text-[#121212] hover:bg-[#f7f8fa] disabled:opacity-50 dark:border-white/12 dark:text-[#eef1f6] dark:hover:bg-white/5"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!reason || loading}
            className="min-h-11 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Enviando…' : 'Enviar reporte'}
          </button>
        </div>
      }
    >
      <div className="space-y-4 p-4">
        <fieldset>
          <legend className="text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">¿Qué pasa?</legend>
          <div className="mt-2 space-y-1">
            {REPORT_REASONS.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 hover:bg-[#f7f8fa] dark:hover:bg-white/5"
              >
                <input
                  type="radio"
                  name={`${ids}-reason`}
                  value={option.value}
                  checked={reason === option.value}
                  onChange={() => {
                    setReason(option.value);
                    setError(null);
                  }}
                  className="size-4 accent-red-600"
                />
                <span className="text-sm text-[#121212] dark:text-[#eef1f6]">{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={`${ids}-details`} className="text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
            Detalles (opcional)
          </label>
          <textarea
            id={`${ids}-details`}
            value={details}
            onChange={(event) => setDetails(event.target.value.slice(0, REPORT_DETAILS_MAX))}
            maxLength={REPORT_DETAILS_MAX}
            rows={3}
            className="mt-1.5 w-full resize-none rounded-xl border border-[#d8dee8] bg-[#f7f8fa] p-3 text-[#121212] focus:border-kadesh focus:outline-none focus:ring-2 focus:ring-kadesh/30 dark:border-white/12 dark:bg-night dark:text-[#eef1f6]"
          />
          <p className="mt-1 text-right text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
            {details.length}/{REPORT_DETAILS_MAX}
          </p>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}
