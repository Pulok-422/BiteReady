import type { BilingualText, DirectoryFacilityRecord } from './verifiedDirectory.ts';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface SearchAreaOption {
  id: string;
  district: 'dhaka' | 'chattogram';
  label: BilingualText;
  coords: LatLng;
}

export const SEARCH_AREA_OPTIONS: SearchAreaOption[] = [
  {
    id: 'dhaka-mohakhali',
    district: 'dhaka',
    label: { bn: 'মহাখালী / বনানী, ঢাকা', en: 'Mohakhali / Banani, Dhaka' },
    coords: { lat: 23.7778, lng: 90.4057 },
  },
  {
    id: 'dhaka-shahbagh',
    district: 'dhaka',
    label: { bn: 'শাহবাগ / রমনা, ঢাকা', en: 'Shahbagh / Ramna, Dhaka' },
    coords: { lat: 23.7389, lng: 90.3958 },
  },
  {
    id: 'dhaka-mirpur',
    district: 'dhaka',
    label: { bn: 'মিরপুর ১০, ঢাকা', en: 'Mirpur 10, Dhaka' },
    coords: { lat: 23.8069, lng: 90.3687 },
  },
  {
    id: 'dhaka-dhanmondi',
    district: 'dhaka',
    label: { bn: 'ধানমন্ডি, ঢাকা', en: 'Dhanmondi, Dhaka' },
    coords: { lat: 23.7461, lng: 90.3742 },
  },
  {
    id: 'dhaka-uttara',
    district: 'dhaka',
    label: { bn: 'উত্তরা, ঢাকা', en: 'Uttara, Dhaka' },
    coords: { lat: 23.8759, lng: 90.3795 },
  },
  {
    id: 'dhaka-jatrabari',
    district: 'dhaka',
    label: { bn: 'যাত্রাবাড়ী, ঢাকা', en: 'Jatrabari, Dhaka' },
    coords: { lat: 23.7104, lng: 90.4349 },
  },
  {
    id: 'chattogram-sitakunda',
    district: 'chattogram',
    label: {
      bn: 'ফৌজদারহাট / সীতাকুণ্ড, চট্টগ্রাম',
      en: 'Fouzderhat / Sitakunda, Chattogram',
    },
    coords: { lat: 22.392, lng: 91.758 },
  },
  {
    id: 'chattogram-anderkilla',
    district: 'chattogram',
    label: {
      bn: 'আন্দরকিল্লা / কোতোয়ালি, চট্টগ্রাম',
      en: 'Anderkilla / Kotwali, Chattogram',
    },
    coords: { lat: 22.3304, lng: 91.8252 },
  },
];

export type OriginMode = 'none' | 'gps' | 'area' | 'pin';

export type DistrictFilter =
  | 'all'
  | 'dhaka'
  | 'chattogram'
  | 'mymensingh'
  | 'rajshahi'
  | 'rangpur'
  | 'khulna'
  | 'barishal'
  | 'sylhet'
  | 'gaibandha';

export interface RoadMetric {
  durationMinutes: number;
  distanceKm: number;
}

export interface CareSearchParams {
  facilities: DirectoryFacilityRecord[];
  originMode: OriginMode;
  originCoords: LatLng | null;
  areaId?: string | null;
  districtFilter: DistrictFilter | 'all';
  radiusKm: 15 | 25 | 50;
  roadMetricsByFacilityId?: Record<string, RoadMetric>;
}

export interface RankedFacilityResult {
  facility: DirectoryFacilityRecord;
  distanceKm: number | null;
  distanceKind: 'ROAD' | 'STRAIGHT_LINE' | 'NONE';
  roadDurationMinutes: number | null;
}

export interface CareSearchOutput {
  nearbyResults: RankedFacilityResult[];
  primaryFacility: RankedFacilityResult | null;
  backupFacility: RankedFacilityResult | null;
  outsideRadiusCount: number;
  hasActiveOrigin: boolean;
  effectiveOriginCoords: LatLng | null;
}

export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function resolveEffectiveOrigin(params: {
  originMode: OriginMode;
  originCoords: LatLng | null;
  areaId?: string | null;
}): { coords: LatLng | null; areaOption: SearchAreaOption | null } {
  if (params.originMode === 'area' && params.areaId) {
    const found =
      SEARCH_AREA_OPTIONS.find((item) => item.id === params.areaId) ?? null;
    return { coords: found?.coords ?? null, areaOption: found };
  }
  if (
    (params.originMode === 'gps' || params.originMode === 'pin') &&
    params.originCoords &&
    Number.isFinite(params.originCoords.lat) &&
    Number.isFinite(params.originCoords.lng)
  ) {
    return { coords: params.originCoords, areaOption: null };
  }
  return { coords: null, areaOption: null };
}

export function searchPublishedCare(params: CareSearchParams): CareSearchOutput {
  const published = params.facilities.filter(
    (f) => f.publicationState === 'PUBLISHED',
  );

  const { coords: effectiveOriginCoords } = resolveEffectiveOrigin({
    originMode: params.originMode,
    originCoords: params.originCoords,
    areaId: params.areaId,
  });

  const districtScoped = published.filter(
    (f) =>
      params.districtFilter === 'all' ||
      f.district.toLowerCase() === params.districtFilter,
  );

  if (!effectiveOriginCoords) {
    const unranked: RankedFacilityResult[] = districtScoped
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((facility) => ({
        facility,
        distanceKm: null,
        distanceKind: 'NONE',
        roadDurationMinutes: null,
      }));

    return {
      nearbyResults: unranked,
      primaryFacility: unranked[0] ?? null,
      backupFacility:
        unranked.length >= 2 &&
        unranked[0].facility.district === unranked[1].facility.district
          ? unranked[1]
          : null,
      outsideRadiusCount: 0,
      hasActiveOrigin: false,
      effectiveOriginCoords: null,
    };
  }

  let outsideRadiusCount = 0;
  const withinRadius: RankedFacilityResult[] = [];

  // Filter by proximity BEFORE ranking so distant facilities never show as local
  for (const facility of districtScoped) {
    const destLat = facility.arrivalDetails.entranceLat ?? facility.generalLat;
    const destLng = facility.arrivalDetails.entranceLng ?? facility.generalLng;
    const straightKm = haversineDistanceKm(effectiveOriginCoords, {
      lat: destLat,
      lng: destLng,
    });

    if (straightKm > params.radiusKm) {
      outsideRadiusCount += 1;
      continue;
    }

    const road = params.roadMetricsByFacilityId?.[facility.id];
    withinRadius.push({
      facility,
      distanceKm: road ? road.distanceKm : straightKm,
      distanceKind: road ? 'ROAD' : 'STRAIGHT_LINE',
      roadDurationMinutes: road ? road.durationMinutes : null,
    });
  }

  withinRadius.sort((a, b) => {
    const dA = a.distanceKm ?? Infinity;
    const dB = b.distanceKm ?? Infinity;
    if (Math.abs(dA - dB) > 1e-6) return dA - dB;
    return a.facility.id.localeCompare(b.facility.id);
  });

  const primaryFacility = withinRadius[0] ?? null;
  const candidateBackup = withinRadius[1] ?? null;
  const backupFacility =
    primaryFacility &&
    candidateBackup &&
    candidateBackup.facility.district.toLowerCase() ===
      primaryFacility.facility.district.toLowerCase()
      ? candidateBackup
      : null;

  return {
    nearbyResults: withinRadius,
    primaryFacility,
    backupFacility,
    outsideRadiusCount,
    hasActiveOrigin: true,
    effectiveOriginCoords,
  };
}
