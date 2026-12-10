import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { geocodeLocation } from '../lib/api.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import { requestDeviceGeolocation } from '../lib/geolocationPermission.ts';
import {
  INTERNATIONAL_COUNTRIES,
  resolveCountryPreset,
  type InternationalCountryPreset,
} from '../lib/i18n.ts';
import { CountrySelect } from './CountrySelect.tsx';

let cachedPickerMapsKey: string | null = null;

export interface CompanyLocationDraft {
  country: string;
  locality: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
}

function PickerViewportSync({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.panTo({ lat, lng });
    }
  }, [map, lat, lng]);

  return null;
}

export function CompanyGeolocationPicker({
  value,
  onChange,
  onCountryPresetSelect,
  testIdPrefix = 'company-geo',
  compact = false,
}: {
  value: CompanyLocationDraft;
  onChange: (next: CompanyLocationDraft) => void;
  onCountryPresetSelect?: (preset: InternationalCountryPreset) => void;
  testIdPrefix?: string;
  compact?: boolean;
}) {
  const { mapsLanguage, regionCode, t, countryPreset, syncCountryFromName } =
    useAppPreferences();
  const initialLoaderOptsRef = useRef({
    language: mapsLanguage,
    region: regionCode,
  });
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const [apiKey, setApiKey] = useState<string>(cachedPickerMapsKey ?? envKey);
  const [keyLoaded, setKeyLoaded] = useState<boolean>(
    Boolean(cachedPickerMapsKey || envKey),
  );
  const [locatingGps, setLocatingGps] = useState(false);
  const [geocodingAddr, setGeocodingAddr] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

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
          cachedPickerMapsKey = resolved;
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

  const safeLat =
    Number.isFinite(value.latitude) && value.latitude >= -90 && value.latitude <= 90
      ? value.latitude
      : countryPreset.defaultLat;
  const safeLng =
    Number.isFinite(value.longitude) && value.longitude >= -180 && value.longitude <= 180
      ? value.longitude
      : countryPreset.defaultLng;

  const updateCoordinates = async (
    nextLat: number,
    nextLng: number,
    reverseFill = false,
  ) => {
    const roundedLat = Number(nextLat.toFixed(6));
    const roundedLng = Number(nextLng.toFixed(6));
    const currentBeforeAsync = latestValueRef.current;
    onChange({
      ...currentBeforeAsync,
      latitude: roundedLat,
      longitude: roundedLng,
    });

    if (!reverseFill) {
      setGeoStatus(t('settings.saved'));
      return;
    }

    try {
      const rev = await geocodeLocation({
        mode: 'reverse',
        latitude: roundedLat,
        longitude: roundedLng,
        languageCode: mapsLanguage,
      });
      const currentAfterAsync = latestValueRef.current;
      const detectedCountry = rev.country || currentAfterAsync.country;
      onChange({
        country: detectedCountry,
        locality: rev.locality || currentAfterAsync.locality || rev.city || currentAfterAsync.city,
        city: rev.city || currentAfterAsync.city || rev.locality || currentAfterAsync.locality,
        address: rev.formattedAddress || currentAfterAsync.address,
        latitude: Number(rev.latitude.toFixed(6)),
        longitude: Number(rev.longitude.toFixed(6)),
      });
      if (detectedCountry) {
        const synced = syncCountryFromName(detectedCountry);
        if (synced) onCountryPresetSelect?.(synced);
      }
      setGeoStatus(
        `${rev.locality || rev.city}${rev.country ? `, ${rev.country}` : ''}`.trim() ||
          t('settings.saved'),
      );
    } catch {
      setGeoStatus(t('settings.saved'));
    }
  };

  const handleUseCurrentGps = async () => {
    setGeoError(null);
    setGeoStatus(null);
    setLocatingGps(true);
    const result = await requestDeviceGeolocation();
    if (result.ok && result.coords) {
      try {
        await updateCoordinates(result.coords.lat, result.coords.lon, true);
      } finally {
        setLocatingGps(false);
      }
      return;
    }
    setLocatingGps(false);
    if (result.errorCode === 'unsupported') {
      setGeoError(t('prefs.gpsUnsupported'));
    } else if (result.errorCode === 'permission_denied') {
      setGeoError(t('prefs.gpsDeniedHelp'));
    } else if (result.errorCode === 'timeout') {
      setGeoError(t('prefs.gpsTimeout'));
    } else {
      setGeoError(t('prefs.gpsUnavailable'));
    }
  };

  const handleForwardGeocode = async () => {
    const current = latestValueRef.current;
    setGeoError(null);
    setGeoStatus(null);
    setGeocodingAddr(true);
    try {
      const result = await geocodeLocation({
        mode: 'forward',
        address: current.address,
        locality: current.locality,
        city: current.city,
        country: current.country,
        languageCode: mapsLanguage,
      });
      const resolvedCountry = current.country.trim() || result.country;
      onChange({
        country: resolvedCountry,
        locality: current.locality.trim() || result.locality || result.city,
        city: current.city.trim() || result.city || result.locality,
        address: current.address.trim() || result.formattedAddress,
        latitude: Number(result.latitude.toFixed(6)),
        longitude: Number(result.longitude.toFixed(6)),
      });
      if (resolvedCountry) {
        const synced = syncCountryFromName(resolvedCountry);
        if (synced) onCountryPresetSelect?.(synced);
      }
      setGeoStatus(
        `${current.locality.trim() || result.locality || result.city}${resolvedCountry ? `, ${resolvedCountry}` : ''}`.trim() ||
          t('settings.saved'),
      );
    } catch (err) {
      setGeoError(
        err instanceof Error ? err.message : t('prefs.gpsUnavailable'),
      );
    } finally {
      setGeocodingAddr(false);
    }
  };

  const handleCountryInputChange = (nextCountry: string) => {
    setGeoError(null);
    const matched = resolveCountryPreset(nextCountry);
    const isUsingDefaultCountryCoords = INTERNATIONAL_COUNTRIES.some(
      (c) =>
        Math.abs(c.defaultLat - safeLat) < 0.002 &&
        Math.abs(c.defaultLng - safeLng) < 0.002,
    );

    if (matched) {
      syncCountryFromName(matched.code);
      onCountryPresetSelect?.(matched);
    }

    onChange({
      ...value,
      country: nextCountry,
      ...(matched && isUsingDefaultCountryCoords
        ? {
            latitude: matched.defaultLat,
            longitude: matched.defaultLng,
          }
        : {}),
    });
  };

  return (
    <div
      className="space-y-3 rounded-2xl border border-border bg-muted/35 p-3.5 sm:p-4"
      data-testid={`${testIdPrefix}-container`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-[#a3eb58] text-[#181b18]">
            <MapPin size={14} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-foreground">
              {t('gps.pickerTitle')}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t('gps.pickerSubtitle')}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-foreground">
          {t('gps.countryField')}
          <div className="mt-1">
            <CountrySelect
              required
              value={value.country}
              testId={`${testIdPrefix}-country`}
              className="h-10.5 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm font-normal text-foreground outline-none focus:border-[#2f6f1d]"
              onChange={(nextCountry) => handleCountryInputChange(nextCountry)}
            />
          </div>
        </label>

        <label className="block text-xs font-semibold text-foreground">
          {t('gps.localityField')}
          <div className="relative mt-1">
            <MapPin
              size={14}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={value.locality}
              onChange={(e) => {
                setGeoError(null);
                const nextLocality = e.target.value;
                onChange({
                  ...value,
                  locality: nextLocality,
                  city: nextLocality,
                });
              }}
              placeholder={`${countryPreset.defaultCity}…`}
              data-testid={`${testIdPrefix}-locality`}
              className="h-10.5 w-full rounded-xl border border-border bg-background ps-9 pe-3 text-sm font-normal text-foreground outline-none focus:border-[#2f6f1d]"
            />
          </div>
        </label>
      </div>

      <label className="block text-xs font-semibold text-foreground">
        {t('gps.addressField')}
        <input
          type="text"
          required
          minLength={3}
          maxLength={200}
          value={value.address}
          onChange={(e) => {
            setGeoError(null);
            onChange({ ...value, address: e.target.value });
          }}
          placeholder="12 Avenue Centrale / Downtown"
          data-testid={`${testIdPrefix}-address`}
          className="mt-1 h-10.5 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal text-foreground outline-none focus:border-[#2f6f1d]"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleUseCurrentGps()}
          disabled={locatingGps || geocodingAddr}
          data-testid={`${testIdPrefix}-btn-gps`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1c1f1d] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#2c312e] disabled:opacity-55"
        >
          {locatingGps ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair size={13} className="text-[#a3eb58]" aria-hidden="true" />
          )}
          <span>{locatingGps ? t('prefs.gpsLocating') : t('gps.useCurrentGps')}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleForwardGeocode()}
          disabled={geocodingAddr || locatingGps}
          data-testid={`${testIdPrefix}-btn-geocode`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#cbe8a6] bg-[#edf9df] px-3.5 text-xs font-bold text-[#2f6f1d] transition-colors hover:bg-[#dff4c4] disabled:opacity-55"
        >
          {geocodingAddr ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : (
            <Search size={13} aria-hidden="true" />
          )}
          <span>{t('gps.locateAddress')}</span>
        </button>
      </div>

      {/* Interactive Google Map pin picker */}
      {keyLoaded && apiKey ? (
        <div
          className={`relative ${compact ? 'h-40' : 'h-48'} w-full overflow-hidden rounded-xl border border-border bg-muted`}
          data-testid={`${testIdPrefix}-map`}
        >
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language={initialLoaderOptsRef.current.language}
            region={initialLoaderOptsRef.current.region}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: safeLat, lng: safeLng }}
              defaultZoom={15}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={[
                'gmp_git_agentskills_v1',
                'gmp_mcp_codeassist_v1_aistudio',
              ]}
              onClick={(event) => {
                const latLng = event.detail?.latLng;
                if (latLng) {
                  setGeoError(null);
                  void updateCoordinates(latLng.lat, latLng.lng, true);
                }
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <PickerViewportSync lat={safeLat} lng={safeLng} />
              <AdvancedMarker
                position={{ lat: safeLat, lng: safeLng }}
                draggable
                title={t('gps.pickerHint')}
                onDragEnd={(event) => {
                  const pos = event.latLng;
                  if (pos) {
                    setGeoError(null);
                    void updateCoordinates(pos.lat(), pos.lng(), true);
                  }
                }}
              >
                <Pin
                  background="#a3eb58"
                  glyphColor="#181b18"
                  borderColor="#2f6f1d"
                  scale={1.15}
                />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>
          <div className="pointer-events-none absolute bottom-2 start-2 rounded-full bg-card/95 px-2.5 py-1 text-[10px] font-semibold text-foreground shadow-xs">
            {t('gps.pickerHint')}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Navigation size={13} className="text-[#2f6f1d]" aria-hidden="true" />
            <span>
              {keyLoaded
                ? value.locality || value.city || countryPreset.defaultCity
                : t('prefs.gpsLocating')}
            </span>
          </span>
        </div>
      )}

      {geoStatus && (
        <p className="rounded-lg border border-[#cbe8a6] bg-[#edf9df] px-3 py-1.5 text-[11px] font-medium text-[#2f6f1d]">
          {geoStatus}
        </p>
      )}
      {geoError && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
          {geoError}
        </p>
      )}
    </div>
  );
}
