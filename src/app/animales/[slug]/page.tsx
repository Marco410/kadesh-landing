"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Call02Icon,
  Location01Icon,
  PencilEdit02Icon,
  PrinterIcon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { Navigation } from "kadesh/components/layout";
import {
  AdSlot,
  AD_INLINE_MEDIA,
  AD_SIDE_CLASS,
  AD_SIDE_MEDIA,
} from "kadesh/components/shared";
import { ReportAnimalLink } from "kadesh/components/moderation";
import { Routes } from "kadesh/core/routes";
import { useActiveAds } from "kadesh/components/ads/AdsProvider";
import { AD_PLACEMENT } from "kadesh/components/ads/types";
import { canEditAnimal } from "kadesh/components/animals/canEditAnimal";
import { useUser } from "kadesh/utils/UserContext";
import { motion } from "framer-motion";
import { useUiMotion } from "kadesh/components/shared/motion";
import {
  useAnimalDetail,
  useAnimalView,
  useDetailAction,
  AnimalImageGrid,
  AnimalInfoSection,
  LogTimeline,
  AnimalCommentsSection,
  AnimalClaimsPanel,
  ClaimReportButton,
  KeepAnimalButton,
  CloseCaseBanner,
  ShareAnimalButton,
  NearbyVeterinariesRow,
} from "kadesh/components/animals/detail";
import { useAnimalServerTitle } from "kadesh/components/animals/detail/ServerTitle";
import {
  PromoteReportBanner,
  isPromotableStatus,
} from "kadesh/components/animals/promotion";
import {
  ANIMAL_DETAIL_ACTION,
  OPEN_CASE_STATUSES,
  getStatusColor,
  getStatusLabel,
} from "kadesh/components/animals/constants";
import { POSTER_STATUSES } from "kadesh/components/animals/poster/folio";
import {
  AdoptionApplicationsPanel,
  AdoptionApplyBanner,
} from "kadesh/components/adoption";
import {
  animalDisplayName,
  animalNameSource,
  animalSentenceName,
} from "kadesh/components/animals/animalName";
import { SightingBanner, SightingsSection } from "kadesh/components/animals/sightings";
import RewardBanner from "kadesh/components/animals/detail/RewardBanner";
import { DonationStrip } from "kadesh/components/donations";

function directionsUrl(lat: string | number, lng: string | number) {
  const destination = `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`;
}

function DetailShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-[#f7f8fa] pt-[72px] dark:bg-night">
      <Navigation />
      {children}
    </main>
  );
}

const actionClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-colors lg:min-h-9";

export default function AnimalDetailPage() {
  const params = useParams();
  const router = useRouter();
  const motionPrefs = useUiMotion();
  const { user, loading: userLoading, sessionPending } = useUser();
  const animalKey = (params?.slug || params?.id) as string;
  const { animal, logs, loading, error, refetch } = useAnimalDetail(
    animalKey || "",
  );
  useAnimalView(animal?.id || "");
  const serverTitle = useAnimalServerTitle();
  const { action: detailAction, clear: clearDetailAction } = useDetailAction();
  const hasAds = useActiveAds().some((ad) => ad.placements.includes(AD_PLACEMENT.ANIMAL_DETAIL));

  useEffect(() => {
    // Un reporte unido a otro manda al principal (el servidor ya redirige; esto cubre la caché).
    const main = animal?.duplicateOf;
    if (main) {
      router.replace(Routes.animals.detail(main.slug || main.id));
      return;
    }
    if (!animal?.slug || animal.slug === animalKey) return;
    // Conserva `?accion=` y demás parámetros del enlace.
    router.replace(`${Routes.animals.detail(animal.slug)}${window.location.search}`);
  }, [animal?.duplicateOf, animal?.slug, animalKey, router]);

  // `?accion=registro|impulsar|cerrar` (correo de reporte publicado y recordatorios). Sin sesión no se ven esos botones:
  // se entra y se vuelve al mismo enlace. Si quien entra no puede hacerlo, la ficha se ve normal.
  // El historial y el banner abren el modal o la hoja y quitan el parámetro.
  useEffect(() => {
    if (!detailAction || !animal || animal.duplicateOf) return;
    if (userLoading || sessionPending) return;
    if (!user) {
      const here = `${window.location.pathname}${window.location.search}`;
      router.replace(`${Routes.auth.login}?redirect=${encodeURIComponent(here)}`);
      return;
    }
    const currentStatus = logs?.[0]?.status || "register";
    const allowed =
      canEditAnimal(user, animal) &&
      (detailAction !== ANIMAL_DETAIL_ACTION.promote || isPromotableStatus(currentStatus)) &&
      (detailAction !== ANIMAL_DETAIL_ACTION.close || OPEN_CASE_STATUSES.includes(currentStatus));
    if (!allowed) clearDetailAction();
  }, [detailAction, animal, logs, user, userLoading, sessionPending, router, clearDetailAction]);

  if (loading) {
    return (
      <DetailShell>
        <div className="mx-auto flex w-full max-w-[92rem] flex-col gap-3 px-3 py-3 lg:h-[calc(100dvh-72px)] lg:px-4">
          {serverTitle ? (
            <h1 className="text-2xl font-black leading-tight tracking-[-0.03em] text-[#121212] dark:text-[#eef1f6] lg:text-xl">
              {serverTitle}
            </h1>
          ) : (
            <div className="h-9 w-56 animate-pulse rounded-xl bg-[#e6e9ef] dark:bg-white/10" />
          )}
          <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2">
            <div className="min-h-52 animate-pulse rounded-2xl bg-[#e6e9ef] dark:bg-white/10 lg:min-h-0" />
            <div className="min-h-52 animate-pulse rounded-2xl bg-[#e6e9ef] dark:bg-white/10 lg:min-h-0" />
          </div>
        </div>
      </DetailShell>
    );
  }

  // Con datos en caché, un refetch fallido no esconde la ficha: solo sin datos se ve el error.
  if (!animal) {
    return (
      <DetailShell>
        <div className="mx-auto w-full max-w-[92rem] px-4 py-8">
          <Link
            href={Routes.animals.index}
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-kadesh hover:underline"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.5} />
            Animales
          </Link>
          <h1 className="text-2xl font-black tracking-tight text-[#121212] dark:text-[#eef1f6]">
            {error ? "No se pudo cargar" : "No encontramos este animal"}
          </h1>
          <p className="mt-2 text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
            {error
              ? "Revisa tu conexión. La ficha se carga sola cuando vuelva la red."
              : "Puede que el reporte se haya eliminado."}
          </p>
          {error ? (
            <button
              type="button"
              onClick={() => void refetch().catch(() => undefined)}
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-kadesh px-4 text-sm font-semibold text-white transition-colors hover:bg-kadesh-600"
            >
              Reintentar
            </button>
          ) : null}
        </div>
      </DetailShell>
    );
  }

  const isOwner = canEditAnimal(user, animal);
  // Sin nombre conocido: «Perra café» (ver `animalName.ts`).
  const displayName = animalDisplayName(animalNameSource(animal));
  const sentenceName = animalSentenceName(animalNameSource(animal));
  const lastLog = logs?.[0];
  const status = lastLog?.status || "register";
  const statusColor = getStatusColor(status);
  const statusLabel = getStatusLabel(status);
  const typeName = animal.animal_breed?.animal_type?.name || "";
  const hasCoords =
    lastLog?.lat != null &&
    lastLog?.lng != null &&
    !Number.isNaN(Number(lastLog.lat)) &&
    !Number.isNaN(Number(lastLog.lng));
  const phoneHref = animal.contactNumber
    ? `tel:${animal.contactNumber.replace(/[^\d+]/g, "")}`
    : null;
  const howToGetHref = hasCoords
    ? directionsUrl(lastLog.lat as number, lastLog.lng as number)
    : null;
  // Zone ads are measured from where the animal was last seen; its own ad never shows here.
  const adContext = {
    targetId: animal.id,
    lat: hasCoords ? Number(lastLog.lat) : null,
    lng: hasCoords ? Number(lastLog.lng) : null,
  };

  return (
    <DetailShell>
      <motion.div
        className="mx-auto flex w-full max-w-[92rem] flex-col px-3 lg:px-4"
        variants={motionPrefs.panel}
        initial={motionPrefs.panel ? "hidden" : false}
        animate="show"
      >
        {/*
          The grid (not this wrapper) gets the fixed height: header + grid fill the screen, and every
          banner above the grid pushes the page down instead of squeezing and clipping the cards.
          4.5rem = top padding + header (2.25rem) + gap + bottom padding. Below 48rem the page scrolls.
        */}
        <div className="flex flex-col gap-3 py-3">
          <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 lg:flex-nowrap">
            <Link
              href={Routes.animals.index}
              className="order-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-kadesh hover:underline lg:min-h-0"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} />
              Animales
            </Link>
            {isOwner && (
              <Link
                href={Routes.animals.edit(animal.slug || animalKey)}
                className="order-2 ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-kadesh px-3 text-sm font-semibold text-kadesh transition-colors hover:bg-kadesh hover:text-white lg:order-3 lg:ml-0 lg:min-h-9 lg:shrink-0"
              >
                <HugeiconsIcon icon={PencilEdit02Icon} size={16} strokeWidth={1.5} />
                Editar
              </Link>
            )}
            {/* Cartel con QR y folio para imprimir o subir a historias: lo usa cualquiera que ayude a buscar. */}
            {POSTER_STATUSES.includes(status) && (
              <Link
                href={Routes.animals.poster(animal.slug || animalKey)}
                className={`order-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-kadesh px-3 text-sm font-semibold text-kadesh transition-colors hover:bg-kadesh hover:text-white lg:order-3 lg:min-h-9 lg:shrink-0 ${isOwner ? "" : "ml-auto lg:ml-0"}`}
              >
                <HugeiconsIcon icon={PrinterIcon} size={16} strokeWidth={1.5} />
                Cartel
              </Link>
            )}
            <ShareAnimalButton
              animal={animal}
              statusLabel={statusLabel}
              city={lastLog?.placeLabel || lastLog?.city}
              className={`order-2 lg:order-3 lg:shrink-0 ${isOwner || POSTER_STATUSES.includes(status) ? "" : "ml-auto lg:ml-0"}`}
            />
            <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 lg:order-2 lg:w-auto lg:flex-1 lg:flex-nowrap">
              <h1 className="min-w-0 break-words text-2xl font-black leading-tight tracking-[-0.03em] text-[#121212] dark:text-[#eef1f6] lg:truncate lg:text-xl">
                {displayName}
              </h1>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: statusColor }}
              >
                {statusLabel}
              </span>
              <span
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#5a5a5a] dark:text-[#9aa3b2]"
                title="Visitas"
              >
                <HugeiconsIcon icon={ViewIcon} size={14} strokeWidth={2} />
                {animal.animal_viewsCount ?? 0}
                <span className="sr-only">visitas</span>
              </span>
            </div>
            {(howToGetHref || phoneHref) && (
              <div
                className={`order-4 grid w-full gap-2 lg:flex lg:w-auto lg:shrink-0 ${
                  howToGetHref && phoneHref ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
                {howToGetHref && (
                  <motion.a
                    href={howToGetHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileTap={motionPrefs.tap}
                    className={`${actionClass} border-2 border-kadesh text-kadesh hover:bg-kadesh hover:text-white`}
                  >
                    <HugeiconsIcon
                      icon={Location01Icon}
                      size={16}
                      strokeWidth={1.5}
                    />
                    Cómo llegar
                  </motion.a>
                )}
                {phoneHref && (
                  <motion.a
                    href={phoneHref}
                    whileTap={motionPrefs.tap}
                    className={`${actionClass} bg-kadesh text-white hover:bg-kadesh-600`}
                  >
                    <HugeiconsIcon
                      icon={Call02Icon}
                      size={16}
                      strokeWidth={1.5}
                    />
                    Llamar
                  </motion.a>
                )}
              </div>
            )}
          </header>

          <AnimalClaimsPanel
            animal={animal}
            onResolved={() => {
              void refetch();
            }}
          />
          <AdoptionApplicationsPanel
            animal={animal}
            onChanged={() => {
              void refetch();
            }}
          />
          <RewardBanner animal={animal} status={status} />
          <SightingBanner
            animal={animal}
            status={status}
            sentenceName={sentenceName}
            mapCenter={
              hasCoords
                ? { lat: Number(lastLog.lat), lng: Number(lastLog.lng) }
                : undefined
            }
            onSent={async () => {
              await refetch();
            }}
          />
          <ClaimReportButton animal={animal} status={status} />
          <CloseCaseBanner
            animal={animal}
            status={status}
            onClosed={async () => {
              await refetch();
            }}
            autoOpen={detailAction === ANIMAL_DETAIL_ACTION.close}
            onAutoOpened={clearDetailAction}
          />
          <KeepAnimalButton animal={animal} status={status} />
          <AdoptionApplyBanner animal={animal} status={status} />
          <PromoteReportBanner
            animal={animal}
            status={status}
            autoOpen={detailAction === ANIMAL_DETAIL_ACTION.promote}
            onAutoOpened={clearDetailAction}
            place={
              lastLog?.placeLabel ||
              [lastLog?.city, lastLog?.state].filter(Boolean).join(", ") ||
              null
            }
          />

          {/*
            Escritorio: foto (izq.) y ficha (der.) arriba; historial + mapa ocupan el resto de la
            columna derecha con un alto mínimo, y las veterinarias cercanas van bajo la foto.
            La ficha cede espacio (y hace scroll) antes que el historial y el mapa.
            Sin separación vertical entre filas: la ponen los márgenes, para que la tercera fila
            no deje hueco cuando no hay veterinarias.
          */}
          <div className="grid grid-cols-1 gap-3 lg:h-[max(calc(100dvh-72px-4.5rem),43.5rem)] lg:grid-cols-[minmax(17rem,1fr)_minmax(0,1.4fr)] lg:grid-rows-[auto_1fr_auto] lg:gap-y-0">
            <div className="min-h-0 overflow-hidden rounded-2xl border border-[#ececec] bg-white dark:border-white/10 dark:bg-night-raised lg:col-start-1 lg:row-span-2 lg:row-start-1">
              <AnimalImageGrid
                images={animal.multimedia}
                animalName={displayName}
                typeName={typeName}
                statusColor={statusColor}
                fill
              />
            </div>
            <div
              className={`flex min-w-0 gap-3 lg:col-start-2 lg:row-start-1 lg:mb-3 lg:min-h-0 ${
                // El anuncio lateral mide al menos 284px: la fila no puede encogerse por debajo.
                hasAds ? "xl:min-h-[284px]" : ""
              }`}
            >
              <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#ececec] bg-white dark:border-white/10 dark:bg-night-raised">
                <div className="kadesh-scroll-fade p-4 lg:h-full lg:overflow-y-auto lg:overscroll-contain">
                  <AnimalInfoSection animal={animal} />
                </div>
              </div>
              <AdSlot
                placement={AD_PLACEMENT.ANIMAL_DETAIL}
                context={adContext}
                media={AD_SIDE_MEDIA}
                className={AD_SIDE_CLASS}
              />
            </div>
            <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:min-h-[20rem]">
              <LogTimeline
                logs={logs ?? []}
                animal={animal}
                animalName={displayName}
                onLogCreated={async () => {
                  await refetch();
                }}
                autoOpenAddLog={detailAction === ANIMAL_DETAIL_ACTION.addLog}
                onAutoOpenAddLog={clearDetailAction}
              />
            </div>
            {hasCoords && (
              <NearbyVeterinariesRow
                lat={Number(lastLog.lat)}
                lng={Number(lastLog.lng)}
                className="min-w-0 lg:col-start-1 lg:row-start-3 lg:mt-3"
              />
            )}
          </div>
        </div>

        <AdSlot
          placement={AD_PLACEMENT.ANIMAL_DETAIL}
          context={adContext}
          media={AD_INLINE_MEDIA}
          className="mb-3"
        />

        <SightingsSection
          animal={animal}
          onChanged={async () => {
            await refetch();
          }}
        />

        <div className="pb-6">
          <AnimalCommentsSection animal={animal} />
          <ReportAnimalLink animalId={animal.id} ownerId={animal.user?.id} className="mt-2 flex justify-end" />
        </div>

        {/* «Dame una patita» at the very end: never above the sightings or comments. Can be closed. */}
        <DonationStrip
          source="animal"
          sourceRef={animal.slug || animalKey}
          title="Apoya a Kadesh Pet con una donación"
          text="Reportar y buscar mascotas aquí es gratis. Con una patita de $25 MXN nos ayudas a pagar servidores y difusión para que siga así."
          className="mb-8"
        />
      </motion.div>
    </DetailShell>
  );
}
