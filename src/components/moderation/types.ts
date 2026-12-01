import type { REPORT_REASONS, REPORTABLE } from './constants';

export type ReportableKind = (typeof REPORTABLE)[keyof typeof REPORTABLE];
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

/** The author of the content, for «Bloquear a {nombre}». */
export interface ModerationAuthor {
  id: string;
  name: string;
  lastName?: string | null;
}

export interface BlockedUserRow {
  id: string;
  blocked: { id: string; name: string; lastName: string | null } | null;
}

export interface MyBlockedUsersResponse {
  userBlocks: BlockedUserRow[];
}
