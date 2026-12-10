export type GeolocationPermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported'
  | 'unknown';

export interface DeviceGeoCoords {
  lat: number;
  lon: number;
  accuracy?: number;
  updatedAtIso?: string;
}

export interface GeolocationAttemptResult {
  ok: boolean;
  coords: DeviceGeoCoords | null;
  permission: GeolocationPermissionState;
  errorCode?: 'permission_denied' | 'position_unavailable' | 'timeout' | 'unsupported';
}

const STORAGE_KEY_GEO_COORDS = 'rdvpro_client_gps_coords_v1';
const STORAGE_KEY_GEO_DISMISSED = 'rdvpro_client_gps_prompt_dismissed_v1';

let promptedInSession = false;
let inFlightGeoRequest: Promise<GeolocationAttemptResult> | null = null;

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

export function isGeolocationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.geolocation) &&
    typeof navigator.geolocation.getCurrentPosition === 'function'
  );
}

export function loadSavedClientCoords(): DeviceGeoCoords | null {
  const storage = getSafeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY_GEO_COORDS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DeviceGeoCoords>;
    if (
      typeof parsed.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      parsed.lat >= -90 &&
      parsed.lat <= 90 &&
      typeof parsed.lon === 'number' &&
      Number.isFinite(parsed.lon) &&
      parsed.lon >= -180 &&
      parsed.lon <= 180
    ) {
      return {
        lat: parsed.lat,
        lon: parsed.lon,
        accuracy: typeof parsed.accuracy === 'number' ? parsed.accuracy : undefined,
        updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export const GPS_UPDATED_EVENT = 'rdvpro-gps-updated';

export function saveClientCoords(coords: DeviceGeoCoords): void {
  const storage = getSafeStorage();
  const payload: DeviceGeoCoords = {
    lat: Number(coords.lat.toFixed(6)),
    lon: Number(coords.lon.toFixed(6)),
    accuracy: coords.accuracy,
    updatedAtIso: coords.updatedAtIso ?? new Date().toISOString(),
  };
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY_GEO_COORDS, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent<DeviceGeoCoords>(GPS_UPDATED_EVENT, { detail: payload }));
    } catch {
      // Ignore CustomEvent issues in restricted runtimes
    }
  }
}

export function isGeolocationPromptDismissed(): boolean {
  const storage = getSafeStorage();
  if (!storage) return false;
  try {
    return storage.getItem(STORAGE_KEY_GEO_DISMISSED) === '1';
  } catch {
    return false;
  }
}

export function dismissGeolocationPrompt(): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY_GEO_DISMISSED, '1');
  } catch {
    // Ignore storage errors
  }
}

export function clearGeolocationPromptDismissal(): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY_GEO_DISMISSED);
  } catch {
    // Ignore storage errors
  }
}

export async function queryGeolocationPermissionState(): Promise<GeolocationPermissionState> {
  if (!isGeolocationSupported()) {
    return 'unsupported';
  }
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'geolocation' as PermissionName,
    });
    return status.state;
  } catch {
    return 'unknown';
  }
}

function attemptGetCurrentPosition(
  posOptions: PositionOptions,
): Promise<GeolocationAttemptResult> {
  return new Promise<GeolocationAttemptResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: DeviceGeoCoords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : undefined,
          updatedAtIso: new Date().toISOString(),
        };
        saveClientCoords(coords);
        clearGeolocationPromptDismissal();
        resolve({
          ok: true,
          coords,
          permission: 'granted',
        });
      },
      (err) => {
        const denied = err.code === 1;
        const timedOut = err.code === 3;
        resolve({
          ok: false,
          coords: null,
          permission: denied ? 'denied' : 'prompt',
          errorCode: denied
            ? 'permission_denied'
            : timedOut
              ? 'timeout'
              : 'position_unavailable',
        });
      },
      posOptions,
    );
  });
}

export function requestDeviceGeolocation(
  options: PositionOptions = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
): Promise<GeolocationAttemptResult> {
  if (!isGeolocationSupported()) {
    return Promise.resolve({
      ok: false,
      coords: null,
      permission: 'unsupported',
      errorCode: 'unsupported',
    });
  }

  if (inFlightGeoRequest) {
    return inFlightGeoRequest;
  }

  promptedInSession = true;
  inFlightGeoRequest = (async () => {
    const first = await attemptGetCurrentPosition(options);
    if (
      first.ok ||
      first.errorCode === 'permission_denied' ||
      options.enableHighAccuracy === false
    ) {
      return first;
    }

    // Fallback to faster network/Wi-Fi geolocation when high-accuracy GPS times out or is unavailable
    const fallback = await attemptGetCurrentPosition({
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 300000,
    });
    return fallback.ok ? fallback : first;
  })().finally(() => {
    inFlightGeoRequest = null;
  });

  return inFlightGeoRequest;
}

/**
 * Automatically triggers the browser geolocation permission prompt at most once
 * per session when the permission has not been denied or dismissed by the user.
 */
export async function requestDeviceGeolocationOnce(
  options?: PositionOptions,
): Promise<GeolocationAttemptResult> {
  if (!isGeolocationSupported()) {
    return {
      ok: false,
      coords: null,
      permission: 'unsupported',
      errorCode: 'unsupported',
    };
  }

  const permState = await queryGeolocationPermissionState();
  if (permState === 'denied') {
    return {
      ok: false,
      coords: null,
      permission: 'denied',
      errorCode: 'permission_denied',
    };
  }

  if (permState === 'granted') {
    return requestDeviceGeolocation(options);
  }

  if (promptedInSession || isGeolocationPromptDismissed()) {
    return {
      ok: false,
      coords: loadSavedClientCoords(),
      permission: permState,
    };
  }

  return requestDeviceGeolocation(options);
}

export function resetGeolocationSessionGuardForTests(): void {
  promptedInSession = false;
  inFlightGeoRequest = null;
}
