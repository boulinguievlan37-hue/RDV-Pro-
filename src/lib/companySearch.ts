import type { Company } from '../types.ts';
import { haversineKm } from './api.ts';

const DEFAULT_BASE_SECTORS = ['Automobile', 'Santé', 'Beauté', 'Conseil'];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function extractSectorCategory(sector: string): string {
  const firstSegment = String(sector ?? '').split('·')[0]?.trim() ?? '';
  return firstSegment || 'Autre';
}

export function extractAvailableSectors(companies: Company[]): string[] {
  const seen = new Map<string, string>();

  for (const base of DEFAULT_BASE_SECTORS) {
    seen.set(normalizeText(base), base);
  }

  for (const comp of companies) {
    const rawCat = extractSectorCategory(comp.sector);
    const key = normalizeText(rawCat);
    if (key && !seen.has(key)) {
      seen.set(key, rawCat);
    }
  }

  return ['Tous', ...seen.values()];
}

export function filterAndSortCompanies(
  companies: Company[],
  options: {
    search?: string;
    sectorFilter?: string;
    near?: boolean;
    userCoords?: { lat: number; lon: number } | null;
  } = {},
): Company[] {
  const rawQuery = normalizeText(options.search ?? '');
  const sectorFilter = options.sectorFilter ?? 'Tous';
  const near = Boolean(options.near && options.userCoords);
  const coords = options.userCoords;

  let list: Company[] = companies.map((c) => ({
    ...c,
    distanceKm:
      near && coords && Number.isFinite(c.latitude) && Number.isFinite(c.longitude)
        ? haversineKm(coords.lat, coords.lon, c.latitude, c.longitude)
        : null,
  }));

  if (rawQuery) {
    const tokens = rawQuery.split(/\s+/).filter(Boolean);
    list = list.filter((c) => {
      const haystack = normalizeText(
        `${c.name ?? ''} ${c.sector ?? ''} ${c.city ?? ''} ${c.locality ?? ''} ${c.country ?? ''} ${c.address ?? ''}`,
      );
      return tokens.every((tok) => haystack.includes(tok));
    });
  }

  if (sectorFilter !== 'Tous') {
    const normalizedSector = normalizeText(sectorFilter);
    list = list.filter((c) => normalizeText(c.sector ?? '').includes(normalizedSector));
  }

  if (near && coords) {
    list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  } else {
    list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }

  return list;
}
