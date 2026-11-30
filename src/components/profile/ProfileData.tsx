"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Edit01Icon } from "@hugeicons/core-free-icons";
import {
  UPDATE_USER_MUTATION,
  USER_QUERY,
  type UpdateUserResponse,
  type UpdateUserVariables,
  type UserQueryResponse,
  type UserQueryVariables,
} from "kadesh/utils/queries";
import { useUser } from "kadesh/utils/UserContext";
import { toUploadableImage } from "kadesh/utils/uploadable-image";
import { Routes } from "kadesh/core/routes";
import type { AuthenticatedItem } from "kadesh/utils/types";
import { AnimatePresence, motion } from "framer-motion";
import {
  fieldErrorFromGraphQL,
  normalizePhone,
  validateProfileFields,
  type ProfileFieldErrors,
  type ProfileFieldKey,
} from "./validateProfile";
import { useProfileMotion } from "./motion";

const INPUT_CLASS =
  "w-full rounded-xl border border-dash-line-strong bg-dash-surface px-4 py-3 text-sm text-dash-ink placeholder:text-dash-muted focus:outline-none focus:ring-2 focus:ring-kadesh disabled:cursor-not-allowed disabled:opacity-60";

const INPUT_ERROR_CLASS =
  "border-red-400 focus:ring-red-400 dark:border-red-500/70";

function fieldClass(hasError: boolean) {
  return hasError ? `${INPUT_CLASS} ${INPUT_ERROR_CLASS}` : INPUT_CLASS;
}

const DISABLED_FIELD_CLASS =
  "w-full rounded-xl border border-dash-line bg-dash-surface-2 px-4 py-3 text-sm text-dash-muted";

function toDateInputValue(isoOrNull: string | null | undefined): string {
  if (!isoOrNull) return "";
  const d = new Date(isoOrNull);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

interface SaveChangesButtonProps {
  isDirty: boolean;
  saving: boolean;
  onSave: () => void;
  className?: string;
}

function SaveChangesButton({
  isDirty,
  saving,
  onSave,
  className = "hidden sm:inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto lg:min-h-9 rounded-full dash-grad-accent shadow-dash-accent transition-[transform,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.16,0.84,0.44,1)] hover:-translate-y-px hover:shadow-dash-accent-lift",
}: SaveChangesButtonProps) {
  const motionPrefs = useProfileMotion();
  return (
    <AnimatePresence>
      {isDirty ? (
        <motion.button
          type="button"
          onClick={onSave}
          disabled={saving}
          className={className}
          initial={motionPrefs.reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={motionPrefs.transition}
          whileTap={motionPrefs.tap}
        >
          {saving ? (
            <>
              <span className="animate-spin size-4 border-2 border-white border-t-transparent rounded-full" />
              Guardando...
            </>
          ) : (
            "Guardar cambios"
          )}
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

interface ProfileDataProps {
  user: AuthenticatedItem;
}

export default function ProfileData({ user: userProp }: ProfileDataProps) {
  const { refreshUser } = useUser();
  const motionPrefs = useProfileMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data,
    loading: userLoading,
    refetch: refetchUser,
  } = useQuery<UserQueryResponse, UserQueryVariables>(USER_QUERY, {
    variables: { where: { id: userProp.id } },
    skip: !userProp?.id,
  });

  const user = data?.user ?? userProp;

  const [name, setName] = useState(user.name ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [secondLastName, setSecondLastName] = useState(
    user.secondLastName ?? "",
  );
  const [phone, setPhone] = useState(user.phone ?? "");
  const [birthday, setBirthday] = useState(toDateInputValue(user.birthday));
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});

  useEffect(() => {
    setName(user.name ?? "");
    setLastName(user.lastName ?? "");
    setSecondLastName(user.secondLastName ?? "");
    setPhone(user.phone ?? "");
    setBirthday(toDateInputValue(user.birthday));
  }, [user]);

  const currentBirthdayIso = user.birthday
    ? toDateInputValue(user.birthday)
    : "";
  const isDirty =
    name !== (user.name ?? "") ||
    lastName !== (user.lastName ?? "") ||
    (secondLastName || "") !== (user.secondLastName ?? "") ||
    (phone || "") !== (user.phone ?? "") ||
    (birthday || "") !== currentBirthdayIso;

  const [saveError, setSaveError] = useState("");

  const [updateUser, { loading: saving }] = useMutation<
    UpdateUserResponse,
    UpdateUserVariables
  >(UPDATE_USER_MUTATION, {
    onCompleted: async () => {
      setSaveError("");
      setFieldErrors({});
      await Promise.all([refetchUser(), refreshUser()]);
    },
    onError: (error) => {
      const fromGraphQL = fieldErrorFromGraphQL(error.message);
      if (Object.keys(fromGraphQL).length > 0) {
        setFieldErrors(fromGraphQL);
        setSaveError("");
        return;
      }
      setSaveError("No se pudo guardar. Intenta de nuevo.");
    },
  });

  const clearFieldError = (key: ProfileFieldKey) => {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleSave = async () => {
    if (!isDirty || !user.id) return;
    const nextErrors = validateProfileFields({
      name,
      lastName,
      phone,
      birthday,
    });
    setFieldErrors(nextErrors);
    setSaveError("");
    if (Object.keys(nextErrors).length > 0) {
      const first = (Object.keys(nextErrors) as ProfileFieldKey[])[0];
      document.getElementById(`profile-${first}`)?.focus();
      return;
    }

    await updateUser({
      variables: {
        where: { id: user.id },
        data: {
          name: name.trim(),
          lastName: lastName.trim(),
          secondLastName: secondLastName.trim() || null,
          phone: normalizePhone(phone),
          birthday: birthday || null,
        },
      },
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    const isImage =
      !!picked &&
      (picked.type.startsWith("image/") || /\.(heic|heif)$/i.test(picked.name));
    if (!picked || !isImage || !user.id) {
      if (picked && !isImage) {
        setImageError("Selecciona un archivo de imagen (JPG, PNG, etc.).");
      }
      e.target.value = "";
      return;
    }
    setImageError("");
    setImageUploading(true);
    try {
      const file = await toUploadableImage(picked);
      await updateUser({
        variables: {
          where: { id: user.id },
          data: { profileImage: { upload: file } },
        },
      });
      await refreshUser();
    } catch {
      setImageError("No se pudo actualizar la imagen. Intenta de nuevo.");
    } finally {
      setImageUploading(false);
      e.target.value = "";
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "No especificado";
    return new Date(dateString).toLocaleDateString("es-MX", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (userLoading && !data?.user) {
    return (
      <div className="rounded-3xl border border-dash-line bg-dash-surface p-5 sm:p-6 shadow-dash">
        <div className="h-6 w-40 animate-pulse rounded-lg bg-dash-surface-3" />
        <div className="mt-5 flex items-center gap-4">
          <div className="h-20 w-20 animate-pulse rounded-full bg-dash-surface-3" />
          <div className="h-5 w-48 animate-pulse rounded-lg bg-dash-surface-3" />
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-xl bg-dash-surface-3"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="rounded-3xl border border-dash-line bg-dash-surface p-5 sm:p-6 shadow-dash"
      variants={motionPrefs.item}
      initial={motionPrefs.reduce ? false : "hidden"}
      animate="show"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-start gap-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Subir nueva foto de perfil"
              onChange={handleImageChange}
            />
            <motion.button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={imageUploading}
              whileTap={motionPrefs.tap}
              className="group relative flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full dash-grad-accent text-2xl font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-kadesh focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:ring-offset-dash-surface"
            >
              {user.profileImage?.url ? (
                <Image
                  src={user.profileImage.url}
                  alt={user.name || "Usuario"}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <span>{user.name?.charAt(0) || "U"}</span>
              )}
              {/* Gradient + lápiz siempre visible */}
              <span className="absolute inset-0 rounded-full bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-60 transition-opacity" />
              <span className="absolute inset-0 flex items-center justify-center opacity-100 transition-opacity">
                <span className="rounded-full bg-white/90 dark:bg-black/50 p-1.5">
                  <HugeiconsIcon
                    icon={Edit01Icon}
                    className="size-5 text-dash-ink"
                  />
                </span>
              </span>
              {imageUploading && (
                <span className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                  <span className="animate-spin size-6 border-2 border-white border-t-transparent rounded-full" />
                </span>
              )}
            </motion.button>
            {imageError && (
              <p className="text-sm text-red-600 dark:text-red-400 max-w-[24rem]">
                {imageError}
              </p>
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-[-0.03em] text-dash-ink">
              {user.name} {user.lastName} {user.secondLastName || ""}
            </h3>
            {user.verified && (
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-kadesh">
                <Image
                  src="/icons/firmar.png"
                  alt=""
                  width={14}
                  height={14}
                  className="object-contain"
                />
                Verificado
              </span>
            )}
          </div>
        </div>
        <SaveChangesButton
          isDirty={isDirty}
          saving={saving}
          onSave={handleSave}
        />
      </div>

      {saveError && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {saveError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="profile-name"
            className="mb-1.5 block text-sm font-semibold text-dash-muted"
          >
            Nombre
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
            placeholder="Tu nombre"
            autoComplete="given-name"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? "profile-name-error" : undefined
            }
            className={fieldClass(Boolean(fieldErrors.name))}
          />
          {fieldErrors.name ? (
            <p
              id="profile-name-error"
              className="mt-1.5 text-xs text-red-600 dark:text-red-400"
            >
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="profile-lastName"
            className="mb-1.5 block text-sm font-semibold text-dash-muted"
          >
            Apellido paterno
          </label>
          <input
            id="profile-lastName"
            type="text"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              clearFieldError("lastName");
            }}
            placeholder="Apellido paterno"
            autoComplete="family-name"
            aria-invalid={Boolean(fieldErrors.lastName)}
            aria-describedby={
              fieldErrors.lastName ? "profile-lastName-error" : undefined
            }
            className={fieldClass(Boolean(fieldErrors.lastName))}
          />
          {fieldErrors.lastName ? (
            <p
              id="profile-lastName-error"
              className="mt-1.5 text-xs text-red-600 dark:text-red-400"
            >
              {fieldErrors.lastName}
            </p>
          ) : null}
        </div>

        {/* Apellido Materno - editable */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-dash-muted">
            Apellido materno
          </label>
          <input
            type="text"
            value={secondLastName}
            onChange={(e) => setSecondLastName(e.target.value)}
            placeholder="Apellido materno (opcional)"
            className={INPUT_CLASS}
          />
        </div>

        {/* Username - no editable */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-dash-muted">
            Usuario
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={user.username ? `@${user.username}` : ""}
              readOnly
              disabled
              className={DISABLED_FIELD_CLASS}
            />
          </div>
          <p className="mt-1.5 text-xs text-dash-muted">
            Si necesitas actualizar este campo, envía un mensaje en{" "}
            <Link
              href={Routes.contact}
              className="font-medium text-kadesh hover:underline"
            >
              contacto
            </Link>
            .
          </p>
        </div>

        {/* Email - no editable */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-dash-muted">
            Correo
          </label>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={user.email ?? ""}
              readOnly
              disabled
              className={DISABLED_FIELD_CLASS}
            />
          </div>
          <p className="mt-1.5 text-xs text-dash-muted">
            Si necesitas actualizar este campo, envía un mensaje en{" "}
            <Link
              href={Routes.contact}
              className="font-medium text-kadesh hover:underline"
            >
              contacto
            </Link>
            .
          </p>
        </div>

        <div>
          <label
            htmlFor="profile-phone"
            className="mb-1.5 block text-sm font-semibold text-dash-muted"
          >
            Teléfono
          </label>
          <input
            id="profile-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
            placeholder="55 1234 5678"
            autoComplete="tel"
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={
              fieldErrors.phone ? "profile-phone-error" : undefined
            }
            className={fieldClass(Boolean(fieldErrors.phone))}
          />
          {fieldErrors.phone ? (
            <p
              id="profile-phone-error"
              className="mt-1.5 text-xs text-red-600 dark:text-red-400"
            >
              {fieldErrors.phone}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="profile-birthday"
            className="mb-1.5 block text-sm font-semibold text-dash-muted"
          >
            Fecha de nacimiento
          </label>
          <input
            id="profile-birthday"
            type="date"
            value={birthday}
            onChange={(e) => {
              setBirthday(e.target.value);
              clearFieldError("birthday");
            }}
            aria-invalid={Boolean(fieldErrors.birthday)}
            aria-describedby={
              fieldErrors.birthday ? "profile-birthday-error" : undefined
            }
            className={fieldClass(Boolean(fieldErrors.birthday))}
          />
          {fieldErrors.birthday ? (
            <p
              id="profile-birthday-error"
              className="mt-1.5 text-xs text-red-600 dark:text-red-400"
            >
              {fieldErrors.birthday}
            </p>
          ) : null}
        </div>

        {/* Miembro desde */}
        <div className="md:col-span-2">
          <p className="text-xs text-dash-muted">
            Miembro desde {formatDate(user.createdAt)}
          </p>
          <Link
            href={Routes.deleteAccount}
            className="mt-2 inline-block text-xs font-medium text-red-600 underline-offset-2 hover:underline dark:text-red-400"
          >
            Eliminar mi cuenta
          </Link>
        </div>
      </div>

      <div className="sticky bottom-4 mt-4 sm:hidden">
        <SaveChangesButton
          isDirty={isDirty}
          saving={saving}
          onSave={handleSave}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70 rounded-full dash-grad-accent shadow-dash-accent transition-[transform,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.16,0.84,0.44,1)] hover:-translate-y-px hover:shadow-dash-accent-lift"
        />
      </div>
    </motion.div>
  );
}
