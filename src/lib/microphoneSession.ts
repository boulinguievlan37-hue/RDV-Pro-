const STORAGE_KEY_MIC_ACTIVATED = 'rdvpro_mic_activated_v1';

let sharedMicStream: MediaStream | null = null;
let inFlightRequest: Promise<MediaStream> | null = null;

export type MicrophoneActivationState = 'idle' | 'active' | 'denied' | 'unsupported';

export function hasLiveAudioTrack(stream: MediaStream | null): boolean {
  if (!stream) return false;
  return stream.getAudioTracks().some((track) => track.readyState === 'live');
}

export function isMicrophoneActivatedInSession(): boolean {
  return hasLiveAudioTrack(sharedMicStream);
}

export function loadMicrophoneActivatedHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY_MIC_ACTIVATED) === 'granted';
  } catch {
    return false;
  }
}

function saveMicrophoneActivatedHint(granted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (granted) {
      localStorage.setItem(STORAGE_KEY_MIC_ACTIVATED, 'granted');
    } else {
      localStorage.removeItem(STORAGE_KEY_MIC_ACTIVATED);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function queryMicrophonePermissionState(): Promise<
  'granted' | 'denied' | 'prompt' | 'unknown'
> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    return status.state;
  } catch {
    return 'unknown';
  }
}

/**
 * Acquires the user's microphone at most once and reuses the live MediaStream
 * across subsequent recordings so the permission prompt is never repeated.
 */
export async function acquireMicrophoneStreamOnce(): Promise<MediaStream> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    throw new Error('L’enregistrement audio n’est pas supporté par ce navigateur.');
  }

  if (hasLiveAudioTrack(sharedMicStream) && sharedMicStream) {
    for (const track of sharedMicStream.getAudioTracks()) {
      track.enabled = true;
    }
    return sharedMicStream;
  }

  if (inFlightRequest) {
    return inFlightRequest;
  }

  inFlightRequest = navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
      sharedMicStream = stream;
      saveMicrophoneActivatedHint(true);
      for (const track of stream.getAudioTracks()) {
        track.enabled = true;
        track.onended = () => {
          if (!hasLiveAudioTrack(sharedMicStream)) {
            sharedMicStream = null;
          }
        };
      }
      return stream;
    })
    .catch((err) => {
      saveMicrophoneActivatedHint(false);
      throw err;
    })
    .finally(() => {
      inFlightRequest = null;
    });

  return inFlightRequest;
}

/**
 * Mutes/pauses audio capture between recordings while keeping the authorized
 * MediaStream alive so the browser does not re-prompt for microphone access.
 */
export function pauseMicrophoneStream(): void {
  if (!sharedMicStream) return;
  for (const track of sharedMicStream.getAudioTracks()) {
    track.enabled = false;
  }
}

/**
 * Explicitly stops and releases the shared microphone stream if the user turns it off.
 */
export function releaseMicrophoneStream(): void {
  if (sharedMicStream) {
    for (const track of sharedMicStream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore track stop errors
      }
    }
    sharedMicStream = null;
  }
  saveMicrophoneActivatedHint(false);
}
