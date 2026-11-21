import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  type MapMouseEvent,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { useEffect, useRef, useState } from 'react';
import type { LatLng, RoadMetric } from '../domain/careSearch';
import { isGoogleMapsQuotaError } from '../domain/navigationUtils';
import type { Language } from '../i18n/translations';
import { UI_COPY } from '../i18n/translations';
import { MapPinIcon } from './Icons';
import {
  InteractiveCoordinatePreview,
  type SpatialFacilityItem,
} from './InteractiveCoordinatePreview';

export interface StreetFacilityItem extends SpatialFacilityItem {
  usedEntrancePin: boolean;
  clinicCounterName?: string;
}

interface FacilityStreetMapProps {
  language: Language;
  online: boolean;
  mapsApiKey: string;
  facilities: StreetFacilityItem[];
  selectedId: string | null;
  origin: LatLng | null;
  allowDropPin?: boolean;
  onSelectFacility: (id: string) => void;
  onPickOriginPin?: (coords: LatLng) => void;
  onRoadMetricsChange?: (metrics: Record<string, RoadMetric>) => void;
}

function MapViewportSync({
  facilities,
  origin,
}: {
  facilities: StreetFacilityItem[];
  origin: LatLng | null;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const lastSignatureRef = useRef<string>('');
  const wasHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!map || !coreLib) return;

    const points: LatLng[] = [
      ...facilities.map((f) => ({ lat: f.lat, lng: f.lng })),
      ...(origin ? [origin] : []),
    ];

    const signature = points
      .map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)
      .join('|');

    const applyBounds = () => {
      const div = map.getDiv();
      if (!div) return;
      const rect = div.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) {
        wasHiddenRef.current = true;
        return;
      }
      wasHiddenRef.current = false;

      if (points.length === 0) {
        map.setCenter({ lat: 23.758, lng: 90.395 });
        map.setZoom(11);
        return;
      }

      if (points.length === 1) {
        map.setCenter(points[0]);
        map.setZoom(14);
        return;
      }

      const bounds = new coreLib.LatLngBounds();
      points.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
    };

    if (signature !== lastSignatureRef.current) {
      lastSignatureRef.current = signature;
      applyBounds();
    }

    const div = map.getDiv();
    if (!div || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      if (
        wasHiddenRef.current &&
        entry.contentRect.width >= 40 &&
        entry.contentRect.height >= 40
      ) {
        applyBounds();
      }
    });
    observer.observe(div);
    return () => observer.disconnect();
  }, [map, coreLib, facilities, origin]);

  return null;
}

interface CachedRouteEntry {
  metric: RoadMetric;
  path?: google.maps.LatLngLiteral[] | google.maps.LatLng[];
  createPolylines?: () => google.maps.Polyline[];
}

function RoutesCalculator({
  origin,
  facilities,
  selectedId,
  onRoadMetricsChange,
}: {
  origin: LatLng | null;
  facilities: StreetFacilityItem[];
  selectedId: string | null;
  onRoadMetricsChange?: (metrics: Record<string, RoadMetric>) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const routeCacheRef = useRef<Record<string, CachedRouteEntry>>({});
  const callbackRef = useRef(onRoadMetricsChange);
  callbackRef.current = onRoadMetricsChange;

  const targetIdsSignature = facilities
    .slice(0, 5)
    .map((f) => f.id)
    .join(',');
  const originSignature = origin
    ? `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}`
    : '';
  const activeTargetId = selectedId ?? facilities[0]?.id ?? '';

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!map || !routesLib || !originSignature || !targetIdsSignature) {
      return;
    }

    let cancelled = false;
    const targets = facilities.slice(0, 5);

    const drawSelectedRoute = (entry: CachedRouteEntry) => {
      if (!map) return;
      let lines: google.maps.Polyline[] = [];
      if (typeof entry.createPolylines === 'function') {
        lines = entry.createPolylines() ?? [];
      }
      if (lines.length === 0 && entry.path && entry.path.length > 1) {
        lines = [
          new google.maps.Polyline({
            path: entry.path,
            geodesic: true,
          }),
        ];
      }
      lines.forEach((poly) => {
        poly.setOptions({
          strokeColor: '#145B52',
          strokeWeight: 5,
          strokeOpacity: 0.9,
        });
        poly.setMap(map);
      });
      polylinesRef.current = lines;
    };

    async function computeAndRender() {
      const nextMetrics: Record<string, RoadMetric> = {};

      for (const facility of targets) {
        if (cancelled) return;
        const cacheKey = `${originSignature}|${facility.id}`;
        const isSelected = facility.id === activeTargetId;
        const cached = routeCacheRef.current[cacheKey];

        if (cached) {
          nextMetrics[facility.id] = cached.metric;
          if (isSelected) {
            drawSelectedRoute(cached);
          }
          continue;
        }

        try {
          const request = {
            origin: { lat: origin!.lat, lng: origin!.lng },
            destination: { lat: facility.lat, lng: facility.lng },
            travelMode: 'DRIVING',
            fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
          };
          const response = await (routesLib!.Route as unknown as {
            computeRoutes: (req: typeof request) => Promise<{
              routes?: Array<{
                distanceMeters?: number;
                durationMillis?: number;
                path?: google.maps.LatLngLiteral[] | google.maps.LatLng[];
                createPolylines?: () => google.maps.Polyline[];
              }>;
            }>;
          }).computeRoutes(request);

          if (cancelled) return;
          const primaryRoute = response?.routes?.[0];
          if (!primaryRoute) continue;

          if (
            typeof primaryRoute.distanceMeters === 'number' &&
            typeof primaryRoute.durationMillis === 'number'
          ) {
            const metric: RoadMetric = {
              distanceKm: Number((primaryRoute.distanceMeters / 1000).toFixed(2)),
              durationMinutes: Math.max(
                1,
                Math.round(primaryRoute.durationMillis / 60000),
              ),
            };
            const entry: CachedRouteEntry = {
              metric,
              path: primaryRoute.path,
              createPolylines: primaryRoute.createPolylines
                ? () => primaryRoute.createPolylines!()
                : undefined,
            };
            routeCacheRef.current[cacheKey] = entry;
            nextMetrics[facility.id] = metric;

            if (isSelected) {
              drawSelectedRoute(entry);
            }
          }
        } catch (err) {
          if (isGoogleMapsQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            return;
          }
        }
      }

      if (!cancelled && Object.keys(nextMetrics).length > 0) {
        callbackRef.current?.(nextMetrics);
      }
    }

    void computeAndRender();

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, originSignature, targetIdsSignature, activeTargetId]);

  return null;
}

function StreetMapCanvas({
  language,
  facilities,
  selectedId,
  origin,
  allowDropPin,
  onSelectFacility,
  onPickOriginPin,
  onRoadMetricsChange,
}: Omit<FacilityStreetMapProps, 'online' | 'mapsApiKey'>) {
  const t = UI_COPY[language];
  const apiStatus = useApiLoadingStatus();
  const [mapLoadFailed, setMapLoadFailed] = useState(false);

  useEffect(() => {
    if (
      apiStatus === APILoadingStatus.FAILED ||
      apiStatus === APILoadingStatus.AUTH_FAILURE
    ) {
      setMapLoadFailed(true);
    }
  }, [apiStatus]);

  if (mapLoadFailed) {
    return (
      <div className="space-y-3">
        <p
          role="status"
          className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-xs sm:text-sm text-[#92400E]"
        >
          {t.mapFallbackUnavailable}
        </p>
        <InteractiveCoordinatePreview
          language={language}
          facilities={facilities}
          selectedId={selectedId}
          origin={origin}
          allowDropPin={allowDropPin}
          onSelectFacility={onSelectFacility}
          onPickOriginPin={onPickOriginPin}
        />
      </div>
    );
  }

  const selectedFacility =
    facilities.find((f) => f.id === selectedId) ?? facilities[0] ?? null;

  const defaultCenter = selectedFacility
    ? { lat: selectedFacility.lat, lng: selectedFacility.lng }
    : origin ?? { lat: 23.758, lng: 90.395 };

  const handleMapClick = (event: MapMouseEvent) => {
    if (!allowDropPin || !onPickOriginPin || !event.detail.latLng) return;
    onPickOriginPin({
      lat: Number(event.detail.latLng.lat.toFixed(5)),
      lng: Number(event.detail.latLng.lng.toFixed(5)),
    });
  };

  return (
    <section
      aria-label={t.mapOverviewTitle}
      className="rounded-xl border border-[#172724]/15 bg-white p-4 space-y-3"
    >
      <div>
        <h2 className="text-base font-bold text-[#172724] flex items-center gap-2">
          <MapPinIcon className="w-4 h-4 text-[#145B52] shrink-0" />
          <span>{t.mapOverviewTitle}</span>
        </h2>
        <p className="text-xs text-[#172724]/75 mt-1 leading-relaxed">
          {t.mapOverviewNote}
        </p>
      </div>

      <div
        data-testid="street-basemap-container"
        className={`h-80 sm:h-96 w-full rounded-lg overflow-hidden border border-[#172724]/15 ${
          allowDropPin ? 'ring-2 ring-[#145B52]/50' : ''
        }`}
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={defaultCenter}
          defaultZoom={12}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={true}
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          <MapViewportSync facilities={facilities} origin={origin} />
          <RoutesCalculator
            origin={origin}
            facilities={facilities}
            selectedId={selectedFacility?.id ?? null}
            onRoadMetricsChange={onRoadMetricsChange}
          />

          {origin && (
            <AdvancedMarker
              position={origin}
              zIndex={30}
              title={language === 'bn' ? 'শুরুর স্থান' : 'Starting point'}
            >
              <div className="flex flex-col items-center">
                <span className="h-4 w-4 rounded-full border-2 border-white bg-[#172724] shadow-md" />
                <span className="mt-0.5 rounded bg-[#172724] px-1.5 py-0.5 text-[10px] font-bold text-[#F7F5EF] whitespace-nowrap shadow">
                  {language === 'bn' ? 'শুরু' : 'Origin'}
                </span>
              </div>
            </AdvancedMarker>
          )}

          {facilities.map((facility, idx) => {
            const isSelected = selectedFacility?.id === facility.id;
            return (
              <AdvancedMarker
                key={facility.id}
                position={{ lat: facility.lat, lng: facility.lng }}
                zIndex={isSelected ? 25 : 15}
                title={facility.name[language]}
                onClick={() => onSelectFacility(facility.id)}
              >
                <button
                  type="button"
                  onClick={() => onSelectFacility(facility.id)}
                  aria-pressed={isSelected}
                  aria-label={`${facility.name[language]} (${facility.district})`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums shadow-md transition-transform ${
                    isSelected
                      ? 'scale-110 border-white bg-[#145B52] text-white'
                      : 'border-[#145B52] bg-white text-[#145B52] hover:bg-[#F7F5EF]'
                  }`}
                >
                  {idx + 1}
                </button>
              </AdvancedMarker>
            );
          })}
        </GoogleMap>
      </div>

      {selectedFacility && (
        <div className="rounded-lg border border-[#145B52]/25 bg-[#F7F5EF] p-3 text-sm space-y-0.5">
          <p className="text-xs font-semibold text-[#145B52]">
            {t.selectedMarkerLabel} ·{' '}
            {selectedFacility.usedEntrancePin
              ? t.entrancePinLabel
              : t.generalPinLabel}
          </p>
          <p className="font-bold text-[#172724]">
            {selectedFacility.name[language]}
          </p>
          <p className="text-xs text-[#172724]/80">
            {selectedFacility.address[language]}
          </p>
          {selectedFacility.clinicCounterName && (
            <p className="text-xs text-[#172724]/85">
              {selectedFacility.clinicCounterName}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function FacilityStreetMap(props: FacilityStreetMapProps) {
  const t = UI_COPY[props.language];
  const hasUsableMap = props.online && Boolean(props.mapsApiKey);

  if (!hasUsableMap) {
    return (
      <div className="space-y-3">
        <p
          role="status"
          className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-xs sm:text-sm text-[#92400E]"
        >
          {!props.online ? t.mapFallbackOffline : t.mapFallbackUnavailable}
        </p>
        <InteractiveCoordinatePreview
          language={props.language}
          facilities={props.facilities}
          selectedId={props.selectedId}
          origin={props.origin}
          allowDropPin={props.allowDropPin}
          onSelectFacility={props.onSelectFacility}
          onPickOriginPin={props.onPickOriginPin}
        />
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={props.mapsApiKey}
      language={props.language}
      region="BD"
      libraries={['routes']}
    >
      <StreetMapCanvas
        language={props.language}
        facilities={props.facilities}
        selectedId={props.selectedId}
        origin={props.origin}
        allowDropPin={props.allowDropPin}
        onSelectFacility={props.onSelectFacility}
        onPickOriginPin={props.onPickOriginPin}
        onRoadMetricsChange={props.onRoadMetricsChange}
      />
    </APIProvider>
  );
}
