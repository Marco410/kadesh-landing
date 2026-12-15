"use client";

import { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatDate } from "kadesh/utils/format-date";
import { stripUrls } from "kadesh/utils/stripUrls";
import { getStatusLabel, getStatusColor } from "../constants";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  BinocularsIcon,
  Delete02Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import AnimalLocationMap from "./AnimalLocationMap";
import type { MapSightingPoint } from "./LogMap";
import AddLogModal from "./AddLogModal";
import ConfirmModal from "kadesh/components/shared/ConfirmModal";
import { useUser } from "kadesh/utils/UserContext";
import { canEditAnimal } from "kadesh/components/animals/canEditAnimal";
import { AnimalDetail } from "./hooks/useAnimalDetail";
import { useDeleteLog } from "./hooks/useDeleteLog";
import { useUiMotion } from "kadesh/components/shared/motion";
import { SIGHTINGS_ANCHOR } from "../sightings/constants";

interface Log {
  id: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  state?: string | null;
  createdAt: string;
  date_status?: string;
  last_seen?: string | null;
  lat?: number | null;
  lng?: number | null;
  notes?: string | null;
  status: string;
}

interface LogTimelineProps {
  logs: Log[];
  animal?: AnimalDetail;
  animalName?: string;
  onLogCreated?: (logId?: string) => void | Promise<void>;
  /** Abrir «Agregar registro» al entrar (`?accion=registro`). Solo si quien ve puede editar. */
  autoOpenAddLog?: boolean;
  /** Ya se abrió: la ficha quita el parámetro. */
  onAutoOpenAddLog?: () => void;
}

function hasCoords(log: Log) {
  return (
    log.lat != null &&
    log.lng != null &&
    !Number.isNaN(Number(log.lat)) &&
    !Number.isNaN(Number(log.lng))
  );
}

function isPlaceholderNote(notes?: string | null) {
  const text = notes?.trim() ?? "";
  if (!text) return true;
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  return (
    normalized === "sin informacion adicional" ||
    normalized === "sin notas" ||
    normalized === "sin nota"
  );
}

/** Sin el link de Google Maps que a veces pegan en la dirección: el mapa ya lleva al lugar. */
function placeLabel(log: Log) {
  return [log.address, log.city, log.state, log.country]
    .map(stripUrls)
    .filter(Boolean)
    .join(", ");
}

/** Ciudad y estado (o la dirección si no hay): lo que dice el respaldo si no se ve el mapa. */
function areaLabel(log: Log) {
  return [log.city, log.state].filter(Boolean).join(", ") || stripUrls(log.address) || null;
}

function directionsUrl(lat: string | number, lng: string | number) {
  const destination = `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`;
}

export default function LogTimeline({
  logs,
  animal,
  animalName,
  onLogCreated,
  autoOpenAddLog = false,
  onAutoOpenAddLog,
}: LogTimelineProps) {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [addLogModalOpen, setAddLogModalOpen] = useState(false);
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingLogId, setPendingLogId] = useState<string | null>(null);
  const [pendingSelectAfterDelete, setPendingSelectAfterDelete] =
    useState(false);
  const { user } = useUser();
  const motionPrefs = useUiMotion();

  const { deleteLog, isDeleting } = useDeleteLog({
    onSuccess: () => {
      const deletedLogIndex = logs.findIndex((log) => log.id === deleteLogId);
      const wasMostRecent = deletedLogIndex === 0;

      setShowDeleteModal(false);
      setDeleteLogId(null);

      if (onLogCreated) {
        onLogCreated();
      }

      if (selectedLogId === deleteLogId) {
        if (wasMostRecent && logs.length > 1) {
          setPendingSelectAfterDelete(true);
        } else {
          setSelectedLogId(null);
        }
      }
    },
  });

  useEffect(() => {
    if (logs.length > 0 && selectedLogId === null && !pendingLogId) {
      const firstWithCoords = logs.find(hasCoords) ?? logs[0];
      setSelectedLogId(firstWithCoords.id);
    }
  }, [logs, selectedLogId, pendingLogId]);

  useEffect(() => {
    if (pendingLogId && logs.length > 0) {
      const logExists = logs.find((log) => log.id === pendingLogId);
      if (logExists) {
        setSelectedLogId(pendingLogId);
        setPendingLogId(null);
      }
    }
  }, [logs, pendingLogId]);

  useEffect(() => {
    if (pendingSelectAfterDelete && logs.length > 0) {
      const firstWithCoords = logs.find(hasCoords) ?? logs[0];
      setSelectedLogId(firstWithCoords.id);
      setPendingSelectAfterDelete(false);
    }
  }, [logs, pendingSelectAfterDelete]);

  const selectedLog = logs.find((log) => log.id === selectedLogId);
  const selectedLogWithCoords =
    selectedLog && hasCoords(selectedLog) ? selectedLog : null;
  const isOwner = canEditAnimal(user, animal);
  // «Lo vi» que se dibujan en el mapa: los visibles (los ocultos solo salen en la lista, para quien
  // atiende el reporte). Ya vienen en la ficha: no es otra petición.
  const mapSightings = useMemo<MapSightingPoint[]>(
    () =>
      (animal?.sightings ?? [])
        .filter((sighting) => !sighting.hidden)
        .map((sighting) => ({
          id: sighting.id,
          latitude: Number.parseFloat(sighting.lat),
          longitude: Number.parseFloat(sighting.lng),
          seenAt: sighting.seenAt ?? null,
          place: sighting.placeLabel || sighting.city || null,
        }))
        .filter((sighting) => Number.isFinite(sighting.latitude) && Number.isFinite(sighting.longitude)),
    [animal?.sightings]
  );
  const canAddLog = Boolean(animal && animalName && onLogCreated && isOwner);

  useEffect(() => {
    if (!autoOpenAddLog || !canAddLog) return;
    setAddLogModalOpen(true);
    onAutoOpenAddLog?.();
  }, [autoOpenAddLog, canAddLog, onAutoOpenAddLog]);

  const handleDeleteClick = (logId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteLogId(logId);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = () => {
    if (!deleteLogId) return;
    deleteLog(deleteLogId);
  };

  return (
    <>
      <div className="grid h-full min-h-0 grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="flex min-h-0 flex-col rounded-2xl border border-[#ececec] bg-white p-4 dark:border-white/10 dark:bg-night-raised">
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black tracking-[-0.03em] text-[#121212] dark:text-[#eef1f6]">
              Historial
            </h2>
            {animal && onLogCreated && isOwner && (
              <motion.button
                type="button"
                onClick={() => setAddLogModalOpen(true)}
                whileTap={motionPrefs.tap}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-kadesh px-3 text-sm font-semibold text-white transition-colors hover:bg-kadesh-600 lg:min-h-9"
              >
                <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.5} />
                Agregar registro
              </motion.button>
            )}
          </div>

          {logs.length === 0 ? (
            <p className="py-6 text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
              Aún no hay actualizaciones. Quien reportó puede agregar la
              primera.
            </p>
          ) : (
            <motion.ol
              className="relative min-h-0 flex-1 overflow-y-auto ml-3 border-s border-[#ececec] dark:border-white/10"
              variants={motionPrefs.list}
              initial={motionPrefs.list ? "hidden" : false}
              animate="show"
            >
              {logs.map((log, index) => {
                const isSelected = selectedLogId === log.id;
                const isLatest = index === 0;
                const statusColor = getStatusColor(log.status);
                const statusLabel = getStatusLabel(log.status);
                const note = isPlaceholderNote(log.notes)
                  ? null
                  : log.notes?.trim();
                const place = placeLabel(log);

                return (
                  <motion.li
                    key={log.id}
                    variants={motionPrefs.item}
                    className="mb-2 ml-5 last:mb-0"
                  >
                    <span
                      className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full ring-2 ring-white dark:ring-night-raised"
                      style={{ backgroundColor: statusColor }}
                    />
                    <div
                      className={`rounded-xl p-2.5 transition-colors ${
                        isSelected
                          ? "bg-kadesh-50 dark:bg-kadesh/15"
                          : "hover:bg-[#f7f8fa] dark:hover:bg-night"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedLogId(log.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="rounded-full px-2 py-0.5 text-xs font-bold text-white"
                              style={{ backgroundColor: statusColor }}
                            >
                              {statusLabel}
                            </span>
                            {isLatest && (
                              <span className="text-xs font-semibold text-kadesh">
                                Más reciente
                              </span>
                            )}
                            <time className="text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
                              {formatDate(log.date_status || log.createdAt)}
                            </time>
                          </div>
                          {place ? (
                            <p className="mt-1.5 text-sm text-[#121212] dark:text-[#eef1f6]">
                              {place}
                            </p>
                          ) : null}
                          {note ? (
                            <p className="mt-1 text-sm leading-relaxed text-[#3a3a3a] dark:text-[#c5ccd8]">
                              {note}
                            </p>
                          ) : null}
                          {isLatest && log.last_seen ? (
                            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-kadesh">
                              <HugeiconsIcon
                                icon={Location01Icon}
                                size={14}
                                strokeWidth={1.5}
                              />
                              Última vez visto aquí
                            </p>
                          ) : null}
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteClick(log.id, e)}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5a5a5a] hover:bg-red-50 hover:text-red-600 dark:text-[#9aa3b2] dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            aria-label="Eliminar registro"
                          >
                            <HugeiconsIcon
                              icon={Delete02Icon}
                              size={16}
                              strokeWidth={1.5}
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </motion.ol>
          )}
        </section>

        <section className="flex min-h-0 flex-col rounded-2xl border border-[#ececec] bg-white p-4 dark:border-white/10 dark:bg-night-raised">
          <AnimatePresence mode="wait" initial={false}>
          {selectedLogWithCoords ? (
            <motion.div
              key="map"
              className="flex min-h-0 flex-1 flex-col"
              variants={motionPrefs.panel}
              initial={motionPrefs.panel ? "hidden" : false}
              animate="show"
              exit="exit"
            >
              <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-black tracking-[-0.03em] text-[#121212] dark:text-[#eef1f6]">
                    Ubicación
                  </h2>
                  <p className="truncate text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
                    {getStatusLabel(selectedLogWithCoords.status)} ·{" "}
                    {formatDate(
                      selectedLogWithCoords.date_status ||
                        selectedLogWithCoords.createdAt,
                    )}
                  </p>
                </div>
                <motion.a
                  href={directionsUrl(
                    selectedLogWithCoords.lat as number,
                    selectedLogWithCoords.lng as number,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileTap={motionPrefs.tap}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-kadesh px-3 text-sm font-semibold text-kadesh transition-colors hover:bg-kadesh hover:text-white lg:min-h-9"
                >
                  <HugeiconsIcon
                    icon={Location01Icon}
                    size={16}
                    strokeWidth={1.5}
                  />
                  Cómo llegar
                </motion.a>
              </div>
              <div className="min-h-[13.5rem] flex-1 overflow-hidden rounded-xl lg:min-h-0">
                <AnimalLocationMap
                  lat={Number(selectedLogWithCoords.lat)}
                  lng={Number(selectedLogWithCoords.lng)}
                  status={selectedLogWithCoords.status}
                  label={areaLabel(selectedLogWithCoords)}
                  className="min-h-0"
                  sightings={mapSightings}
                />
              </div>
              {mapSightings.length > 0 ? (
                <a
                  href={`#${SIGHTINGS_ANCHOR}`}
                  className="mt-2 inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#5a5a5a] hover:text-kadesh hover:underline dark:text-[#9aa3b2]"
                >
                  <HugeiconsIcon icon={BinocularsIcon} size={14} strokeWidth={1.8} className="text-kadesh" aria-hidden />
                  Los puntos con ojo son avistamientos («Lo vi»). Ver la lista
                </a>
              ) : null}
              {placeLabel(selectedLogWithCoords) ? (
                <p className="mt-2 shrink-0 truncate text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
                  {placeLabel(selectedLogWithCoords)}
                </p>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key="empty-map"
              className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center"
              variants={motionPrefs.panel}
              initial={motionPrefs.panel ? "hidden" : false}
              animate="show"
              exit="exit"
            >
              <HugeiconsIcon
                icon={Location01Icon}
                size={32}
                className="text-[#9aa3b2]"
                strokeWidth={1.5}
              />
              <p className="text-sm font-medium text-[#121212] dark:text-[#eef1f6]">
                Elige un registro
              </p>
              <p className="text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
                Toca uno del historial para verlo en el mapa.
              </p>
            </motion.div>
          )}
          </AnimatePresence>
        </section>
      </div>

      {animal && animalName && onLogCreated && isOwner && (
        <AddLogModal
          isOpen={addLogModalOpen}
          onClose={() => {
            setAddLogModalOpen(false);
            setPendingLogId(null);
          }}
          onSuccess={async (logId) => {
            if (logId) {
              setPendingLogId(logId);
            }
            await onLogCreated(logId);
          }}
          animalId={animal.id}
          animalName={animalName}
          previousLog={logs[0] ?? null}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteLogId(null);
        }}
        onConfirm={handleConfirmDelete}
        title="¿Eliminar registro?"
        message="Esta acción no se puede deshacer. ¿Estás seguro de que deseas eliminar este registro?"
        confirmText="Eliminar"
        cancelText="Cancelar"
        confirmButtonColor="red"
        isLoading={isDeleting}
      />
    </>
  );
}
