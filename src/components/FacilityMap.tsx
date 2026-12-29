/**
 * FacilityMap — Leaflet + CartoDB Positron light base map
 * - Red pulsing blip for user origin
 * - Facility pins with status badge, open popup on click
 * - ORS routing drawn on map (no external link)
 * - Clean legend + attribution
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as LMap, Marker, Circle, Polyline } from 'leaflet';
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
  phone?: string;
  distanceKm?: number;
}

interface Props {
  language: Language;
  facilities: MapFacility[];
  selectedId: string | null;
  origin: { lat: number; lng: number } | null;
  originAccuracyM?: number;
  onSelectFacility: (id: string) => void;
}

// shortcut: readable in the built site, so use a free-quota key only; proxy it if routing ever costs money.
const ORS_KEY = import.meta.env.VITE_ORS_API_KEY;

const STATUS_COLOR: Record<string, string> = {
  ok: '#16a34a',
  shortage: '#dc2626',
  unknown: '#d97706',
};

function makePinHtml(idx: number, isSelected: boolean, statusColor: string) {
  return `<div style="
    position:relative;width:34px;height:34px;
    display:flex;align-items:center;justify-content:center;
    border-radius:50%;
    background:${isSelected ? '#145B52' : '#fff'};
    border:2.5px solid ${isSelected ? '#fff' : '#145B52'};
    box-shadow:0 2px 10px rgba(0,0,0,0.25);
    font-size:12px;font-weight:800;
    color:${isSelected ? '#fff' : '#145B52'};
    cursor:pointer;
    transform:${isSelected ? 'scale(1.2)' : 'scale(1)'};
    transition:transform .15s,background .15s;
  ">
    ${idx + 1}
    <span style="
      position:absolute;top:-3px;right:-3px;
      width:11px;height:11px;border-radius:50%;
      background:${statusColor};border:2px solid #fff;
      box-shadow:0 1px 3px rgba(0,0,0,.2);
    "></span>
  </div>`;
}

// Pulsing red blip for user location
function makeOriginHtml() {
  return `
    <div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      <div style="
        position:absolute;width:24px;height:24px;border-radius:50%;
        background:rgba(220,38,38,0.2);
        animation:ors-ping 1.5s cubic-bezier(0,0,0.2,1) infinite;
      "></div>
      <div style="
        width:12px;height:12px;border-radius:50%;
        background:#dc2626;border:2.5px solid #fff;
        box-shadow:0 1px 5px rgba(220,38,38,.5);
        position:relative;z-index:1;
      "></div>
    </div>
    <style>
      @keyframes ors-ping {
        0%{transform:scale(1);opacity:.8}
        75%,100%{transform:scale(2.2);opacity:0}
      }
    </style>`;
}

async function fetchRoute(
  apiKey: string,
  origin: { lat: number; lng: number },
  dest: { lat: number; lng: number },
): Promise<{ coords: [number, number][]; distanceM: number; durationS: number } | null> {
  try {
    const url = `https://api.openrouteservice.org/v2/directions/driving-car/geojson`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        coordinates: [
          [origin.lng, origin.lat],
          [dest.lng, dest.lat],
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const feature = data?.features?.[0];
    if (!feature) return null;
    const coords: [number, number][] = feature.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => [lat, lng],
    );
    const summary = feature.properties?.summary;
    return {
      coords,
      distanceM: summary?.distance ?? 0,
      durationS: summary?.duration ?? 0,
    };
  } catch {
    return null;
  }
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
  const routePolylineRef = useRef<Polyline | null>(null);
  const [ready, setReady] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{ distanceM: number; durationS: number } | null>(null);
  const [routeError, setRouteError] = useState(false);
  const [popupFacility, setPopupFacility] = useState<MapFacility | null>(null);

  const bn = language === 'bn';

  // ── Init map ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    import('leaflet').then((mod) => {
      if (cancelled || !containerRef.current) return;
      const L = mod.default ?? (mod as unknown as typeof import('leaflet'));
      LRef.current = L;

      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({ iconUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', shadowUrl: '' });

      const map = L.map(containerRef.current!, {
        center: [23.758, 90.395],
        zoom: 11,
        zoomControl: true,
        attributionControl: false,
      });

      // shortcut: OSM's volunteer-run tiles have no uptime guarantee; use a paid provider if traffic grows
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      // Custom attribution bottom-left
      L.control.attribution({ position: 'bottomleft', prefix: '' })
        .addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://openrouteservice.org">ORS</a>')
        .addTo(map);

      mapRef.current = map;
      if (!cancelled) setReady(true);
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // On phones the map mounts hidden (0×0). Re-measure on resize; `visible` makes the markers refit once shown.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ready || !containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      mapRef.current?.invalidateSize();
      setVisible(entry.contentRect.width > 0);
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [ready]);

  // ── Draw facility markers ──────────────────────────────────────────────────
  useEffect(() => {
    if (!ready || !visible || !mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds: [number, number][] = [];

    facilities.forEach((facility, idx) => {
      const isSelected = facility.id === selectedId;
      const statusColor = STATUS_COLOR[facility.vaccineStatus ?? 'unknown'];

      const icon = L.divIcon({
        className: '',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: makePinHtml(idx, isSelected, statusColor),
      });

      const marker = L.marker([facility.lat, facility.lng], {
        icon,
        zIndexOffset: isSelected ? 100 : 0,
        title: facility.name[language],
      });

      marker.on('click', () => {
        onSelectFacility(facility.id);
        setPopupFacility(facility);
        setRouteInfo(null);
        setRouteError(false);
        // Clear existing route
        routePolylineRef.current?.remove();
        routePolylineRef.current = null;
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
  }, [ready, visible, facilities, selectedId, origin, language]);

  // ── Origin blip ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ready || !mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    originMarkerRef.current?.remove();
    accuracyCircleRef.current?.remove();

    if (!origin) return;

    const icon = L.divIcon({
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      html: makeOriginHtml(),
    });

    originMarkerRef.current = L.marker([origin.lat, origin.lng], {
      icon,
      zIndexOffset: 200,
      title: bn ? 'আপনার অবস্থান' : 'Your location',
    }).addTo(map);

    if (originAccuracyM && originAccuracyM < 2000) {
      accuracyCircleRef.current = L.circle([origin.lat, origin.lng], {
        radius: originAccuracyM,
        color: '#dc2626',
        fillColor: '#dc2626',
        fillOpacity: 0.06,
        weight: 1.5,
        dashArray: '4 4',
      }).addTo(map);
    }
  }, [ready, origin, originAccuracyM, bn]);

  // ── Show route via ORS ─────────────────────────────────────────────────────
  const showRoute = useCallback(async (facility: MapFacility) => {
    if (!ORS_KEY || !origin || !mapRef.current || !LRef.current) return;
    const L = LRef.current;
    const map = mapRef.current;

    routePolylineRef.current?.remove();
    routePolylineRef.current = null;
    setRouteInfo(null);
    setRouteError(false);
    setRouteLoading(true);

    const result = await fetchRoute(ORS_KEY, origin, { lat: facility.lat, lng: facility.lng });
    setRouteLoading(false);

    if (!result) {
      setRouteError(true);
      return;
    }

    const polyline = L.polyline(result.coords, {
      color: '#145B52',
      weight: 5,
      opacity: 0.85,
    }).addTo(map);

    routePolylineRef.current = polyline;
    setRouteInfo({ distanceM: result.distanceM, durationS: result.durationS });

    // Fit map to route
    map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
  }, [origin]);

  const clearRoute = useCallback(() => {
    routePolylineRef.current?.remove();
    routePolylineRef.current = null;
    setRouteInfo(null);
    setRouteError(false);
  }, []);

  function formatDuration(s: number) {
    const h = Math.floor(s / 3600);
    const m = Math.round((s % 3600) / 60);
    if (h > 0) return bn ? `${h} ঘণ্টা ${m} মিনিট` : `${h}h ${m}m`;
    return bn ? `${m} মিনিট` : `${m} min`;
  }

  function formatDistance(m: number) {
    if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
    return `${Math.round(m)} m`;
  }

  return (
    <div className="rounded-xl border border-[#172724]/15 bg-white overflow-hidden shadow-sm">
      {/* Map canvas */}
      <div
        ref={containerRef}
        className="h-80 sm:h-[26rem] w-full"
        style={{ background: '#f0ede6' }}
      />

      {/* Legend row */}
      <div className="px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#172724]/10 bg-[#F7F5EF]/60">
        <span className="flex items-center gap-1 text-[10px] text-[#172724]/50">
          <span className="w-2 h-2 rounded-full bg-[#dc2626] animate-pulse inline-block" />
          {bn ? 'আপনি' : 'You'}
        </span>
        {[
          { color: STATUS_COLOR.ok, label: bn ? 'টিকা আছে' : 'Vaccine available' },
          { color: STATUS_COLOR.shortage, label: bn ? 'সংকট' : 'Shortage' },
          { color: STATUS_COLOR.unknown, label: bn ? 'অজানা' : 'Unknown' },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1 text-[10px] text-[#172724]/55">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>

      {/* Facility popup panel */}
      {popupFacility && (
        <div className="border-t border-[#172724]/12 bg-white px-4 py-3 space-y-2.5">
          {/* Header row */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: STATUS_COLOR[popupFacility.vaccineStatus ?? 'unknown'] }}>
                <span className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: STATUS_COLOR[popupFacility.vaccineStatus ?? 'unknown'] }} />
                {popupFacility.vaccineStatus === 'ok'
                  ? (bn ? 'টিকা উপলব্ধ' : 'Vaccine available')
                  : popupFacility.vaccineStatus === 'shortage'
                  ? (bn ? '⚠ সংকট রিপোর্ট' : '⚠ Shortage reported')
                  : (bn ? 'স্থিতি অজানা — যাওয়ার আগে ফোন করুন' : 'Status unknown — call ahead')}
              </p>
              <p className="font-bold text-[#172724] leading-snug text-sm">
                {popupFacility.name[language]}
              </p>
              <p className="text-xs text-[#172724]/60 leading-snug">
                {popupFacility.address[language]}
              </p>
              {popupFacility.clinicCounterName && (
                <p className="text-xs text-[#172724]/50">{popupFacility.clinicCounterName}</p>
              )}
              {popupFacility.distanceKm != null && (
                <p className="text-xs text-[#172724]/50 tabular-nums">
                  {popupFacility.distanceKm.toFixed(1)} km {bn ? 'সরলরেখায়' : 'straight-line'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => { setPopupFacility(null); clearRoute(); }}
              aria-label={bn ? 'বন্ধ করুন' : 'Close'}
              className="text-[#172724]/35 hover:text-[#172724] text-xl leading-none flex-shrink-0 mt-0.5"
            >×</button>
          </div>

          {/* Route info */}
          {routeInfo && (
            <div className="flex items-center gap-3 rounded-lg bg-[#E8F4F2] px-3 py-2 text-xs font-semibold text-[#145B52]">
              <span>🗺 {formatDistance(routeInfo.distanceM)}</span>
              <span>·</span>
              <span>🕐 {formatDuration(routeInfo.durationS)}</span>
              <span className="text-[#172724]/40 font-normal">{bn ? 'গাড়িতে' : 'by car'}</span>
              <button type="button" onClick={clearRoute}
                className="ml-auto text-[#145B52]/60 hover:text-[#145B52] text-xs font-semibold">
                {bn ? 'রুট মুছুন' : 'Clear'}
              </button>
            </div>
          )}

          {routeError && (
            <p className="text-xs text-[#92400E] bg-[#FFFBEB] rounded-lg px-3 py-2 border border-[#F59E0B]/30">
              {bn ? 'রুট লোড হয়নি। ইন্টারনেট চেক করুন।' : 'Route unavailable. Check your connection.'}
            </p>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2">
            {ORS_KEY && origin && (
              <button
                type="button"
                disabled={routeLoading}
                onClick={() => void showRoute(popupFacility)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#145B52] px-3 py-2 text-xs font-bold text-white hover:bg-[#0F463F] disabled:opacity-60 transition-colors"
              >
                {routeLoading
                  ? <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  : '🗺'}
                {routeLoading
                  ? (bn ? 'রুট খোঁজা হচ্ছে…' : 'Finding route…')
                  : (bn ? 'ম্যাপে রুট দেখুন' : 'Show route on map')}
              </button>
            )}
            {popupFacility.phone && (
              <a
                href={`tel:${popupFacility.phone}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#145B52] px-3 py-2 text-xs font-bold text-[#145B52] hover:bg-[#145B52]/5 transition-colors"
              >
                📞 {bn ? 'ফোন করুন' : 'Call'}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
