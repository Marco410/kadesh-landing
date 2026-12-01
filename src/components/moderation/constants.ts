/** What can be reported (kadesh-back: `models/Moderation/constants.ts`, `REPORTABLE`). */
export const REPORTABLE = {
  ANIMAL: 'Animal',
  ANIMAL_COMMENT: 'AnimalComment',
  POST_COMMENT: 'PostComment',
  USER: 'User',
} as const;

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam o publicidad' },
  { value: 'offensive', label: 'Ofensivo o acoso' },
  { value: 'scam', label: 'Fraude o engaño' },
  { value: 'animal_abuse', label: 'Maltrato animal' },
  { value: 'other', label: 'Otro' },
] as const;

/** The backend cuts the details at the same length. */
export const REPORT_DETAILS_MAX = 500;

export const REPORT_SENT_MESSAGE = 'Gracias. Lo revisaremos en menos de 24 horas.';

/** Blocks are per person and few; one page is enough to filter comments and list them in the profile. */
export const BLOCKED_USERS_TAKE = 200;
