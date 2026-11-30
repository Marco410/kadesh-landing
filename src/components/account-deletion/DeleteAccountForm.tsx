"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client";
import { sileo } from "sileo";
import { useUser } from "kadesh/utils/UserContext";
import { useLogout } from "kadesh/components/auth/hooks";
import { Routes } from "kadesh/core/routes";
import { friendlyErrorText } from "kadesh/utils/errorText";
import { DELETE_ACCOUNT_CONFIRMATION } from "./constants";
import {
  DELETE_MY_ACCOUNT_MUTATION,
  type DeleteMyAccountResponse,
  type DeleteMyAccountVariables,
} from "./queries";

const buttonBase =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition-colors";

/**
 * Signed in: type ELIMINAR and delete the account (`deleteMyAccount`), then sign out.
 * Signed out: link to the login that comes back here, or to Contact.
 */
export default function DeleteAccountForm() {
  const { user, loading } = useUser();
  const logout = useLogout();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteMyAccount, { loading: deleting }] = useMutation<
    DeleteMyAccountResponse,
    DeleteMyAccountVariables
  >(DELETE_MY_ACCOUNT_MUTATION);

  const confirmed = confirm.trim().toUpperCase() === DELETE_ACCOUNT_CONFIRMATION;

  if (loading) {
    return <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" aria-hidden />;
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 text-center dark:border-white/10 dark:bg-white/5">
        <p className="text-base font-semibold text-gray-900 dark:text-white">
          Inicia sesión para eliminar tu cuenta
        </p>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Así confirmamos que la cuenta es tuya.
        </p>
        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={`${Routes.auth.login}?redirect=${encodeURIComponent(Routes.deleteAccount)}`}
            className={`${buttonBase} bg-orange-500 text-white hover:bg-orange-600`}
          >
            Iniciar sesión
          </Link>
          <Link
            href={Routes.contact}
            className="text-sm font-medium text-orange-600 underline-offset-2 hover:underline dark:text-orange-400"
          >
            o escríbenos desde Contacto
          </Link>
        </div>
      </div>
    );
  }

  const handleDelete = async () => {
    if (!confirmed || deleting) return;
    setError(null);
    try {
      const { data } = await deleteMyAccount({ variables: { confirm: confirm.trim() } });
      const result = data?.deleteMyAccount;
      if (!result?.success) {
        setError(result?.message || "No pudimos eliminar tu cuenta. Intenta de nuevo.");
        return;
      }
      sileo.success({ title: "Cuenta eliminada", description: result.message });
      await logout();
    } catch (err) {
      setError(friendlyErrorText(err, "No pudimos eliminar tu cuenta. Intenta de nuevo o escríbenos desde Contacto."));
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleDelete();
      }}
      className="rounded-2xl border border-red-200 bg-red-50/60 p-6 dark:border-red-500/30 dark:bg-red-500/10"
    >
      <p className="text-sm text-gray-700 dark:text-gray-300">
        Vas a eliminar la cuenta de{" "}
        <span className="font-semibold text-gray-900 dark:text-white">{user.email}</span>.
      </p>
      <label
        htmlFor="delete-account-confirm"
        className="mt-4 block text-sm font-semibold text-gray-900 dark:text-white"
      >
        Escribe {DELETE_ACCOUNT_CONFIRMATION} para confirmar
      </label>
      <input
        id="delete-account-confirm"
        value={confirm}
        onChange={(event) => {
          setConfirm(event.target.value);
          setError(null);
        }}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder={DELETE_ACCOUNT_CONFIRMATION}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "delete-account-error" : undefined}
        className="mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-base text-gray-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/30 dark:border-white/15 dark:bg-[#121212] dark:text-white"
      />
      {error ? (
        <p id="delete-account-error" role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!confirmed || deleting}
        className={`${buttonBase} mt-5 w-full bg-red-600 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto`}
      >
        {deleting ? "Eliminando…" : "Eliminar mi cuenta para siempre"}
      </button>
    </form>
  );
}
