"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { sileo } from "sileo";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { DashButton, DashSectionCard, dashInputClass, dashLabelClass } from "kadesh/components/app-shell";
import {
  CHANGE_MY_PASSWORD_MUTATION,
  MY_ACCOUNT_HAS_PASSWORD_QUERY,
  REQUEST_PASSWORD_RESET_MUTATION,
  type ChangeMyPasswordResponse,
  type ChangeMyPasswordVariables,
  type MyAccountHasPasswordResponse,
  type RequestPasswordResetResponse,
  type RequestPasswordResetVariables,
} from "kadesh/components/auth/queries";
import { friendlyErrorText } from "kadesh/utils/errorText";
import { writeSessionToken } from "kadesh/utils/sessionToken";
import { cn } from "kadesh/utils/cn";

/** Same rule as the sign-up and kadesh-back `passwordProblem`. */
const MIN_LENGTH = 8;

/**
 * Perfil → Datos → «Contraseña». With a password: current + new, and the back answers a fresh
 * session token (the change closes every other device). Without one (made by a vet or with
 * Google): an emailed link to create it, the same one as «¿Olvidaste tu contraseña?».
 */
export default function PasswordSection({ email, index = 0 }: { email: string; index?: number }) {
  const { data, loading, error, refetch } = useQuery<MyAccountHasPasswordResponse>(MY_ACCOUNT_HAS_PASSWORD_QUERY, {
    // Can change from another tab (a link used): ask once per visit, not from the cache.
    fetchPolicy: "network-only",
  });
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null);
  const [requestLink, { loading: sendingLink }] = useMutation<
    RequestPasswordResetResponse,
    RequestPasswordResetVariables
  >(REQUEST_PASSWORD_RESET_MUTATION);

  const sendLink = async () => {
    try {
      await requestLink({ variables: { email } });
      setLinkSentTo(email);
    } catch (err) {
      sileo.error({ title: friendlyErrorText(err, "No pudimos mandar el enlace. Intenta de nuevo.") });
    }
  };

  const linkNotice = linkSentTo ? (
    <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
      Te mandamos un enlace a <strong className="break-all">{linkSentTo}</strong>. Vale 1 hora; si no lo ves, busca en spam.
    </p>
  ) : null;

  const hasPassword = data?.myAccountHasPassword;

  return (
    <DashSectionCard
      index={index}
      title="Contraseña"
      description={
        hasPassword === false
          ? "Tu cuenta todavía no tiene contraseña: entras con Google o te dio de alta tu veterinaria."
          : "Para entrar con tu correo. Al cambiarla cerramos tu sesión en otros dispositivos."
      }
    >
      {loading && hasPassword === undefined ? (
        <div className="dash-shimmer h-11 rounded-2xl" aria-busy="true" />
      ) : error && hasPassword === undefined ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-dash-muted">
            {friendlyErrorText(error, "No pudimos revisar tu contraseña. Intenta de nuevo.")}
          </p>
          <DashButton variant="outline" size="sm" onClick={() => void refetch()}>
            Reintentar
          </DashButton>
        </div>
      ) : hasPassword ? (
        <ChangePasswordForm onForgot={sendLink} sendingLink={sendingLink} linkNotice={linkNotice} />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-dash-soft">
            Crea una para entrar también con tu correo. Te mandamos un enlace a <strong className="break-all">{email}</strong>.
          </p>
          {linkNotice}
          <DashButton variant="outline" onClick={() => void sendLink()} disabled={sendingLink}>
            {sendingLink ? "Mandando…" : linkSentTo ? "Mandar otro enlace" : "Mandarme el enlace"}
          </DashButton>
        </div>
      )}
    </DashSectionCard>
  );
}

function ChangePasswordForm({
  onForgot,
  sendingLink,
  linkNotice,
}: {
  onForgot: () => Promise<void>;
  sendingLink: boolean;
  linkNotice: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const [changePassword, { loading }] = useMutation<ChangeMyPasswordResponse, ChangeMyPasswordVariables>(
    CHANGE_MY_PASSWORD_MUTATION,
  );

  const reset = () => {
    setOpen(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setError("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!current) return setError("Escribe tu contraseña actual.");
    if (next.length < MIN_LENGTH) return setError(`La contraseña nueva debe tener al menos ${MIN_LENGTH} caracteres.`);
    if (next !== confirm) return setError("Las contraseñas nuevas no coinciden.");
    if (next === current) return setError("La contraseña nueva debe ser distinta de la actual.");
    try {
      const { data } = await changePassword({ variables: { currentPassword: current, newPassword: next } });
      const token = data?.changeMyPassword.sessionToken;
      if (!token) throw new Error("");
      // The old token stopped working with the change: from now on every request uses this one.
      writeSessionToken(token);
      reset();
      sileo.success({ title: "Cambiaste tu contraseña", description: "Cerramos tu sesión en otros dispositivos." });
    } catch (err) {
      setError(friendlyErrorText(err, "No pudimos cambiar tu contraseña. Intenta de nuevo."));
    }
  };

  if (!open) {
    return (
      <div className="space-y-3">
        {linkNotice}
        <DashButton variant="outline" onClick={() => setOpen(true)}>
          Cambiar contraseña
        </DashButton>
      </div>
    );
  }

  const inputType = show ? "text" : "password";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      ) : null}
      {linkNotice}

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <label htmlFor="password-current" className={dashLabelClass}>
            Contraseña actual
          </label>
          <button
            type="button"
            onClick={() => void onForgot()}
            disabled={sendingLink}
            className="mb-1.5 rounded py-1 text-[13px] font-semibold text-kadesh underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-kadesh disabled:opacity-50"
          >
            {sendingLink ? "Mandando…" : "No la recuerdo"}
          </button>
        </div>
        <div className="relative">
          <input
            id="password-current"
            type={inputType}
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            className={cn(dashInputClass, "pr-12")}
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            aria-label={show ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-dash-muted hover:bg-dash-hover hover:text-dash-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-kadesh"
          >
            <HugeiconsIcon icon={show ? ViewOffIcon : EyeIcon} size={18} aria-hidden />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password-new" className={dashLabelClass}>
            Contraseña nueva
          </label>
          <input
            id="password-new"
            type={inputType}
            autoComplete="new-password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
            className={dashInputClass}
            aria-describedby="password-new-hint"
          />
          <p id="password-new-hint" className="mt-1 text-xs text-dash-muted">
            Al menos {MIN_LENGTH} caracteres.
          </p>
        </div>
        <div>
          <label htmlFor="password-confirm" className={dashLabelClass}>
            Repite la nueva
          </label>
          <input
            id="password-confirm"
            type={inputType}
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={dashInputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <DashButton type="submit" disabled={loading}>
          {loading ? "Guardando…" : "Guardar contraseña"}
        </DashButton>
        <DashButton variant="ghost" onClick={reset} disabled={loading}>
          Cancelar
        </DashButton>
      </div>
    </form>
  );
}
