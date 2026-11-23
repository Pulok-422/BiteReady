/**
 * FacilityMap — Leaflet + CartoDB Positron light base map
 * Replaces Google Maps. No API key, no quota, free forever.
 */
import { useEffect, useRef, useState } from 'react';
import type { Map as LMap, Marker, Circle } from 'leaflet';
import type { Language } from '../i18n/translations';

export interface MapFacility {
  id: string;
  name: Record<Language, string>;
  address: Record<Language, string>;
  district: string;
  lat: number;
  lng: number;
  usedEntrancePin: boolean;
  clinicCounterName?: string;
  vaccineStatus?: 'ok' | 'shortage' | 'unknown';
}

interface Props {
  language: Language;
  facilities: MapFacility[];
  selectedId: string | null;
  origin: { lat: number; lng: number } | null;
  originAccuracyM?: number;
  onSelectFacility: (id: string) => void;
}

const STATUS_COLOR: Record<string, string> = {
  ok: '#16a34a',
  shortage: '#dc2626',
  unknown: '#d97706',
};

function directionsUrl(
  origin: { lat: number; lng: number } | null,
  dest: MapFacility,
): string {
  const d = `${dest.lat},${dest.lng}`;
  if (origin) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${d}&travelmode=driving`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${d}`;
}

function makePinHtml(idx: number, isSelected: boolean, statusColor: string) {
  return `<div style="
    position:relative;width:32px;height:32px;
    display:flex;align-items:center;justify-content:center;
    border-radius:50%;
    background:${isSelected ? '#145B52' : '#fff'};
    border:2.5px solid ${isSelected ? '#fff' : '#145B52'};
    box-shadow:0 2px 8px rgba(0,0,0,0.22);
    font-size:12px;font-weight:700;
    color:${isSelected ? '#fff' : '#145B52'};
    cursor:pointer;
    transform:${isSelected ? 'scale(1.18)' : 'scale(1)'};
    transition:transform .15s;
  ">
    ${idx + 1}
    <span style="
      position:absolute;top:-3px;right:-3px;
      width:10px;height:10px;border-radius:50%;
      background:${statusColor};border:2px solid #fff;
    "></span>
  </div>`;
}

export function FacilityMap({
  language,
  facilities,
  selectedId,
  origin,
  originAccuracyM,
  onSelectFacility,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const LRef = useRef<typeof import('leaflet') | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const originMarkerRef = useRef<Marker | null>(null);
  const accuracyCircleRef = useRef<Circle | null>(null);
  const [ready, setReady] = useState(false);

  const bn = language === 'bn';
  const selectedFacility =
    facilities.find((f) => f.id === selectedId) ?? facilities[0] ?? null;
  const [bottomFacility, setBottomFacility] = useState<MapFacility | null>(
    selectedFacility,
  );
  const [bottomOpen, setBottomOpen] = useState(false);

  // ── Load Leaflet + init map once ──────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    import('leaflet').then((mod) => {
      if (cancelled || !containerRef.current) return;
      const L = mod.default ?? (mod as unknown as typeof import('leaflet'));
      LRef.current = L;

      // Fix Vite asset path issue with default icons
      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
        ._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        shadowUrl: '',
      });

      const map = L.map(containerRef.current, {
        center: [23.758, 90.395],
        zoom: 11,
        zoomControl: true,
        attributionControl: true,
      });

      // CartoDB Positron — crisp white/grey light base
      L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        {
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 19,
        },
      ).addTo(map);

      mapRef.current = map;
      if (!cancelled) setReady(true);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // ── Draw facility markers whenever map is ready or facilities change ───────
  useEffect(() => {
    if (!ready || !mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    // Clear existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds: [number, number][] = [];

    facilities.forEach((facility, idx) => {
      const isSelected = facility.id === selectedId;
      const statusColor =
        STATUS_COLOR[facility.vaccineStatus ?? 'unknown'];

      const icon = L.divIcon({
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: makePinHtml(idx, isSelected, statusColor),
      });

      const marker = L.marker([facility.lat, facility.lng], {
        icon,
        zIndexOffset: isSelected ? 100 : 0,
        title: facility.name[language],
      });

      marker.on('click', () => {
        onSelectFacility(facility.id);
        setBottomFacility(facility);
        setBottomOpen(true);
      });

      marker.addTo(map);
      markersRef.current.push(marker);
      bounds.push([facility.lat, facility.lng]);
    });

    if (origin) bounds.push([origin.lat, origin.lng]);

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, facilities, selectedId, origin, language]);

  // ── Origin marker + accuracy ring ─────────────────────────────────────────
  useEffect(() => {
    if (!ready || !mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    originMarkerRef.current?.remove();
    accuracyCircleRef.current?.remove();

    if (!origin) return;

    const icon = L.divIcon({
      className: '',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      html: `<div style="
        width:16px;height:16px;border-radius:50%;
        background:#172724;border:3px solid #fff;
        box-shadow:0 1px 5px rgba(0,0,0,0.35);">
      </div>`,
    });

    originMarkerRef.current = L.marker([origin.lat, origin.lng], {
      icon,
      zIndexOffset: 200,
      title: bn ? 'আপনার অবস্থান' : 'Your location',
    }).addTo(map);

    if (originAccuracyM && originAccuracyM < 2000) {
      accuracyCircleRef.current = L.circle([origin.lat, origin.lng], {
        radius: originAccuracyM,
        color: '#145B52',
        fillColor: '#145B52',
        fillOpacity: 0.07,
        weight: 1.5,
        dashArray: '5 5',
      }).addTo(map);
    }
  }, [ready, origin, originAccuracyM, bn]);

  // ── Keep bottom sheet in sync with external selection ─────────────────────
  useEffect(() => {
    if (selectedFacility) setBottomFacility(selectedFacility);
  }, [selectedFacility]);

  return (
    <div className="rounded-xl border border-[#172724]/15 bg-white overflow-hidden shadow-sm">
      {/* Map canvas */}
      <div
        ref={containerRef}
        className="h-80 sm:h-[26rem] w-full"
        style={{ background: '#f0ede6' }}
      />

      {/* Legend row */}
      <div className="px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#172724]/10 bg-[#F7F5EF]/60">
        {[
          { color: STATUS_COLOR.ok, label: bn ? 'টিকা আছে' : 'Vaccine available' },
          { color: STATUS_COLOR.shortage, label: bn ? 'সংকট রিপোর্ট' : 'Shortage reported' },
          { color: STATUS_COLOR.unknown, label: bn ? 'স্থিতি অজানা' : 'Status unknown' },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1.5 text-[10px] text-[#172724]/65">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ background: color }}
            />
            {label}
          </span>
        ))}
        <span className="ml-auto text-[10px] text-[#172724]/35">
          © OpenStreetMap · CARTO
        </span>
      </div>

      {/* Bottom sheet */}
      {bottomOpen && bottomFacility && (
        <div className="border-t border-[#172724]/12 bg-white px-4 py-3.5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: STATUS_COLOR[bottomFacility.vaccineStatus ?? 'unknown'] }}>
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: STATUS_COLOR[bottomFacility.vaccineStatus ?? 'unknown'] }}
                />
                {bottomFacility.vaccineStatus === 'ok'
                  ? (bn ? 'টিকা উপলব্ধ' : 'Vaccine available')
                  : bottomFacility.vaccineStatus === 'shortage'
                  ? (bn ? '⚠ সংকট রিপোর্ট করা হয়েছে' : '⚠ Shortage reported')
                  : (bn ? 'স্থিতি অজানা — যাওয়ার আগে ফোন করুন' : 'Status unknown — call ahead')}
              </p>
              <p className="font-bold text-[#172724] leading-snug">
                {bottomFacility.name[language]}
              </p>
              <p className="text-xs text-[#172724]/65 leading-snug">
                {bottomFacility.address[language]}
              </p>
              {bottomFacility.clinicCounterName && (
                <p className="text-xs text-[#172724]/55">
                  {bottomFacility.clinicCounterName}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setBottomOpen(false)}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="text-[#172724]/35 hover:text-[#172724] text-xl leading-none flex-shrink-0 mt-0.5"
            >
              ×
            </button>
          </div>

          <a
            href={directionsUrl(origin, bottomFacility)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#145B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F463F] transition-colors"
          >
            {/* Direction arrow icon */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 flex-shrink-0">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l.5-.16A13.025 13.025 0 0010 16.726c2.14.527 4.37.69 6.225.076l.5.16a1 1 0 001.169-1.41l-7-14z" />
            </svg>
            {bn ? 'Google Maps-এ দিকনির্দেশনা' : 'Get directions in Google Maps'}
          </a>
        </div>
      )}
    </div>
  );
}
