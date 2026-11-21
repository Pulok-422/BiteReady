import type { Language } from '../i18n/translations';
import { UI_COPY } from '../i18n/translations';
import { MapPinIcon } from './Icons';

export interface SpatialFacilityItem {
  id: string;
  name: Record<Language, string>;
  address: Record<Language, string>;
  district: string;
  lat: number;
  lng: number;
}

interface InteractiveCoordinatePreviewProps {
  language: Language;
  facilities: SpatialFacilityItem[];
  selectedId: string | null;
  origin: { lat: number; lng: number } | null;
  allowDropPin?: boolean;
  onSelectFacility: (id: string) => void;
  onPickOriginPin?: (coords: { lat: number; lng: number }) => void;
}

export function InteractiveCoordinatePreview({
  language,
  facilities,
  selectedId,
  origin,
  allowDropPin = false,
  onSelectFacility,
  onPickOriginPin,
}: InteractiveCoordinatePreviewProps) {
  const t = UI_COPY[language];
  const points = [
    ...facilities.map((f) => ({ lat: f.lat, lng: f.lng })),
    ...(origin ? [origin] : []),
  ];

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = lats.length ? Math.min(...lats) : 23.68;
  const maxLat = lats.length ? Math.max(...lats) : 23.89;
  const minLng = lngs.length ? Math.min(...lngs) : 90.34;
  const maxLng = lngs.length ? Math.max(...lngs) : 90.46;

  const latSpan = Math.max(maxLat - minLat, 0.08);
  const lngSpan = Math.max(maxLng - minLng, 0.08);

  const project = (lat: number, lng: number) => {
    const x = 14 + ((lng - minLng) / lngSpan) * 72;
    const y = 84 - ((lat - minLat) / latSpan) * 68;
    return { x, y };
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!allowDropPin || !onPickOriginPin) return;
    if ((event.target as HTMLElement).closest('button')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const relX = ((event.clientX - rect.left) / rect.width) * 100;
    const relY = ((event.clientY - rect.top) / rect.height) * 100;
    const lng = minLng + ((relX - 14) / 72) * lngSpan;
    const lat = minLat + ((84 - relY) / 68) * latSpan;
    onPickOriginPin({
      lat: Number(Math.max(-90, Math.min(90, lat)).toFixed(5)),
      lng: Number(Math.max(-180, Math.min(180, lng)).toFixed(5)),
    });
  };

  const selectedFacility =
    facilities.find((f) => f.id === selectedId) ?? facilities[0] ?? null;

  return (
    <section
      aria-label={t.mapOverviewTitle}
      className="rounded-xl border border-[#172724]/15 bg-white p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#172724] flex items-center gap-2">
            <MapPinIcon className="w-4 h-4 text-[#145B52] shrink-0" />
            <span>{t.mapOverviewTitle}</span>
          </h2>
          <p className="text-xs text-[#172724]/75 mt-1 leading-relaxed">
            {t.mapOverviewNote}
          </p>
        </div>
      </div>

      {facilities.length === 0 && !allowDropPin ? (
        <div className="rounded-lg border border-dashed border-[#172724]/20 bg-[#F7F5EF] p-6 text-center text-sm text-[#172724]/80">
          {t.mapEmptyFallback}
        </div>
      ) : (
        <div
          onClick={handleCanvasClick}
          className={`relative h-72 w-full rounded-lg border border-[#172724]/15 bg-[#F2EFE6] overflow-hidden ${
            allowDropPin ? 'cursor-crosshair ring-1 ring-[#145B52]/40' : ''
          }`}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full pointer-events-none"
            aria-hidden="true"
          >
            <line x1="0" y1="25" x2="100" y2="25" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
            <line x1="0" y1="75" x2="100" y2="75" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
            <line x1="25" y1="0" x2="25" y2="100" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
            <line x1="50" y1="0" x2="50" y2="100" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
            <line x1="75" y1="0" x2="75" y2="100" stroke="#172724" strokeOpacity="0.06" strokeWidth="0.4" />
          </svg>

          {origin && (() => {
            const pos = project(origin.lat, origin.lng);
            return (
              <div
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none z-20"
              >
                <span className="h-4 w-4 rounded-full border-2 border-white bg-[#172724] shadow-sm" />
                <span className="mt-1 rounded bg-[#172724] px-1.5 py-0.5 text-[11px] font-semibold text-[#F7F5EF] whitespace-nowrap">
                  {language === 'bn' ? 'শুরুর স্থান' : 'Starting point'}
                </span>
              </div>
            );
          })()}

          {facilities.map((facility, idx) => {
            const pos = project(facility.lat, facility.lng);
            const isSelected = selectedFacility?.id === facility.id;
            return (
              <button
                key={facility.id}
                type="button"
                onClick={() => onSelectFacility(facility.id)}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                aria-pressed={isSelected}
                aria-label={`${facility.name[language]} (${facility.district})`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#145B52] ${
                  isSelected ? 'z-20' : 'z-10'
                }`}
              >
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums transition-transform ${
                    isSelected
                      ? 'scale-110 border-white bg-[#145B52] text-white shadow-md'
                      : 'border-[#145B52] bg-white text-[#145B52] hover:bg-[#145B52]/10'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selectedFacility && (
        <div className="rounded-lg border border-[#145B52]/25 bg-[#F7F5EF] p-3 text-sm">
          <p className="text-xs font-semibold text-[#145B52]">
            {t.selectedMarkerLabel}
          </p>
          <p className="font-bold text-[#172724] mt-0.5">
            {selectedFacility.name[language]}
          </p>
          <p className="text-xs text-[#172724]/80 mt-0.5">
            {selectedFacility.address[language]}
          </p>
        </div>
      )}
    </section>
  );
}
