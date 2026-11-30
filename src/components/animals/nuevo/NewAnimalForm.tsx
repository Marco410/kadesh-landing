"use client";

import { useMemo, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@apollo/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon, Loading03Icon } from '@hugeicons/core-free-icons';
import { LoadingBar } from 'kadesh/components/ui/skeleton';
import {
  CREATE_ANIMAL_MUTATION,
  CREATE_ANIMAL_LOG_MUTATION,
  CREATE_ANIMAL_MULTIMEDIA_MUTATION,
  type FindSimilarReportsVariables,
  type SimilarReport,
} from 'kadesh/components/animals/queries';
import { useSimilarReports } from 'kadesh/components/animals/nuevo/hooks/useSimilarReports';
import SimilarReportsNotice from 'kadesh/components/animals/nuevo/SimilarReportsNotice';
import SimilarReportsSheet from 'kadesh/components/animals/nuevo/SimilarReportsSheet';
import { useUser } from 'kadesh/utils/UserContext';
import { isUnknownAnimalName } from 'kadesh/components/animals/animalName';
import { useWhatsappNotifications, whatsappPhoneLabel } from 'kadesh/components/notifications/hooks';
import LocationPicker from 'kadesh/components/animals/nuevo/LocationPicker';
import AnimalNameInput from 'kadesh/components/animals/nuevo/AnimalNameInput';
import AnimalTypeSelector from 'kadesh/components/animals/nuevo/AnimalTypeSelector';
import AnimalBreedPicker from 'kadesh/components/animals/nuevo/AnimalBreedPicker';
import PhotoPicker from 'kadesh/components/animals/nuevo/PhotoPicker';
import ReportStepper from 'kadesh/components/animals/nuevo/ReportStepper';
import NewAnimalFormSkeleton from 'kadesh/components/animals/nuevo/NewAnimalFormSkeleton';
import StatusChips from 'kadesh/components/animals/StatusChips';
import { sileo } from 'sileo';
import { Routes } from 'kadesh/core/routes';
import { gsap, useGSAP, HOME_EASE } from 'kadesh/components/home/gsap-register';
import ChoiceChip from 'kadesh/components/animals/nuevo/ChoiceChip';
import RewardField, { parseRewardAmount, rewardAmountError } from 'kadesh/components/animals/nuevo/RewardField';
import { AnimatePresence, motion } from 'framer-motion';
import { useUiMotion } from 'kadesh/components/shared/motion';
import {
  ANIMAL_AGE_OPTIONS,
  ANIMAL_SEX_OPTIONS,
  ANIMAL_SIZE_OPTIONS,
  REPORT_COPY,
  UNNAMED_BY_DEFAULT_STATUSES,
  getStatusLabel,
  isAnimalReportStatus,
  type AnimalReportStatus,
} from 'kadesh/components/animals/constants';
import {
  clearAnimalReportDraft,
  dataUrlToFile,
  fileToDataUrl,
  loadAnimalReportDraft,
  saveAnimalReportDraft,
} from 'kadesh/components/animals/nuevo/reportDraft';
import { MORELIA_CENTER, placeLabelFromAddress } from 'kadesh/components/animals/nuevo/nominatimPlace';
import { useRememberedLocation } from 'kadesh/utils/useRememberedLocation';
import { normalizeMxPhone } from 'kadesh/utils/phone';
import { toUploadableImage } from 'kadesh/utils/uploadable-image';
import { usePublishableRescueOrgs } from 'kadesh/components/rescue/hooks/usePublishableRescueOrgs';
import { RESCUE_ORG_STATUS } from 'kadesh/components/rescue/constants';
import { friendlyErrorText } from 'kadesh/utils/errorText';

const STEPS = ['Foto y tipo', 'Cómo reconocerlo', 'Dónde'] as const;
const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const fieldClass =
  'w-full rounded-xl border border-[#d8dee8] bg-white px-4 py-3 text-sm text-[#121212] placeholder:text-[#5a5a5a] focus:outline-none focus:ring-2 focus:ring-kadesh dark:border-white/18 dark:bg-night dark:text-[#eef1f6] dark:placeholder:text-[#9aa3b2]';

interface ImagePreview {
  file: File;
  preview: string;
}

interface FieldErrors {
  name?: string;
  animalTypeId?: string;
  animalBreedId?: string;
  status?: string;
  location?: string;
  contactNumber?: string;
  contactNumber2?: string;
  rewardAmount?: string;
  date?: string;
  age?: string;
  color?: string;
  size?: string;
  physicalDescription?: string;
}

function isValidName(name: string, unknown: boolean) {
  return unknown || name.trim() !== '';
}

function todayKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

type DateMode = 'today' | 'yesterday' | 'other';

/** Día (sin hora) de la fecha elegida, para comparar con otros reportes sin que cambie cada segundo. */
function lostDayIso(mode: DateMode, otherDate: string) {
  const day =
    mode === 'today'
      ? todayKey()
      : mode === 'yesterday'
        ? todayKey(new Date(Date.now() - 24 * 60 * 60 * 1000))
        : otherDate;
  if (!day) return null;
  const date = new Date(`${day}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Abre la revisión al publicar: parecido «muy probable», misma publicación o mismo teléfono. */
function mustReviewBeforePublish(reports: SimilarReport[]) {
  return reports.some(
    (report) =>
      report.level === 'likely' ||
      report.reasons.includes('same_source') ||
      report.reasons.includes('same_phone')
  );
}

function buildLostDate(mode: DateMode, otherDate: string, otherTime: string) {
  const now = new Date();
  if (mode === 'today') return { ok: true as const, iso: now.toISOString() };
  if (mode === 'yesterday') {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(12, 0, 0, 0);
    return { ok: true as const, iso: yesterday.toISOString() };
  }
  if (!otherDate) return { ok: false as const, reason: 'Elige el día.' };
  const [year, month, day] = otherDate.split('-').map(Number);
  let hours = 12;
  let minutes = 0;
  if (otherTime) {
    const [hh, mm] = otherTime.split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) {
      return { ok: false as const, reason: 'La hora no es válida.' };
    }
    hours = hh;
    minutes = mm;
  } else if (otherDate === todayKey(now)) {
    hours = now.getHours();
    minutes = now.getMinutes();
  }
  const chosen = new Date(year, (month || 1) - 1, day || 1, hours, minutes, 0, 0);
  if (Number.isNaN(chosen.getTime())) {
    return { ok: false as const, reason: 'La fecha no es válida.' };
  }
  if (chosen.getTime() > Date.now()) {
    return { ok: false as const, reason: 'La fecha no puede ser posterior a hoy.' };
  }
  return { ok: true as const, iso: chosen.toISOString() };
}

function publishErrorMessage(error: unknown): { text: string; step: number; field?: keyof FieldErrors } {
  let raw = '';
  if (error && typeof error === 'object' && 'graphQLErrors' in error) {
    raw =
      (error as { graphQLErrors?: { message?: string }[] }).graphQLErrors?.[0]?.message ||
      '';
  } else if (error instanceof Error) {
    raw = error.message;
  }
  // El motivo en español (también el de una viñeta de Keystone); vacío si solo hay texto técnico.
  const text = friendlyErrorText(error, '');
  if (/10 dígitos|teléfono/i.test(text)) {
    return { text: 'El teléfono debe tener 10 dígitos.', step: 2, field: 'contactNumber' };
  }
  // Un «invalid data» sin motivo en español solo es de la ubicación si viene de la bitácora o de las
  // coordenadas. Antes cualquier fallo del servidor (p. ej. `Animal.folio: missing value`) mandaba a
  // la persona a corregir un mapa que estaba bien.
  const locationFailure = /invalid data/i.test(raw) && /AnimalLog\.|\b(lat|lng|city)\b/i.test(raw);
  if (/ciudad|ubicación|mapa/i.test(text) || (!text && locationFailure)) {
    return {
      text: 'Elige una ubicación de la lista o toca el mapa.',
      step: 2,
      field: 'location',
    };
  }
  if (/fecha/i.test(text)) {
    return { text: 'La fecha no puede ser posterior a hoy.', step: 2, field: 'date' };
  }
  if (/raza/i.test(text)) {
    return { text: 'Elige una raza o pulsa No sé.', step: 1, field: 'animalBreedId' };
  }
  if (text) {
    return { text, step: 2 };
  }
  // Error del servidor sin campo identificable: no se marca ningún campo como malo.
  return { text: 'No se pudo publicar el reporte. Intenta de nuevo en un momento.', step: 2 };
}

/** En qué va la publicación. El botón lo dice para que se note que algo está pasando. */
type PublishStage = 'checking' | 'creating' | 'photos' | 'opening';

function publishStageLabel(stage: PublishStage, photos: number): string {
  switch (stage) {
    case 'checking':
      return 'Revisando…';
    case 'creating':
      return 'Publicando…';
    case 'photos':
      return photos > 1 ? `Subiendo ${photos} fotos…` : 'Subiendo la foto…';
    case 'opening':
      return 'Abriendo tu reporte…';
  }
}

export default function NewAnimalForm({
  initialStatus,
  initialOrganizationId,
}: {
  initialStatus?: string | null;
  /** `?org=<id>`: preselecciona «Publicar como» ese espacio de rescate (si la persona puede). */
  initialOrganizationId?: string | null;
}) {
  const router = useRouter();
  const { user } = useUser();
  // «Avísame por WhatsApp sobre este reporte»: sin esto, los recordatorios de seguimiento solo llegan
  // a la campana y al correo. Meta exige que cada quien lo acepte: la casilla empieza desmarcada.
  const whatsapp = useWhatsappNotifications(user?.id);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  // Espacios de rescate a cuyo nombre puede publicar (admin, coordinador o voluntario).
  const { orgs: rescueOrgs } = usePublishableRescueOrgs(user?.id);
  const [organizationId, setOrganizationId] = useState('');
  const organizationPicked = useRef(false);
  const selectedOrg = rescueOrgs.find((org) => org.id === organizationId) ?? null;
  const [step, setStep] = useState(0);
  // `null` = no se está publicando. Mientras dure, el formulario queda inerte y el botón dice en
  // qué va. Al terminar bien se queda en "Abriendo tu reporte…" hasta que cambia la página.
  const [publishStage, setPublishStage] = useState<PublishStage | null>(null);
  const loading = publishStage !== null;
  // Candado contra el doble clic: el estado tarda un render en llegar; la ref, no.
  const submittingRef = useRef(false);
  // Once `createAnimal` answers, a retry (e.g. after the first log failed) reuses this report
  // instead of creating a second one.
  const createdAnimalRef = useRef<{ id: string; slug: string | null } | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const prevStepRef = useRef(0);
  const skipStepMotion = useRef(true);
  const skipDraftSave = useRef(true);

  const resolvedStatus: AnimalReportStatus = isAnimalReportStatus(initialStatus)
    ? initialStatus
    : 'lost';

  const [name, setName] = useState('');
  // Encontrado, abandonado o rescatado: casi nunca se sabe el nombre. Se guarda vacío (no «Sin nombre»).
  const [nameUnknown, setNameUnknown] = useState(UNNAMED_BY_DEFAULT_STATUSES.includes(resolvedStatus));
  const [animalTypeId, setAnimalTypeId] = useState('');
  const [animalBreedId, setAnimalBreedId] = useState('');
  const [sex, setSex] = useState('unknown');
  const [status, setStatus] = useState<AnimalReportStatus>(resolvedStatus);
  const [physicalDescription, setPhysicalDescription] = useState('');
  const [age, setAge] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [address, setAddress] = useState('');
  const { coords: rememberedLocation } = useRememberedLocation();
  const mapCenter = rememberedLocation ?? MORELIA_CENTER;
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [addressEdited, setAddressEdited] = useState(false);
  const [isResolvingPlace, setIsResolvingPlace] = useState(false);
  const [isOwnPet, setIsOwnPet] = useState(true);
  const [contactNumber, setContactNumber] = useState(user?.phone ?? '');

  // `?org=<id>` llega antes que la lista de espacios: se aplica una sola vez, cuando ya cargó.
  useEffect(() => {
    if (organizationPicked.current || !initialOrganizationId || rescueOrgs.length === 0) return;
    const org = rescueOrgs.find((item) => item.id === initialOrganizationId);
    organizationPicked.current = true;
    if (!org) return;
    setOrganizationId(org.id);
    setIsOwnPet(false);
    if (org.whatsapp) setContactNumber(org.whatsapp);
  }, [initialOrganizationId, rescueOrgs]);
  const [contactNumber2, setContactNumber2] = useState('');
  const [rewardOffered, setRewardOffered] = useState(false);
  const [rewardAmount, setRewardAmount] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [fromSocial, setFromSocial] = useState(false);
  const [notes, setNotes] = useState('');
  const [dateMode, setDateMode] = useState<DateMode>('today');
  const [otherDate, setOtherDate] = useState('');
  const [otherTime, setOtherTime] = useState('');
  const [similarOpen, setSimilarOpen] = useState(false);
  const skipSimilarCheck = useRef(false);
  const [images, setImages] = useState<ImagePreview[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});

  const copy = REPORT_COPY[status];
  const lastSeen = status !== 'in_adoption';
  const motionPrefs = useUiMotion();

  useGSAP(
    () => {
      const el = panelRef.current;
      if (!el || !hydrated) return;

      if (skipStepMotion.current) {
        skipStepMotion.current = false;
        prevStepRef.current = step;
        gsap.set(el, { autoAlpha: 1, x: 0 });
        return;
      }

      const goingForward = step >= prevStepRef.current;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(el, { autoAlpha: 1, x: 0 });
      } else {
        gsap.fromTo(
          el,
          { autoAlpha: 0, x: goingForward ? 22 : -22 },
          { autoAlpha: 1, x: 0, duration: 0.28, ease: HOME_EASE, overwrite: 'auto' }
        );
        // Los bloques del paso nuevo entran en cascada detrás del panel.
        const fields = el.firstElementChild ? Array.from(el.firstElementChild.children) : [];
        gsap.from(fields, {
          autoAlpha: 0,
          y: 10,
          duration: 0.32,
          stagger: 0.05,
          delay: 0.06,
          ease: HOME_EASE,
          clearProps: 'transform,opacity,visibility',
        });
      }

      prevStepRef.current = step;
    },
    { dependencies: [step, hydrated], scope: panelRef, revertOnUpdate: false }
  );

  // Entrada: al cambiar el esqueleto por el formulario, todo aparece en cascada (título, pasos,
  // campos, chips y botones) en vez de golpe. Corre una vez; los cambios de paso usan la de arriba.
  useGSAP(
    () => {
      const root = formRef.current;
      const panel = panelRef.current;
      if (!root || !panel || !hydrated) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const done = 'transform,opacity,visibility';
      const fields = panel.firstElementChild ? Array.from(panel.firstElementChild.children) : [];
      const chips = gsap.utils.toArray<HTMLElement>('button[aria-pressed]', panel);

      gsap
        .timeline({ defaults: { ease: HOME_EASE } })
        .from('[data-enter="title"]', { autoAlpha: 0, y: -8, duration: 0.35, clearProps: done })
        .from(
          '[data-circle]',
          { autoAlpha: 0, scale: 0.6, duration: 0.4, stagger: 0.08, clearProps: done },
          0.05
        )
        .from(fields, { autoAlpha: 0, y: 16, duration: 0.45, stagger: 0.08, clearProps: done }, 0.15)
        .from(
          chips,
          { autoAlpha: 0, scale: 0.9, duration: 0.3, stagger: 0.025, clearProps: done },
          0.3
        )
        .from('[data-enter="actions"]', { autoAlpha: 0, y: 12, duration: 0.35, clearProps: done }, 0.25);
    },
    { dependencies: [hydrated], scope: formRef }
  );

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    void loadAnimalReportDraft(user.id).then((draft) => {
      if (cancelled) return;
      if (draft) {
        setStep(Math.min(Math.max(draft.step, 0), STEPS.length - 1));
        setShowNotes(draft.showNotes || Boolean(draft.notes));
        const draftUnknown =
          draft.nameUnknown ?? (Boolean(draft.name?.trim()) && isUnknownAnimalName(draft.name));
        setNameUnknown(draftUnknown);
        setName(draftUnknown ? '' : draft.name);
        setAnimalTypeId(draft.animalTypeId);
        setAnimalBreedId(draft.animalBreedId);
        setSex(draft.sex || 'unknown');
        if (isAnimalReportStatus(draft.status)) setStatus(draft.status);
        setPhysicalDescription(draft.physicalDescription);
        setAge(draft.age);
        setColor(draft.color);
        setSize(draft.size);
        setLat(draft.lat);
        setLng(draft.lng);
        setAddress(draft.address);
        setCity(draft.city);
        setState(draft.state);
        setCountry(draft.country);
        setNeighborhood(draft.neighborhood || '');
        setPostalCode(draft.postalCode || '');
        setAddressEdited(Boolean(draft.addressEdited));
        setNotes(draft.notes);
        setIsOwnPet(draft.isOwnPet !== false);
        if (draft.contactNumber) setContactNumber(draft.contactNumber);
        setContactNumber2(draft.contactNumber2 || '');
        setRewardOffered(Boolean(draft.rewardOffered));
        setRewardAmount(draft.rewardAmount || '');
        setSourceUrl(draft.sourceUrl || '');
        setFromSocial(Boolean(draft.fromSocial || draft.sourceUrl));
        if (draft.dateMode) {
          setDateMode(draft.dateMode);
          setOtherDate(draft.otherDate || '');
          setOtherTime(draft.otherTime || '');
        } else if (draft.isToday) {
          setDateMode('today');
        } else {
          setDateMode('other');
          const [datePart, timePart] = (draft.dateStatus || '').split('T');
          setOtherDate(datePart || '');
          setOtherTime(timePart?.slice(0, 5) || '');
        }
        const restored = draft.images
          .slice(0, MAX_IMAGES)
          .map((image) => {
            const file = dataUrlToFile(image.dataUrl, image.name, image.type);
            return { file, preview: URL.createObjectURL(file) };
          });
        setImages(restored);
        prevStepRef.current = Math.min(Math.max(draft.step, 0), STEPS.length - 1);
      } else if (user.phone && !contactNumber) {
        setContactNumber(user.phone);
      }
      setHydrated(true);
      skipDraftSave.current = false;
    });

    return () => {
      cancelled = true;
    };
    // Restore once per user session on this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!hydrated || skipDraftSave.current || !user?.id) return;

    const handle = window.setTimeout(() => {
      void (async () => {
        const storedImages = await Promise.all(
          images.map(async (image) => ({
            name: image.file.name,
            type: image.file.type,
            dataUrl: await fileToDataUrl(image.file),
          }))
        );
        await saveAnimalReportDraft(user.id, {
          v: 1,
          step,
          showNotes,
          name,
          nameUnknown,
          animalTypeId,
          animalBreedId,
          sex,
          status,
          physicalDescription,
          age,
          color,
          size,
          lat,
          lng,
          address,
          city,
          state,
          country,
          neighborhood,
          postalCode,
          addressEdited,
          notes,
          isOwnPet,
          contactNumber,
          contactNumber2,
          rewardOffered,
          rewardAmount,
          sourceUrl,
          fromSocial,
          dateStatus: '',
          isToday: dateMode === 'today',
          dateMode,
          otherDate,
          otherTime,
          images: storedImages,
        });
      })();
    }, 400);

    return () => window.clearTimeout(handle);
  }, [
    hydrated,
    user?.id,
    step,
    showNotes,
    name,
    nameUnknown,
    animalTypeId,
    animalBreedId,
    sex,
    status,
    physicalDescription,
    age,
    color,
    size,
    lat,
    lng,
    address,
    city,
    state,
    country,
    neighborhood,
    postalCode,
    addressEdited,
    notes,
    isOwnPet,
    contactNumber,
    contactNumber2,
    rewardOffered,
    rewardAmount,
    sourceUrl,
    fromSocial,
    dateMode,
    otherDate,
    otherTime,
    images,
  ]);

  const [createAnimal] = useMutation(CREATE_ANIMAL_MUTATION);
  const [createAnimalLog] = useMutation(CREATE_ANIMAL_LOG_MUTATION);
  const [createAnimalMultimedias] = useMutation(CREATE_ANIMAL_MULTIMEDIA_MUTATION);

  // Revisión de reportes parecidos: en el paso «Dónde», en cuanto hay ubicación.
  const contactDigits = useMemo(() => {
    const phone = normalizeMxPhone(contactNumber);
    return phone.ok ? phone.digits : null;
  }, [contactNumber]);
  const similarInput = useMemo<FindSimilarReportsVariables | null>(() => {
    if (step !== STEPS.length - 1 || !animalTypeId || isResolvingPlace) return null;
    const latNum = Number.parseFloat(lat);
    const lngNum = Number.parseFloat(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return null;
    return {
      animalTypeId,
      name: nameUnknown ? '' : name.trim(),
      status,
      sex,
      color: color.trim() || null,
      breedId: animalBreedId || null,
      description: physicalDescription.trim() || null,
      lat: latNum,
      lng: lngNum,
      phone: contactDigits,
      sourceUrl: fromSocial ? sourceUrl.trim() || null : null,
      lostDate: lostDayIso(dateMode, otherDate),
    };
  }, [
    step,
    animalTypeId,
    isResolvingPlace,
    lat,
    lng,
    name,
    status,
    sex,
    color,
    animalBreedId,
    physicalDescription,
    contactDigits,
    fromSocial,
    sourceUrl,
    dateMode,
    otherDate,
  ]);
  const similar = useSimilarReports(similarInput);

  const openSimilarReview = () => {
    similar.markReviewed();
    setSimilarOpen(true);
  };

  const leaveForReport = async (report: SimilarReport, anchor?: string) => {
    setSimilarOpen(false);
    if (user?.id) await clearAnimalReportDraft(user.id);
    const path = Routes.animals.detail(report.slug || report.id);
    router.push(anchor ? `${path}#${anchor}` : path);
  };

  const addImages = async (files: File[]) => {
    const incoming = Array.from(files);
    if (!incoming.length) return;

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      sileo.error({
        title: 'Ya hay 3 fotos',
        description: 'Quita una para agregar otra.',
      });
      return;
    }

    const accepted: File[] = [];
    let skippedType = 0;
    let skippedSize = 0;
    let skippedCap = 0;
    let skippedConvert = 0;

    for (const raw of incoming) {
      const isImage =
        raw.type.startsWith('image/') ||
        /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(raw.name);
      if (!isImage) {
        skippedType += 1;
        continue;
      }
      if (accepted.length >= remaining) {
        skippedCap += 1;
        continue;
      }
      let file: File;
      try {
        file = await toUploadableImage(raw);
      } catch (error) {
        console.error('[animal] no se pudo convertir la foto', raw.name, error);
        skippedConvert += 1;
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        skippedSize += 1;
        continue;
      }
      accepted.push(file);
    }

    if (skippedConvert) {
      sileo.error({
        title: 'No pudimos leer una foto',
        description: 'Intenta con otra o guárdala como JPG.',
      });
    } else if (skippedSize) {
      sileo.error({
        title: 'Foto demasiado pesada',
        description: 'Cada imagen debe pesar 5 MB o menos.',
      });
    } else if (skippedType && accepted.length === 0) {
      sileo.error({
        title: 'Solo imágenes',
        description: 'Usa PNG o JPG.',
      });
    } else if (skippedCap) {
      sileo.error({
        title: `Solo caben ${remaining}`,
        description: `Se agregaron las primeras ${accepted.length}.`,
      });
    }

    if (!accepted.length) return;

    const previews = accepted.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((current) => {
      const room = MAX_IMAGES - current.length;
      const take = previews.slice(0, room);
      previews.slice(room).forEach((item) => URL.revokeObjectURL(item.preview));
      return take.length ? [...current, ...take] : current;
    });
  };

  const removeImage = (index: number) => {
    setImages((current) => {
      const victim = current[index];
      if (victim) URL.revokeObjectURL(victim.preview);
      return current.filter((_, i) => i !== index);
    });
  };

  const reorderImages = (from: number, to: number) => {
    if (from === to) return;
    setImages((current) => {
      if (from < 0 || to < 0 || from >= current.length || to >= current.length) {
        return current;
      }
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const validateStep = (target: number): boolean => {
    const nextErrors: FieldErrors = {};

    if (target >= 0) {
      if (!isValidName(name, nameUnknown)) {
        nextErrors.name = 'Escribe su nombre o marca «No sé su nombre».';
      }
      if (!animalTypeId) {
        nextErrors.animalTypeId = 'Elige perro, gato u otro tipo.';
      }
    }

    if (target >= 1) {
      if (!animalBreedId) nextErrors.animalBreedId = 'Elige una raza o pulsa No sé.';
      if (!age.trim()) nextErrors.age = 'Elige una edad aproximada.';
      if (!color.trim()) nextErrors.color = 'El color ayuda a reconocerlo.';
      if (!size.trim()) nextErrors.size = 'Elige un tamaño.';
      if (!physicalDescription.trim()) {
        nextErrors.physicalDescription = 'Describe algo que lo distinga.';
      }
    }

    if (target >= 2) {
      if (!status) nextErrors.status = 'Elige qué estás reportando.';
      if (!lat.trim() || !lng.trim()) {
        nextErrors.location = 'Elige una ubicación de la lista o toca el mapa.';
      } else if (isResolvingPlace) {
        nextErrors.location = 'Estamos ubicando la ciudad. Espera un momento.';
      }
      const lostDate = buildLostDate(dateMode, otherDate, otherTime);
      if (!lostDate.ok) nextErrors.date = lostDate.reason;
      const phone = normalizeMxPhone(contactNumber);
      if (!contactNumber.trim()) {
        nextErrors.contactNumber = isOwnPet
          ? 'Un teléfono para que te contacten.'
          : 'Escribe el teléfono del dueño.';
      } else if (!phone.ok) {
        nextErrors.contactNumber = phone.reason;
      }
      if (contactNumber2.trim()) {
        const second = normalizeMxPhone(contactNumber2);
        if (!second.ok) nextErrors.contactNumber2 = second.reason;
      }
      if (status === 'lost' && rewardOffered) {
        const rewardError = rewardAmountError(rewardAmount);
        if (rewardError) nextErrors.rewardAmount = rewardError;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const goBack = () => {
    if (step === 0) {
      router.push(Routes.animals.index);
      return;
    }
    setErrors({});
    setStep((current) => current - 1);
  };

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    if (!validateStep(2) || !user?.id) {
      if (!user?.id) {
        sileo.error({ title: 'Inicia sesión para publicar' });
      } else if (!isValidName(name, nameUnknown) || !animalTypeId) {
        setStep(0);
      } else if (!animalBreedId || !age.trim() || !color.trim() || !size.trim() || !physicalDescription.trim()) {
        setStep(1);
      } else {
        setStep(2);
      }
      return;
    }

    submittingRef.current = true;
    setPublishStage('checking');
    let published = false;

    try {
      const lostDate = buildLostDate(dateMode, otherDate, otherTime);
      if (!lostDate.ok) {
        setErrors({ date: lostDate.reason });
        setStep(2);
        return;
      }
      const phone = normalizeMxPhone(contactNumber);
      if (!phone.ok) {
        setErrors({ contactNumber: phone.reason });
        setStep(2);
        return;
      }
      const second = contactNumber2.trim() ? normalizeMxPhone(contactNumber2) : { ok: true as const, digits: '' };
      if (!second.ok) {
        setErrors({ contactNumber2: second.reason });
        setStep(2);
        return;
      }

      let similarReports: SimilarReport[] = similar.reports;
      if (!skipSimilarCheck.current && !createdAnimalRef.current) {
        try {
          similarReports = await similar.ensure();
        } catch (error) {
          // Si la revisión falla no se frena la publicación.
          console.error('[animal] no se pudieron revisar reportes parecidos', error);
        }
        if (!similar.reviewed && mustReviewBeforePublish(similarReports)) {
          openSimilarReview();
          return;
        }
      }
      skipSimilarCheck.current = false;
      const dismissed = similarReports.filter((report) => report.kind === 'duplicate' && !report.isMine);

      setPublishStage('creating');
      if (!createdAnimalRef.current) {
        const { data: animalData } = await createAnimal({
          variables: {
            data: {
              name: nameUnknown ? '' : name.trim(),
              contactNumber: phone.digits,
              contactNumber2: second.digits,
              // Recompensa: solo perdidos. El monto es opcional.
              rewardOffered: status === 'lost' && rewardOffered,
              rewardAmount: status === 'lost' && rewardOffered ? parseRewardAmount(rewardAmount) : null,
              sex,
              physical_description: physicalDescription.trim(),
              age: age.trim() || null,
              color: color.trim() || null,
              size: size.trim() || null,
              sourceUrl: fromSocial ? sourceUrl.trim() : '',
              reportedBy: isOwnPet && !selectedOrg ? 'owner' : 'volunteer',
              animal_type: { connect: { id: animalTypeId } },
              animal_breed: { connect: { id: animalBreedId } },
              user: { connect: { id: user.id } },
              // A nombre de un espacio de rescate: su equipo lo podrá actualizar.
              ...(selectedOrg ? { organization: { connect: { id: selectedOrg.id } } } : {}),
              // Pista para que un admin decida si unirlo: los parecidos que vio y descartó.
              ...(dismissed.length
                ? {
                    duplicateCheck: {
                      candidates: dismissed.map((report) => ({ id: report.id, score: report.score })),
                    },
                  }
                : {}),
            },
          },
        });
        const createdId = animalData?.createAnimal?.id;
        if (!createdId) {
          throw new Error('Error al crear el animal');
        }
        createdAnimalRef.current = { id: createdId, slug: animalData?.createAnimal?.slug ?? null };
      }
      const animalId = createdAnimalRef.current.id;

      const logResult = await createAnimalLog({
        variables: {
          data: {
            animal: { connect: { id: animalId } },
            status,
            notes: notes.trim() || 'Sin información adicional',
            lat,
            lng,
            address: address.trim() || null,
            city: city.trim(),
            state: state.trim() || null,
            country: country.trim() || null,
            neighborhood: neighborhood.trim(),
            postalCode: postalCode.trim(),
            placeLabel: addressEdited ? placeLabelFromAddress(address) : '',
            last_seen: lastSeen,
            date_status: lostDate.iso,
          },
        },
      });

      // From here on the report exists: nothing below may send it back to "Publicar reporte".
      published = true;
      let photosSaved = true;
      if (images.length > 0) {
        setPublishStage('photos');
        try {
          await createAnimalMultimedias({
            variables: {
              data: images.map((img, index) => ({
                animal: { connect: { id: animalId } },
                image: { upload: img.file },
                order: index + 1,
              })),
            },
          });
        } catch (error) {
          photosSaved = false;
          console.error('[animal] el reporte se publicó pero las fotos no se subieron', error);
        }
      }

      try {
        await clearAnimalReportDraft(user.id);
      } catch (error) {
        console.error('[animal] no se pudo borrar el borrador', error);
      }
      if (!photosSaved) {
        sileo.warning({
          title: 'Reporte publicado sin fotos',
          description: 'No pudimos subir las fotos. Agrégalas desde «Editar» en tu reporte.',
        });
      }
      if (whatsappOptIn && whatsapp.loaded && !whatsapp.ownReportsOn) {
        // El reporte ya salió: si esto falla, solo se avisa (se puede activar en Notificaciones).
        try {
          const target = normalizeMxPhone(contactNumber);
          await whatsapp.enableForReports(target.ok ? target.digits : null);
        } catch {
          sileo.error({
            title: 'No pudimos activar los avisos por WhatsApp',
            description: 'Tu reporte sí se publicó. Actívalos desde Notificaciones.',
          });
        }
      }
      setPublishStage('opening');
      const slug =
        logResult.data?.createAnimalLog?.animal?.slug ||
        createdAnimalRef.current.slug ||
        animalId;
      router.push(Routes.animals.detail(slug));
    } catch (error: unknown) {
      const parsed = publishErrorMessage(error);
      if (parsed.field) setErrors({ [parsed.field]: parsed.text });
      setStep(parsed.step);
      sileo.error({
        title: 'No se pudo publicar',
        description: parsed.text,
      });
    } finally {
      // Si se publicó, el botón sigue ocupado hasta que la ficha abre (`router.push` no espera la
      // navegación): si volviera a "Publicar reporte", se podría publicar dos veces.
      if (!published) {
        submittingRef.current = false;
        setPublishStage(null);
      }
    }
  };

  const publishLabel = publishStage ? publishStageLabel(publishStage, images.length) : '';

  const whenLabel =
    status === 'lost'
      ? '¿Cuándo se perdió?'
      : status === 'found'
        ? '¿Cuándo lo encontraste?'
        : `Fecha de ${getStatusLabel(status).toLowerCase()}`;

  if (!hydrated) {
    return <NewAnimalFormSkeleton />;
  }

  return (
    <>
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        if (step < STEPS.length - 1) {
          goNext();
          return;
        }
        void handleSubmit();
      }}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <header className="shrink-0 border-b border-[#e6e9ef] bg-white px-4 py-3 dark:border-white/10 dark:bg-night-raised sm:px-6">
        <div data-enter="title" className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#121212] hover:bg-[#f3f5f8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kadesh disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#eef1f6] dark:hover:bg-night"
            aria-label={step === 0 ? 'Volver al directorio' : 'Paso anterior'}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={1.5} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-black tracking-tight text-[#121212] dark:text-[#eef1f6] sm:text-xl">
              {copy.title}
            </h1>
          </div>
        </div>
        <div className="mx-auto mt-4 max-w-2xl">
          <ReportStepper
            step={step}
            labels={STEPS}
            onSelect={(index) => {
              if (loading) return;
              if (index <= step) {
                setErrors({});
                setStep(index);
                return;
              }
              if (validateStep(index - 1)) setStep(index);
            }}
          />
        </div>
      </header>
      <LoadingBar active={loading} label="Publicando tu reporte" />
      {/* Para lectores de pantalla: en qué va la publicación. */}
      <p className="sr-only" role="status" aria-live="polite">
        {publishLabel}
      </p>

      <div
        className={`min-h-0 flex-1 overflow-y-auto transition-opacity duration-200 ${loading ? 'opacity-60' : ''}`}
        aria-busy={loading}
        // Mientras publica no se edita nada: lo que se mandó es lo que se ve.
        inert={loading || undefined}
      >
        <div ref={panelRef} className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6 sm:py-6">
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  Fotos
                </p>
                <p className="mb-3 text-sm text-[#5a5a5a] dark:text-[#9aa3b2]">
                  Una foto nítida es lo que más ayuda a reconocerlo. Arrastra para elegir la portada. Hasta {MAX_IMAGES}.
                </p>
                <PhotoPicker
                  images={images}
                  max={MAX_IMAGES}
                  onAdd={addImages}
                  onRemove={removeImage}
                  onReorder={reorderImages}
                />
              </div>

              <AnimalTypeSelector
                alwaysExpanded
                selectedTypeId={animalTypeId}
                onTypeChange={(typeId) => {
                  setAnimalTypeId(typeId);
                  setAnimalBreedId('');
                }}
                error={errors.animalTypeId}
              />

              <AnimalNameInput
                value={name}
                onChange={setName}
                unknown={nameUnknown}
                onUnknownChange={setNameUnknown}
                required
                error={errors.name}
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  Tamaño <span className="text-red-600">*</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ANIMAL_SIZE_OPTIONS.map((option) => (
                    <ChoiceChip
                      key={option.value}
                      label={option.label}
                      selected={size === option.value}
                      onSelect={() => setSize(option.value)}
                    />
                  ))}
                </div>
                {errors.size ? <p className="mt-2 text-xs text-red-600">{errors.size}</p> : null}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  Edad <span className="text-red-600">*</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ANIMAL_AGE_OPTIONS.map((option) => (
                    <ChoiceChip
                      key={option.value}
                      label={option.label}
                      selected={age === option.value}
                      onSelect={() => setAge(option.value)}
                    />
                  ))}
                </div>
                {errors.age ? <p className="mt-2 text-xs text-red-600">{errors.age}</p> : null}
              </div>

              <div>
                <label
                  htmlFor="color"
                  className="mb-2 block text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                >
                  Color <span className="text-red-600">*</span>
                </label>
                <input
                  id="color"
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className={fieldClass}
                  placeholder="Ej. café con mancha blanca en el pecho"
                />
                {errors.color ? <p className="mt-2 text-xs text-red-600">{errors.color}</p> : null}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  Sexo
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ANIMAL_SEX_OPTIONS.map((option) => (
                    <ChoiceChip
                      key={option.value}
                      label={option.label}
                      selected={sex === option.value}
                      onSelect={() => setSex(option.value)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <AnimalBreedPicker
                  animalTypeId={animalTypeId}
                  value={animalBreedId}
                  onChange={setAnimalBreedId}
                  required
                  error={errors.animalBreedId}
                />
              </div>

              <div>
                <label
                  htmlFor="physicalDescription"
                  className="mb-2 block text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                >
                  Señas particulares <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="physicalDescription"
                  value={physicalDescription}
                  onChange={(e) => setPhysicalDescription(e.target.value)}
                  rows={3}
                  className={`${fieldClass} resize-none`}
                  placeholder="Collar, oreja doblada, cojera…"
                />
                {errors.physicalDescription ? (
                  <p className="mt-2 text-xs text-red-600">{errors.physicalDescription}</p>
                ) : null}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p
                  id="report-status-label"
                  className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                >
                  Qué reportas <span className="text-red-600">*</span>
                </p>
                <StatusChips
                  value={status}
                  labelledBy="report-status-label"
                  allowDeselect={false}
                  showAll
                  onChange={(next) => {
                    if (isAnimalReportStatus(next)) setStatus(next);
                  }}
                />
                {errors.status ? <p className="mt-2 text-xs text-red-600">{errors.status}</p> : null}
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  {whenLabel}
                </p>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <ChoiceChip label="Hoy" selected={dateMode === 'today'} onSelect={() => setDateMode('today')} />
                  <ChoiceChip
                    label="Ayer"
                    selected={dateMode === 'yesterday'}
                    onSelect={() => setDateMode('yesterday')}
                  />
                  <ChoiceChip
                    label="Otra fecha"
                    selected={dateMode === 'other'}
                    onSelect={() => setDateMode('other')}
                  />
                </div>
                {dateMode === 'other' && (
                  <motion.div
                    variants={motionPrefs.expand}
                    initial={motionPrefs.expand ? 'hidden' : false}
                    animate="show"
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    <div>
                      <label htmlFor="otherDate" className="mb-1 block text-xs font-semibold text-[#5a5a5a] dark:text-[#9aa3b2]">
                        Día
                      </label>
                      <input
                        id="otherDate"
                        type="date"
                        max={todayKey()}
                        value={otherDate}
                        onChange={(e) => setOtherDate(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="otherTime" className="mb-1 block text-xs font-semibold text-[#5a5a5a] dark:text-[#9aa3b2]">
                        Hora, si la sabes
                      </label>
                      <input
                        id="otherTime"
                        type="time"
                        value={otherTime}
                        onChange={(e) => setOtherTime(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </motion.div>
                )}
                {errors.date ? <p className="mt-2 text-xs text-red-600">{errors.date}</p> : null}
              </div>

              <div className={errors.location ? 'rounded-xl ring-1 ring-red-500 ring-offset-2 dark:ring-offset-night' : ''}>
                <LocationPicker
                  compact
                  isVisible={step === 2}
                  lat={lat}
                  lng={lng}
                  address={address}
                  city={city}
                  state={state}
                  country={country}
                  onLocationChange={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                  onAddressChange={(newAddress, newCity, newState, newCountry) => {
                    setAddress(newAddress);
                    setCity(newCity);
                    setState(newState);
                    setCountry(newCountry);
                  }}
                  onPlaceDetails={({ neighborhood: nextNeighborhood, postalCode: nextPostal }) => {
                    setNeighborhood(nextNeighborhood);
                    setPostalCode(nextPostal);
                  }}
                  onAddressEdited={setAddressEdited}
                  onResolvingChange={setIsResolvingPlace}
                  mapCenter={mapCenter}
                />
                {errors.location ? (
                  <p className="mt-2 text-xs text-red-600">{errors.location}</p>
                ) : null}
              </div>

              <SimilarReportsNotice reports={similar.reports} status={status} onReview={openSimilarReview} />

              <div>
                {rescueOrgs.length > 0 ? (
                  <>
                    <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                      Publicar como
                    </p>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      <ChoiceChip
                        label="Yo"
                        selected={!selectedOrg}
                        onSelect={() => {
                          if (selectedOrg && contactNumber === (selectedOrg.whatsapp ?? '')) {
                            setContactNumber(isOwnPet ? user?.phone ?? '' : '');
                          }
                          setOrganizationId('');
                        }}
                      />
                      {rescueOrgs.map((org) => (
                        <ChoiceChip
                          key={org.id}
                          label={org.name}
                          selected={selectedOrg?.id === org.id}
                          onSelect={() => {
                            setOrganizationId(org.id);
                            setIsOwnPet(false);
                            if (org.whatsapp) setContactNumber(org.whatsapp);
                          }}
                        />
                      ))}
                    </div>
                    <p className="mb-4 text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
                      {selectedOrg
                        ? selectedOrg.status === RESCUE_ORG_STATUS.VERIFIED
                          ? `Saldrá con el nombre de ${selectedOrg.name} y su equipo podrá actualizarlo.`
                          : `Su equipo podrá actualizarlo. Mientras verificamos ${selectedOrg.name}, el público verá tu nombre.`
                        : 'Si lo publicas a nombre de tu espacio de rescate, tu equipo podrá actualizarlo.'}
                    </p>
                  </>
                ) : null}
                {!selectedOrg ? (
                  <>
                    <p className="mb-2 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                      ¿Es tu mascota?
                    </p>
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      <ChoiceChip
                        label="Sí"
                        selected={isOwnPet}
                        onSelect={() => {
                          setIsOwnPet(true);
                          if (!contactNumber.trim() && user?.phone) setContactNumber(user.phone);
                        }}
                      />
                      <ChoiceChip
                        label="No, la reporto por alguien más"
                        selected={!isOwnPet}
                        onSelect={() => {
                          setIsOwnPet(false);
                          setContactNumber('');
                        }}
                      />
                    </div>
                  </>
                ) : null}
                <label
                  htmlFor="contactNumber"
                  className="mb-2 block text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                >
                  {selectedOrg ? 'Teléfono de contacto' : isOwnPet ? 'Teléfono' : 'Teléfono del dueño'}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="contactNumber"
                  type="tel"
                  inputMode="tel"
                  maxLength={18}
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className={`${fieldClass} ${errors.contactNumber ? 'ring-1 ring-red-500' : ''}`}
                  placeholder="443 521 5638"
                  autoComplete="tel"
                />
                {errors.contactNumber ? (
                  <p className="mt-2 text-xs text-red-600">{errors.contactNumber}</p>
                ) : null}
                <label
                  htmlFor="contactNumber2"
                  className="mb-2 mt-4 block text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                >
                  Segundo teléfono
                </label>
                <input
                  id="contactNumber2"
                  type="tel"
                  inputMode="tel"
                  maxLength={18}
                  value={contactNumber2}
                  onChange={(e) => setContactNumber2(e.target.value)}
                  className={`${fieldClass} ${errors.contactNumber2 ? 'ring-1 ring-red-500' : ''}`}
                  placeholder="Opcional"
                  autoComplete="tel"
                />
                {errors.contactNumber2 ? (
                  <p className="mt-2 text-xs text-red-600">{errors.contactNumber2}</p>
                ) : null}
                {status === 'lost' ? (
                  <RewardField
                    offered={rewardOffered}
                    amount={rewardAmount}
                    onOfferedChange={setRewardOffered}
                    onAmountChange={setRewardAmount}
                    error={errors.rewardAmount}
                  />
                ) : null}
                {whatsapp.loaded && !whatsapp.ownReportsOn ? (() => {
                  // Va al teléfono del perfil; si no tiene, al del reporte (y se guarda en el perfil).
                  const target = whatsapp.phoneLabel ?? whatsappPhoneLabel(contactNumber);
                  return (
                    <label className="mt-4 flex items-start gap-3 rounded-xl bg-[#f3f5f8] p-3 text-sm text-[#3a3a3a] dark:bg-night dark:text-[#d0d0d0]">
                      <input
                        type="checkbox"
                        checked={whatsappOptIn && Boolean(target)}
                        disabled={!target}
                        onChange={(e) => setWhatsappOptIn(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-[#d8dee8] text-kadesh focus:ring-kadesh"
                      />
                      <span>
                        <span className="font-semibold text-[#121212] dark:text-[#eef1f6]">
                          Avísame por WhatsApp sobre este reporte
                        </span>
                        <span className="mt-0.5 block text-xs text-[#5a5a5a] dark:text-[#9aa3b2]">
                          {target
                            ? `Seguimiento, coincidencias y comentarios al ${target}${
                                whatsapp.phoneLabel ? '' : ' (lo guardamos en tu perfil)'
                              }. Puedes apagarlos en Notificaciones.`
                            : 'Escribe un teléfono de 10 dígitos para activarlo.'}
                        </span>
                      </span>
                    </label>
                  );
                })() : null}
              </div>

              <div>
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-[#121212] dark:text-[#eef1f6]">
                  <input
                    type="checkbox"
                    checked={fromSocial}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setFromSocial(checked);
                      if (!checked) setSourceUrl('');
                    }}
                    className="h-5 w-5 shrink-0 accent-orange-500"
                  />
                  ¿Este registro viene de redes sociales?
                </label>
                {fromSocial ? (
                  <div className="mt-3">
                    <label
                      htmlFor="sourceUrl"
                      className="mb-2 block text-sm text-[#5a5a5a] dark:text-[#9aa3b2]"
                    >
                      Pega el enlace de la publicación original
                    </label>
                    <input
                      id="sourceUrl"
                      type="url"
                      inputMode="url"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      className={fieldClass}
                      placeholder="https://www.facebook.com/…"
                    />
                  </div>
                ) : null}
              </div>

              <AnimatePresence initial={false} mode="wait">
              {showNotes ? (
                <motion.div
                  key="notes"
                  variants={motionPrefs.expand}
                  initial={motionPrefs.expand ? 'hidden' : false}
                  animate="show"
                  exit="exit"
                  className="overflow-hidden"
                >
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-semibold text-[#121212] dark:text-[#eef1f6]"
                  >
                    Nota
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className={`${fieldClass} resize-none`}
                    placeholder="Algo extra que convenga saber"
                  />
                </motion.div>
              ) : (
                <motion.button
                  key="add-note"
                  type="button"
                  onClick={() => setShowNotes(true)}
                  whileTap={motionPrefs.tap}
                  variants={motionPrefs.panel}
                  initial={motionPrefs.panel ? 'hidden' : false}
                  animate="show"
                  exit="exit"
                  className="text-sm font-semibold text-kadesh hover:text-kadesh-600"
                >
                  Agregar una nota
                </motion.button>
              )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* `data-sticky-actions`: en el teléfono, la ayuda de WhatsApp sube para no tapar estos botones (globals.css). */}
      <div data-sticky-actions="" className="shrink-0 border-t border-[#e6e9ef] bg-white px-4 py-3 dark:border-white/10 dark:bg-night-raised sm:px-6">
        <div data-enter="actions" className="mx-auto flex max-w-2xl gap-3">
          <motion.button
            type="button"
            onClick={goBack}
            disabled={loading}
            whileTap={loading ? undefined : motionPrefs.tap}
            className="rounded-xl px-4 py-3 text-sm font-semibold text-[#3a3a3a] hover:bg-[#f3f5f8] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#d0d0d0] dark:hover:bg-night"
          >
            {step === 0 ? 'Cancelar' : 'Atrás'}
          </motion.button>
          <motion.button
            type="submit"
            disabled={loading || (step === STEPS.length - 1 && isResolvingPlace)}
            aria-busy={loading}
            whileTap={loading || isResolvingPlace ? undefined : motionPrefs.tap}
            // Publicando: se ve ocupado (spinner, sin atenuar), no "apagado".
            className={`flex-1 rounded-xl bg-kadesh px-6 py-3 text-sm font-semibold text-white transition-colors ${
              loading ? 'cursor-wait' : 'hover:bg-kadesh-600 disabled:cursor-not-allowed disabled:opacity-50'
            }`}
          >
            {loading ? (
              <span className="inline-flex items-center justify-center gap-2">
                <HugeiconsIcon
                  icon={Loading03Icon}
                  size={18}
                  strokeWidth={2}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden
                />
                {publishLabel}
              </span>
            ) : step === STEPS.length - 1 && isResolvingPlace
                ? 'Ubicando…'
                : step < STEPS.length - 1
                  ? 'Continuar'
                  : copy.submit}
          </motion.button>
        </div>
      </div>
    </form>
    <SimilarReportsSheet
      isOpen={similarOpen}
      onClose={() => setSimilarOpen(false)}
      reports={similar.reports}
      status={status}
      isOwnPet={isOwnPet}
      defaultPhone={isOwnPet ? contactNumber : user?.phone ?? ''}
      publishing={loading}
      onPublishAnyway={() => {
        setSimilarOpen(false);
        skipSimilarCheck.current = true;
        void handleSubmit();
      }}
      onLeftReport={(report, anchor) => void leaveForReport(report, anchor)}
    />
    </>
  );
}
