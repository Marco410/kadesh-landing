import { normalizeSearchText } from 'kadesh/utils/normalizeSearchText';
import { RESCUE_DIRECTORY_PAGE_SIZE, RESCUE_ORG_TYPE_OPTIONS } from './constants';
import type { PublicRescueAnimal, PublicRescueOrganization, RescueAlly } from './types';

/**
 * Consultas de espacios de rescate desde el servidor (sin sesión): portada (aliados), `/aliados`,
 * `/organizaciones`, el perfil público y el sitemap. El backend solo devuelve organizaciones
 * verificadas a quien no tiene sesión. Si el API falla devuelven vacío para no romper la página.
 *
 * Las imágenes del API son URLs firmadas que caducan en 1 h: por eso se revalida cada 30 min.
 */

const REVALIDATE_SECONDS = 30 * 60;

const PUBLIC_ORG_FIELDS = `
  id
  name
  slug
  type
  description
  city
  state
  species
  capacity
  whatsapp
  email
  websiteUrl
  facebookUrl
  instagramUrl
  tiktokUrl
  donationUrl
  donationInfo
  needs
  isAlly
  allySince
  verifiedAt
  logo {
    url
  }
  cover {
    url
  }
  publishedCount
  adoptedCount
  inAdoptionCount
  updatedAt
`;

const BY_SLUG_QUERY = `
  query PublicRescueOrganization($slug: String!) {
    rescueOrganization(where: { slug: $slug }) {
      ${PUBLIC_ORG_FIELDS}
    }
  }
`;

const ORG_ANIMALS_QUERY = `
  query PublicRescueAnimals($slug: String!, $take: Int!) {
    animals(
      where: { organization: { slug: { equals: $slug } }, duplicateOf: null }
      orderBy: [{ createdAt: desc }]
      take: $take
    ) {
      id
      slug
      name
      sex
      age
      animal_type {
        name
      }
      animal_breed {
        breed
      }
      logs(orderBy: [{ date_status: desc }], take: 1) {
        status
        date_status
        city
        state
      }
      multimedia(orderBy: [{ order: asc }], take: 1) {
        image {
          url
        }
      }
    }
  }
`;

const ALLIES_QUERY = `
  query RescueAllies($take: Int) {
    rescueAllies(take: $take) {
      total
      allies {
        id
        name
        slug
        type
        city
        state
        logoUrl
        allySince
        publishedCount
        adoptedCount
      }
    }
  }
`;

const DIRECTORY_FIELDS = `
  id
  name
  slug
  type
  city
  state
  species
  isAlly
  logo {
    url
  }
  publishedCount
  adoptedCount
  inAdoptionCount
`;

/**
 * One page of the directory plus the totals for the chips, in a single request: the page
 * (`$where`), the total with the search but without the type (`$all`) and one count per type.
 */
function directoryQuery(): string {
  // Built on call, not on import: the type list comes from `constants.ts`.
  return `
  query RescueDirectoryPage(
    $where: RescueOrganizationWhereInput!
    $all: RescueOrganizationWhereInput!
    ${RESCUE_ORG_TYPE_OPTIONS.map((option) => `$t_${option.value}: RescueOrganizationWhereInput!`).join('\n    ')}
    $take: Int!
    $skip: Int!
  ) {
    rescueOrganizations(where: $where, orderBy: [{ name: asc }], take: $take, skip: $skip) {
      ${DIRECTORY_FIELDS}
    }
    total: rescueOrganizationsCount(where: $where)
    all: rescueOrganizationsCount(where: $all)
    ${RESCUE_ORG_TYPE_OPTIONS.map((option) => `t_${option.value}: rescueOrganizationsCount(where: $t_${option.value})`).join('\n    ')}
  }
`;
}

const SITEMAP_QUERY = `
  query RescueOrganizationsForSitemap {
    rescueOrganizations(where: { status: { equals: "verified" } }, take: 1000) {
      slug
      updatedAt
    }
  }
`;

type GraphqlResponse<T> = { data?: T; errors?: Array<{ message?: string }> };

async function queryGraphql<T>(
  query: string,
  variables: Record<string, unknown>,
  revalidate = REVALIDATE_SECONDS,
): Promise<T | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;
  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
      next: { revalidate },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as GraphqlResponse<T>;
    if (payload.errors?.length) {
      console.error('Rescue GraphQL errors:', payload.errors);
      return payload.data ?? null;
    }
    return payload.data ?? null;
  } catch (error) {
    console.error('Rescue GraphQL fetch failed:', error);
    return null;
  }
}

/** Perfil público. `null` si no existe o aún no está verificada. */
export async function fetchPublicRescueOrg(slug: string): Promise<PublicRescueOrganization | null> {
  if (!slug) return null;
  const data = await queryGraphql<{ rescueOrganization: PublicRescueOrganization | null }>(BY_SLUG_QUERY, { slug });
  return data?.rescueOrganization ?? null;
}

export async function fetchPublicRescueAnimals(slug: string, take = 60): Promise<PublicRescueAnimal[]> {
  if (!slug) return [];
  const data = await queryGraphql<{ animals: PublicRescueAnimal[] }>(ORG_ANIMALS_QUERY, { slug, take });
  return data?.animals ?? [];
}

export type RescueAlliesResult = { total: number; allies: RescueAlly[] };

export async function fetchRescueAllies(take?: number): Promise<RescueAlliesResult> {
  const data = await queryGraphql<{ rescueAllies: RescueAlliesResult }>(ALLIES_QUERY, { take: take ?? null });
  return data?.rescueAllies ?? { total: 0, allies: [] };
}

export type RescueDirectoryItem = Pick<
  PublicRescueOrganization,
  'id' | 'name' | 'slug' | 'type' | 'city' | 'state' | 'species' | 'isAlly' | 'logo' | 'publishedCount' | 'adoptedCount' | 'inAdoptionCount'
>;

export interface RescueDirectoryParams {
  /** Free text (name, city or state); compared without accents through `searchText`. */
  term: string;
  type: string | null;
  /** 1-based. */
  page: number;
}

export interface RescueDirectoryPage {
  orgs: RescueDirectoryItem[];
  /** Matches of the search and type (for the pagination). */
  total: number;
  /** Matches of the search in every type («Todos»). */
  allCount: number;
  typeCounts: Record<string, number>;
}

function directoryWhere(term: string, type: string | null): Record<string, unknown> {
  const needle = normalizeSearchText(term);
  return {
    status: { equals: 'verified' },
    slug: { not: null },
    ...(type ? { type: { equals: type } } : {}),
    ...(needle ? { searchText: { contains: needle } } : {}),
  };
}

/**
 * A page of verified spaces, paginated and filtered in the back (it also counts the impact numbers
 * of the whole page in one go). Same 30 min cache as the rest: each search, type and page is its
 * own cache key.
 */
export async function fetchRescueDirectoryPage({ term, type, page }: RescueDirectoryParams): Promise<RescueDirectoryPage> {
  const variables: Record<string, unknown> = {
    where: directoryWhere(term, type),
    all: directoryWhere(term, null),
    take: RESCUE_DIRECTORY_PAGE_SIZE,
    skip: (Math.max(1, page) - 1) * RESCUE_DIRECTORY_PAGE_SIZE,
  };
  for (const option of RESCUE_ORG_TYPE_OPTIONS) variables[`t_${option.value}`] = directoryWhere(term, option.value);

  const data = await queryGraphql<Record<string, unknown>>(directoryQuery(), variables);
  const orgs = ((data?.rescueOrganizations as RescueDirectoryItem[] | undefined) ?? []).filter((org) => Boolean(org.slug));
  const typeCounts: Record<string, number> = {};
  for (const option of RESCUE_ORG_TYPE_OPTIONS) typeCounts[option.value] = Number(data?.[`t_${option.value}`] ?? 0);
  return {
    orgs,
    total: Number(data?.total ?? 0),
    allCount: Number(data?.all ?? 0),
    typeCounts,
  };
}

export type SitemapRescueOrg = { slug: string; updatedAt: string | null };

export async function fetchRescueOrgsForSitemap(): Promise<SitemapRescueOrg[]> {
  const data = await queryGraphql<{ rescueOrganizations: Array<{ slug: string | null; updatedAt: string | null }> }>(
    SITEMAP_QUERY,
    {},
    60 * 60,
  );
  return (data?.rescueOrganizations ?? []).filter((org): org is SitemapRescueOrg => Boolean(org.slug));
}
