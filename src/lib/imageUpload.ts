export const MAX_IMAGE_DATA_URL_LENGTH = 70000;
export const TARGET_IMAGE_DATA_URL_LENGTH = 62000;
export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 Mo

const DATA_URL_IMAGE_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const HTTPS_URL_RE = /^https:\/\/[^\s]+$/;

export function isValidAvatarImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length < 1 || value.length > MAX_IMAGE_DATA_URL_LENGTH) return false;
  return DATA_URL_IMAGE_RE.test(value) || HTTPS_URL_RE.test(value);
}

export function sanitizeAvatarImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return isValidAvatarImageUrl(trimmed) ? trimmed : null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Impossible de lire le fichier image.'));
      }
    };
    reader.onerror = () => reject(new Error('Lecture du fichier image échouée.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format d’image non pris en charge par le navigateur.'));
    img.src = src;
  });
}

export async function compressImageFileToDataUrl(
  file: File,
  options?: {
    maxDimension?: number;
    targetLength?: number;
  },
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image (PNG, JPG ou WebP).');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('L’image dépasse 15 Mo. Veuillez choisir un fichier plus léger.');
  }

  const maxDim = options?.maxDimension ?? 256;
  const targetLen = options?.targetLength ?? TARGET_IMAGE_DATA_URL_LENGTH;

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (!srcWidth || !srcHeight) {
    throw new Error('Dimensions de l’image invalides.');
  }

  const dimensionSteps = [maxDim, Math.round(maxDim * 0.75), 144, 112];
  const qualitySteps = [0.85, 0.72, 0.58, 0.45];

  for (const dim of dimensionSteps) {
    const scale = Math.min(1, dim / Math.max(srcWidth, srcHeight));
    const width = Math.max(1, Math.round(srcWidth * scale));
    const height = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Traitement graphique indisponible dans ce navigateur.');
    }

    // Crisp white backdrop so transparent PNG logos look clean on all surfaces
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualitySteps) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      if (candidate.length <= targetLen && isValidAvatarImageUrl(candidate)) {
        return candidate;
      }
    }
  }

  throw new Error('Impossible de compresser suffisamment cette image. Essayez une autre image.');
}
