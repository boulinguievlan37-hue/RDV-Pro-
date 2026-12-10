import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  ExternalLink,
  Globe2,
  Loader2,
  MapPin,
  Navigation,
  Sparkles,
} from 'lucide-react';
import type { Company, MapsGroundingResponse } from '../types.ts';
import {
  buildGoogleMapsDirectionsUrl,
  getCompanyMapsGrounding,
  haversineKm,
} from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';

let cachedRuntimeKey: string | null = null;

function CompanyMapViewportController({
  lat,
  lng,
}: {
  lat: number;
  lng: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.panTo({ lat, lng });
    }
  }, [map, lat, lng]);

  return null;
}

function formatLocalityCountry(company: Company): string {
  const loc = (company.locality || company.city || '').trim();
  const country = (company.country || '').trim();
  if (loc && country) return `${loc}, ${country}`;
  return loc || country || '';
}

function CompanyPin({ company }: { company: Company }) {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const localityCountry = formatLocalityCountry(company);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: company.latitude, lng: company.longitude }}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={company.name}
      >
        <Pin
          background="#a3eb58"
          glyphColor="#181b18"
          borderColor="#2f6f1d"
          scale={1.15}
        />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={250}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="px-0.5 py-0.5 text-xs">
            <p className="font-bold text-slate-900">{company.name}</p>
            <p className="mt-0.5 text-[11px] text-slate-600">{company.address}</p>
            {localityCountry && (
              <p className="text-[11px] font-medium text-slate-700">{localityCountry}</p>
            )}
            <p className="mt-0.5 font-mono text-[10px] text-[#2f6f1d]">
              {company.openingTime} – {company.closingTime}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function CompanyLocationMap({
  company,
  clientCoords = null,
  showGrounding = true,
  heightClass = 'h-52',
}: {
  company: Company | null;
  clientCoords?: { lat: number; lon: number } | null;
  showGrounding?: boolean;
  heightClass?: string;
}) {
  const { mapsLanguage, regionCode, t } = useAppPreferences();
  const initialLoaderOptsRef = useRef({
    language: mapsLanguage,
    region: regionCode,
  });
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const [apiKey, setApiKey] = useState<string>(cachedRuntimeKey ?? envKey);
  const [keyLoaded, setKeyLoaded] = useState<boolean>(Boolean(cachedRuntimeKey || envKey));

  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingResult, setGroundingResult] = useState<MapsGroundingResponse | null>(null);
  const [groundingError, setGroundingError] = useState<string | null>(null);

  useEffect(() => {
    setGroundingResult(null);
    setGroundingError(null);
  }, [company?.id, company?.latitude, company?.longitude]);

  useEffect(() => {
    if (apiKey) {
      setKeyLoaded(true);
      return;
    }
    let cancelled = false;
    void fetch('/api/maps-config')
      .then((res) => (res.ok ? res.json() : { apiKey: '' }))
      .then((data: { apiKey?: string }) => {
        if (cancelled) return;
        const resolved = (data.apiKey ?? '').trim();
        if (resolved) {
          cachedRuntimeKey = resolved;
          setApiKey(resolved);
        }
        setKeyLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setKeyLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  if (!company) {
    return (
      <div
        className={`flex ${heightClass} w-full items-center justify-center rounded-xl border border-border bg-muted/40 text-xs text-muted-foreground`}
      >
        {t('companyMap.selectCompany')}
      </div>
    );
  }

  const hasValidCoords =
    Number.isFinite(company.latitude) && Number.isFinite(company.longitude);
  const localityCountry = formatLocalityCountry(company);
  const directionsUrl = buildGoogleMapsDirectionsUrl(
    company.latitude,
    company.longitude,
    clientCoords,
  );
  const distanceKm =
    clientCoords && hasValidCoords
      ? haversineKm(clientCoords.lat, clientCoords.lon, company.latitude, company.longitude)
      : company.distanceKm ?? null;

  const handleFetchGrounding = async () => {
    setGroundingLoading(true);
    setGroundingError(null);
    try {
      const data = await getCompanyMapsGrounding({
        companyName: company.name,
        address: company.address,
        locality: company.locality ?? company.city,
        city: company.city,
        country: company.country ?? null,
        latitude: company.latitude,
        longitude: company.longitude,
        languageCode: mapsLanguage,
      });
      setGroundingResult(data);
    } catch (err) {
      setGroundingError(
        err instanceof Error ? err.message : t('prefs.gpsUnavailable'),
      );
    } finally {
      setGroundingLoading(false);
    }
  };

  return (
    <div className="space-y-2.5" data-testid="company-location-panel">
      {/* Structured Location & GPS Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#e1eae0] bg-[#f8faf7] px-3.5 py-2.5 text-xs">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#181b18]">
            <Globe2 size={13} className="shrink-0 text-[#2f6f1d]" aria-hidden="true" />
            <span>{localityCountry || company.city}</span>
            {distanceKm !== null && distanceKm !== undefined && (
              <span className="rounded-full bg-[#edf9df] px-2 py-0.5 font-mono text-[10px] font-bold text-[#2f6f1d] tabular-nums">
                {distanceKm} km
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-[#5f6c60]">{company.address}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-company-directions"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1c1f1d] px-3 text-[11px] font-bold text-white transition-colors hover:bg-[#2c312e]"
          >
            <Navigation size={12} className="text-[#a3eb58]" aria-hidden="true" />
            <span>{t('gps.directions')}</span>
          </a>
        </div>
      </div>

      {/* Interactive Map */}
      {!keyLoaded || !apiKey || !hasValidCoords ? (
        <div
          className={`flex ${heightClass} w-full flex-col justify-between rounded-xl border border-border bg-slate-100 p-4`}
        >
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#1c1f1d] text-[#a3eb58]">
              <MapPin size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{company.name}</p>
              <p className="text-xs text-slate-600">
                {company.address}
                {localityCountry ? ` · ${localityCountry}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs">
            <span className="text-slate-500">
              {keyLoaded
                ? t('companyMap.awaitingGeo')
                : t('companyMap.loadingMap')}
            </span>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#2f6f1d] hover:underline"
            >
              <span>{t('gps.directions')}</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      ) : (
        <div
          className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-border bg-muted`}
          data-testid="company-location-map"
        >
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language={initialLoaderOptsRef.current.language}
            region={initialLoaderOptsRef.current.region}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: company.latitude, lng: company.longitude }}
              defaultZoom={14}
              gestureHandling="cooperative"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={[
                'gmp_git_agentskills_v1',
                'gmp_mcp_codeassist_v1_aistudio',
              ]}
              style={{ width: '100%', height: '100%' }}
            >
              <CompanyMapViewportController
                lat={company.latitude}
                lng={company.longitude}
              />
              <CompanyPin company={company} />
              {clientCoords &&
                Number.isFinite(clientCoords.lat) &&
                Number.isFinite(clientCoords.lon) && (
                  <AdvancedMarker
                    position={{ lat: clientCoords.lat, lng: clientCoords.lon }}
                    title={t('companyMap.yourLocation')}
                  >
                    <Pin
                      background="#1c1f1d"
                      glyphColor="#a3eb58"
                      borderColor="#ffffff"
                      scale={0.95}
                    />
                  </AdvancedMarker>
                )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {/* Google Maps Grounding (gemini-4-hydrogen + googleMaps tool) */}
      {showGrounding && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void handleFetchGrounding()}
              disabled={groundingLoading}
              data-testid="button-company-maps-grounding"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3 text-[11px] font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4] disabled:opacity-55"
            >
              {groundingLoading ? (
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles size={12} aria-hidden="true" />
              )}
              <span>
                {groundingResult
                  ? t('gps.refreshLandmarks')
                  : t('gps.aiLandmarks')}
              </span>
            </button>
          </div>

          {groundingError && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              {groundingError}
            </p>
          )}

          {groundingResult && (
            <div
              data-testid="panel-company-maps-grounding"
              className="rounded-2xl border border-[#cbe8a6] bg-[#edf9df]/70 p-3.5 text-xs text-[#181b18]"
            >
              <p className="font-bold text-[#2f6f1d]">
                Google Maps
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-[#253123]">
                {groundingResult.text}
              </p>

              {groundingResult.sources.length > 0 && (
                <div className="mt-2.5 space-y-1.5 border-t border-[#cbe8a6] pt-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#2f6f1d]">
                    Google Maps
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {groundingResult.sources.map((src, idx) => (
                      <a
                        key={`${src.uri}-${idx}`}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-[#cbe8a6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2f6f1d] hover:bg-[#edf9df]"
                      >
                        <span>{src.title}</span>
                        <ExternalLink size={10} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                  {groundingResult.sources.some(
                    (s) => s.reviewSnippets && s.reviewSnippets.length > 0,
                  ) && (
                    <ul className="mt-1.5 space-y-1 text-[11px] text-[#5f6c60]">
                      {groundingResult.sources.flatMap((src, sIdx) =>
                        (src.reviewSnippets ?? []).map((snippet, rIdx) => (
                          <li key={`snip-${sIdx}-${rIdx}`} className="italic">
                            « {snippet} »
                          </li>
                        )),
                      )}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
