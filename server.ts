import 'dotenv/config';
import { createServer as createHttpServer } from 'node:http';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AppointmentAnalysis,
  AvailabilityAnalysis,
  CompanyMatchRecommendation,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);

function getAiClient(apiVersion?: string): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timeout after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
] as const;

async function generateWithFallback(
  callModel: (modelName: string) => Promise<string>,
  models: readonly string[] = GEMINI_FALLBACK_MODELS,
): Promise<string> {
  let lastError: unknown;
  let lastRetryableError: unknown;

  for (const modelName of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await callModel(modelName);
      } catch (err: unknown) {
        lastError = err;
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        const isModelUnavailable =
          msg.includes('404') ||
          msg.includes('not_found') ||
          msg.includes('no longer available');
        if (isModelUnavailable) {
          break;
        }
        const isQuotaExhausted =
          msg.includes('429') || msg.includes('resource_exhausted');
        if (isQuotaExhausted) {
          lastRetryableError = err;
          break;
        }
        const isRetryable =
          msg.includes('503') ||
          msg.includes('502') ||
          msg.includes('504') ||
          msg.includes('unavailable') ||
          msg.includes('timeout') ||
          msg.includes('high demand') ||
          msg.includes('réponse vide') ||
          msg.includes('empty') ||
          msg.includes('fetch failed') ||
          msg.includes('econnreset');

        if (!isRetryable) {
          throw err;
        }
        lastRetryableError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 900));
        }
      }
    }
  }

  throw lastRetryableError ?? lastError ?? new Error('Service Gemini temporairement saturé.');
}

async function generateGeminiJsonWithRetry(
  ai: GoogleGenAI,
  contents: string,
  responseSchema: Record<string, unknown>,
): Promise<string> {
  return generateWithFallback(async (modelName) => {
    const isGemini3Or4 =
      modelName.startsWith('gemini-3') || modelName.startsWith('gemini-4');
    const response = await withTimeout(
      ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          ...(isGemini3Or4
            ? {
                thinkingConfig: {
                  thinkingLevel: modelName.includes('flash-lite')
                    ? ThinkingLevel.MINIMAL
                    : ThinkingLevel.LOW,
                },
              }
            : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
      22000,
      modelName,
    );
    const text = (response.text ?? '').trim();
    if (!text) {
      throw new Error(`Réponse vide du modèle ${modelName}`);
    }
    return text;
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(getAiClient()),
    });
  });

  app.get('/api/maps-config', (_req: Request, res: Response) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.GOOGLE_MAPS_API_KEY?.trim() ||
      '';
    res.json({
      apiKey: apiKey === 'MY_GOOGLE_MAPS_API_KEY' ? '' : apiKey,
    });
  });

  const resolveMapsLanguageCode = (lang?: string): string => {
    const normalized = String(lang ?? '').trim().toLowerCase();
    if (normalized.startsWith('en')) return 'en';
    if (normalized.startsWith('ar')) return 'ar';
    if (normalized.startsWith('zh')) return 'zh-CN';
    if (normalized.startsWith('es')) return 'es';
    return 'fr';
  };

  const resolveAiLanguageLabel = (lang?: string): string => {
    const code = resolveMapsLanguageCode(lang);
    if (code === 'en') return 'English';
    if (code === 'ar') return 'Arabic';
    if (code === 'zh-CN') return 'Simplified Mandarin Chinese';
    if (code === 'es') return 'Spanish';
    return 'French';
  };

  app.post('/api/maps/geocode', async (req: Request, res: Response) => {
    const body = req.body as {
      mode?: 'forward' | 'reverse';
      address?: string;
      locality?: string;
      city?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
      languageCode?: string;
    };

    const apiKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
      '';

    if (!apiKey || apiKey === 'MY_GOOGLE_MAPS_API_KEY') {
      res.status(503).json({
        error: 'Clé Google Maps manquante côté serveur pour le géocodage.',
      });
      return;
    }

    const hasCoords =
      typeof body.latitude === 'number' &&
      typeof body.longitude === 'number' &&
      Number.isFinite(body.latitude) &&
      Number.isFinite(body.longitude);

    const mode: 'forward' | 'reverse' =
      body.mode === 'reverse' || (body.mode !== 'forward' && hasCoords)
        ? 'reverse'
        : 'forward';
    const langCode = resolveMapsLanguageCode(body.languageCode);

    const extractComponent = (
      components: Array<{
        longText?: string;
        long_name?: string;
        types?: string[];
      }>,
      targetTypes: string[],
    ): string => {
      for (const t of targetTypes) {
        const match = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
        const text = (match?.longText ?? match?.long_name ?? '').trim();
        if (text) return text;
      }
      return '';
    };

    try {
      if (mode === 'reverse') {
        const lat = Number(body.latitude);
        const lng = Number(body.longitude);
        if (
          body.latitude === undefined ||
          body.latitude === null ||
          body.longitude === undefined ||
          body.longitude === null ||
          !Number.isFinite(lat) ||
          lat < -90 ||
          lat > 90 ||
          !Number.isFinite(lng) ||
          lng < -180 ||
          lng > 180
        ) {
          res.status(400).json({
            error: 'Fournissez une adresse ou des coordonnées valides (latitude et longitude).',
          });
          return;
        }

        const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
        v4Url.searchParams.set('location.latitude', String(lat));
        v4Url.searchParams.set('location.longitude', String(lng));
        v4Url.searchParams.set('languageCode', langCode);

        const v4Res = await fetch(v4Url.toString(), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask':
              'results.placeId,results.location,results.formattedAddress,results.addressComponents,results.postalAddress',
            'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
          },
        });

        if (v4Res.status === 429) {
          res.status(429).json({
            error: 'Quota Google Maps Geocoding temporairement atteint. Réessayez dans quelques instants.',
          });
          return;
        }

        if (v4Res.ok) {
          const data = (await v4Res.json()) as {
            results?: Array<{
              placeId?: string;
              formattedAddress?: string;
              location?: { latitude?: number; longitude?: number };
              postalAddress?: { locality?: string; regionCode?: string };
              addressComponents?: Array<{ longText?: string; types?: string[] }>;
            }>;
          };
          const first = data.results?.[0];
          if (first) {
            const comps = first.addressComponents ?? [];
            const city =
              first.postalAddress?.locality ||
              extractComponent(comps, [
                'locality',
                'administrative_area_level_2',
                'administrative_area_level_1',
              ]);
            const sublocality = extractComponent(comps, [
              'sublocality_level_1',
              'sublocality',
              'neighborhood',
              'locality',
            ]);
            const country = extractComponent(comps, ['country']);
            res.json({
              ok: true,
              mode: 'reverse',
              latitude: first.location?.latitude ?? lat,
              longitude: first.location?.longitude ?? lng,
              formattedAddress: first.formattedAddress ?? '',
              locality: sublocality || city,
              city: city || sublocality,
              country,
              placeId: first.placeId ?? null,
            });
            return;
          }
        }

        const legacyUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
        legacyUrl.searchParams.set('latlng', `${lat},${lng}`);
        legacyUrl.searchParams.set('language', langCode);
        legacyUrl.searchParams.set('key', apiKey);
        const legacyRes = await fetch(legacyUrl.toString());
        if (legacyRes.status === 429) {
          res.status(429).json({
            error: 'Quota Google Maps Geocoding temporairement atteint.',
          });
          return;
        }
        const legacyJson = (await legacyRes.json()) as {
          status?: string;
          results?: Array<{
            place_id?: string;
            formatted_address?: string;
            geometry?: { location?: { lat?: number; lng?: number } };
            address_components?: Array<{ long_name?: string; types?: string[] }>;
          }>;
        };
        const firstLegacy = legacyJson.results?.[0];
        if (!firstLegacy) {
          res.status(404).json({
            error: 'Aucune adresse trouvée pour ces coordonnées GPS.',
          });
          return;
        }
        const comps = firstLegacy.address_components ?? [];
        const city = extractComponent(comps, [
          'locality',
          'administrative_area_level_2',
          'administrative_area_level_1',
        ]);
        const sublocality = extractComponent(comps, [
          'sublocality_level_1',
          'sublocality',
          'neighborhood',
          'locality',
        ]);
        const country = extractComponent(comps, ['country']);
        res.json({
          ok: true,
          mode: 'reverse',
          latitude: firstLegacy.geometry?.location?.lat ?? lat,
          longitude: firstLegacy.geometry?.location?.lng ?? lng,
          formattedAddress: firstLegacy.formatted_address ?? '',
          locality: sublocality || city,
          city: city || sublocality,
          country,
          placeId: firstLegacy.place_id ?? null,
        });
        return;
      }

      // Forward geocoding
      const parts = [
        String(body.address ?? '').trim(),
        String(body.locality ?? '').trim(),
        String(body.city ?? '').trim(),
        String(body.country ?? '').trim(),
      ].filter(Boolean);
      const uniqueParts = parts.filter(
        (item, idx) =>
          parts.findIndex((p) => p.toLowerCase() === item.toLowerCase()) === idx,
      );
      const queryText = uniqueParts.join(', ');

      if (queryText.length < 3) {
        res.status(400).json({
          error: 'Fournissez une adresse ou des coordonnées valides (latitude et longitude).',
        });
        return;
      }

      const v4Url = new URL(
        `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(queryText)}`,
      );
      v4Url.searchParams.set('languageCode', langCode);

      const v4Res = await fetch(v4Url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'results.placeId,results.location,results.formattedAddress,results.addressComponents,results.postalAddress',
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
      });

      if (v4Res.status === 429) {
        res.status(429).json({
          error: 'Quota Google Maps Geocoding temporairement atteint. Réessayez dans quelques instants.',
        });
        return;
      }

      if (v4Res.ok) {
        const data = (await v4Res.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
            postalAddress?: { locality?: string };
            addressComponents?: Array<{ longText?: string; types?: string[] }>;
          }>;
        };
        const first = data.results?.[0];
        if (first?.location?.latitude !== undefined && first?.location?.longitude !== undefined) {
          const comps = first.addressComponents ?? [];
          const city =
            first.postalAddress?.locality ||
            extractComponent(comps, [
              'locality',
              'administrative_area_level_2',
              'administrative_area_level_1',
            ]) ||
            String(body.city ?? '').trim();
          const locality =
            extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']) ||
            String(body.locality ?? '').trim() ||
            city;
          const country = extractComponent(comps, ['country']) || String(body.country ?? '').trim();
          res.json({
            ok: true,
            mode: 'forward',
            latitude: first.location.latitude,
            longitude: first.location.longitude,
            formattedAddress: first.formattedAddress ?? queryText,
            locality,
            city,
            country,
            placeId: first.placeId ?? null,
          });
          return;
        }
      }

      const legacyUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      legacyUrl.searchParams.set('address', queryText);
      legacyUrl.searchParams.set('language', langCode);
      legacyUrl.searchParams.set('key', apiKey);
      const legacyRes = await fetch(legacyUrl.toString());
      if (legacyRes.status === 429) {
        res.status(429).json({
          error: 'Quota Google Maps Geocoding temporairement atteint.',
        });
        return;
      }
      const legacyJson = (await legacyRes.json()) as {
        status?: string;
        results?: Array<{
          place_id?: string;
          formatted_address?: string;
          geometry?: { location?: { lat?: number; lng?: number } };
          address_components?: Array<{ long_name?: string; types?: string[] }>;
        }>;
      };
      const firstLegacy = legacyJson.results?.[0];
      if (!firstLegacy?.geometry?.location) {
        res.status(404).json({
          error: `Localisation introuvable pour « ${queryText} ». Ajustez l’adresse ou placez le marqueur sur la carte.`,
        });
        return;
      }
      const comps = firstLegacy.address_components ?? [];
      const city =
        extractComponent(comps, [
          'locality',
          'administrative_area_level_2',
          'administrative_area_level_1',
        ]) || String(body.city ?? '').trim();
      const locality =
        extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']) ||
        String(body.locality ?? '').trim() ||
        city;
      const country = extractComponent(comps, ['country']) || String(body.country ?? '').trim();
      res.json({
        ok: true,
        mode: 'forward',
        latitude: firstLegacy.geometry.location.lat,
        longitude: firstLegacy.geometry.location.lng,
        formattedAddress: firstLegacy.formatted_address ?? queryText,
        locality,
        city,
        country,
        placeId: firstLegacy.place_id ?? null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur de géocodage.';
      console.error('Geocode error:', err);
      res.status(502).json({ error: `Géocodage impossible (${msg}).` });
    }
  });

  app.post('/api/ai/maps-grounding', async (req: Request, res: Response) => {
    const body = req.body as {
      companyName?: string;
      address?: string;
      locality?: string;
      city?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
      query?: string;
      languageCode?: string;
    };

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur pour l’exploration Google Maps IA.',
      });
      return;
    }

    const lat = Number(body.latitude);
    const lng = Number(body.longitude);
    const hasCoords =
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180;

    const locationDesc = [
      body.companyName?.trim(),
      body.address?.trim(),
      body.locality?.trim() || body.city?.trim(),
      body.country?.trim(),
    ]
      .filter(Boolean)
      .join(', ');

    if (!locationDesc && !hasCoords) {
      res.status(400).json({
        error: 'Fournissez l’adresse ou les coordonnées GPS de l’établissement.',
      });
      return;
    }

    const responseLangLabel = resolveAiLanguageLabel(body.languageCode);
    const userQuestion = body.query?.trim()
      ? `${body.query.trim()} (Respond clearly in ${responseLangLabel}.)`
      : `Provide practical access landmarks, neighborhoods, main roads, or nearby points of interest to reach ${locationDesc || 'this location'} (${hasCoords ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : ''}). Respond clearly and concisely in ${responseLangLabel} (3 to 5 sentences).`;

    try {
      const groundingModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'] as const;
      const serialized = await generateWithFallback(async (modelName) => {
        const response = await withTimeout(
          ai.models.generateContent({
            model: modelName,
            contents: userQuestion,
            config: {
              tools: [{ googleMaps: {} }],
              ...(hasCoords
                ? {
                    toolConfig: {
                      retrievalConfig: {
                        latLng: {
                          latitude: lat,
                          longitude: lng,
                        },
                      },
                    },
                  }
                : {}),
            },
          }),
          25000,
          `${modelName}-maps`,
        );

        const rawChunks =
          (response.candidates?.[0]?.groundingMetadata?.groundingChunks as Array<{
            maps?: {
              uri?: string;
              title?: string;
              placeId?: string;
              placeAnswerSources?: {
                reviewSnippets?: Array<{ content?: string; text?: string }>;
              };
            };
            web?: { uri?: string; title?: string };
          }>) ?? [];

        const sources: Array<{
          title: string;
          uri: string;
          placeId?: string | null;
          reviewSnippets?: string[];
        }> = [];

        for (const chunk of rawChunks) {
          if (chunk.maps?.uri) {
            const snippets = (chunk.maps.placeAnswerSources?.reviewSnippets ?? [])
              .map((s) => (s.content ?? s.text ?? '').trim())
              .filter(Boolean)
              .slice(0, 2);
            sources.push({
              title: (chunk.maps.title ?? 'Lieu Google Maps').trim(),
              uri: chunk.maps.uri,
              placeId: chunk.maps.placeId ?? null,
              reviewSnippets: snippets.length > 0 ? snippets : undefined,
            });
          } else if (chunk.web?.uri) {
            sources.push({
              title: (chunk.web.title ?? 'Source Google Maps').trim(),
              uri: chunk.web.uri,
            });
          }
        }

        return JSON.stringify({
          text: (response.text ?? '').trim() || 'Repères Google Maps récupérés.',
          sources,
          model: modelName,
        });
      }, groundingModels);

      res.json(JSON.parse(serialized));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur Maps Grounding.';
      console.error('Gemini maps-grounding error:', err);
      res.status(502).json({
        error: `Exploration Google Maps indisponible (${msg}).`,
      });
    }
  });

  app.post('/api/appointments/analyze', async (req: Request, res: Response) => {
    const body = req.body as {
      company?: {
        id: string;
        name: string;
        sector: string;
        openingDays: string[];
        openingTime: string;
        closingTime: string;
        averageDuration: number;
      };
      services?: Array<{
        id: string;
        title: string;
        category: string;
        durationMinutes: number;
        priceAmount: number;
        currency: string;
      }>;
      staff?: Array<{
        id: string;
        displayName: string;
        roleTitle: string;
        specialty: string;
      }>;
      existingSlots?: Array<{
        date: string;
        time: string;
        status: string;
      }>;
      aiInstructions?: string | null;
      aiEnabled?: boolean;
      reason?: string;
      requestedDate?: string;
      requestedTime?: string | null;
      clientName?: string;
      languageCode?: string;
    };

    if (body.aiEnabled === false) {
      res.status(400).json({
        error: 'L’analyse IA est désactivée dans les paramètres de cet établissement.',
      });
      return;
    }

    const reason = String(body.reason ?? '').trim();
    const requestedDate = String(body.requestedDate ?? '').trim();
    if (!body.company || reason.length < 3 || !requestedDate) {
      res.status(400).json({
        error: 'Les informations établissement, le motif (3 car. min.) et la date sont requis.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour activer la secrétaire IA.',
      });
      return;
    }

    const servicesList = body.services ?? [];
    const staffList = body.staff ?? [];
    const existingSlots = body.existingSlots ?? [];

    const targetLangLabel = resolveAiLanguageLabel(body.languageCode);

    const prompt = `Tu es la secrétaire IA experte de l'établissement "${body.company.name}" (${body.company.sector}).
Analyse cette demande de rendez-vous, associe la prestation et le praticien les plus pertinents, vérifie les conflits et recommande le meilleur créneau.
Rédige TOUS les champs textuels de sortie (service, summary, suggestedReply, preparationChecklist, recommendation.reason) en ${targetLangLabel}.

Établissement :
- Jours d'ouverture : ${body.company.openingDays.join(', ')}
- Horaires : ${body.company.openingTime} à ${body.company.closingTime}
- Durée standard : ${body.company.averageDuration} minutes
- Consignes internes : ${body.aiInstructions ?? 'Aucune consigne particulière.'}

Catalogue des prestations disponibles :
${servicesList.length > 0 ? JSON.stringify(servicesList) : 'Aucune prestation détaillée, utilise la durée standard.'}

Équipe / Praticiens actifs :
${staffList.length > 0 ? JSON.stringify(staffList) : 'Aucun praticien précisé.'}

Créneaux déjà occupés ou proposés ce jour-là (${requestedDate}) :
${existingSlots.length > 0 ? JSON.stringify(existingSlots) : 'Aucun créneau bloqué à cette date.'}

Demande client :
- Client : ${body.clientName ?? 'Client'}
- Date souhaitée : ${requestedDate}
- Heure souhaitée : ${body.requestedTime ?? 'Horaire libre'}
- Motif : "${reason}"

Consignes de sortie (en ${targetLangLabel}) :
1. Choisis le service correspondant (service + matchedServiceId s'il existe dans le catalogue, sinon null).
2. Choisis le membre d'équipe le plus adapté (recommendedStaffName s'il existe, sinon null).
3. Évalue l'urgence (low, normal, high, emergency) et la durée (multiple de 15 entre 15 et 180).
4. Vérifie si la date et l'heure sont compatibles avec les horaires (${body.company.openingTime}-${body.company.closingTime}) et sans conflit. Sinon, propose l'horaire libre le plus proche (isRequestedSlot=false).
5. Rédige une réponse client courte, courtoise et professionnelle (suggestedReply) et 2 conseils pratiques de préparation (preparationChecklist) en ${targetLangLabel}.`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          service: { type: Type.STRING },
          matchedServiceId: { type: Type.STRING, nullable: true },
          recommendedStaffName: { type: Type.STRING, nullable: true },
          urgency: {
            type: Type.STRING,
            enum: ['low', 'normal', 'high', 'emergency'],
          },
          durationMinutes: { type: Type.INTEGER },
          confidence: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          suggestedReply: { type: Type.STRING },
          preparationChecklist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recommendation: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              time: { type: Type.STRING },
              endTime: { type: Type.STRING },
              isRequestedSlot: { type: Type.BOOLEAN },
              reason: { type: Type.STRING },
            },
            required: ['date', 'time', 'endTime', 'isRequestedSlot', 'reason'],
          },
        },
        required: [
          'service',
          'urgency',
          'durationMinutes',
          'confidence',
          'summary',
          'suggestedReply',
          'preparationChecklist',
          'recommendation',
        ],
      });

      const parsed = JSON.parse(jsonText) as Omit<
        AppointmentAnalysis,
        'requestedDate' | 'requestedTime' | 'analysisMode'
      >;

      const analysis: AppointmentAnalysis = {
        service: parsed.service,
        matchedServiceId: parsed.matchedServiceId ?? null,
        recommendedStaffName: parsed.recommendedStaffName ?? null,
        urgency: parsed.urgency,
        durationMinutes: parsed.durationMinutes,
        requestedDate,
        requestedTime: body.requestedTime ?? null,
        confidence: Math.min(0.99, Math.max(0.55, parsed.confidence)),
        summary: parsed.summary,
        suggestedReply: parsed.suggestedReply,
        preparationChecklist: (parsed.preparationChecklist ?? []).slice(0, 3),
        analysisMode: 'model',
        recommendation: parsed.recommendation,
      };

      res.json(analysis);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de l’analyse Gemini.';
      console.error('Gemini analyze error:', err);
      res.status(502).json({
        error: `Impossible de finaliser l’analyse IA (${message}).`,
      });
    }
  });

  app.post('/api/ai/recommend-company', async (req: Request, res: Response) => {
    const body = req.body as {
      need?: string;
      companies?: Array<{
        id: string;
        name: string;
        sector: string;
        city: string;
        locality?: string | null;
        country?: string | null;
        address: string;
        publicPhone?: string;
        contactEmail?: string;
        openingDays?: string[];
        openingTime?: string;
        closingTime?: string;
        averageDuration?: number;
        rating?: number;
        reviewCount?: number;
        services?: Array<{
          id: string;
          title: string;
          category: string;
          durationMinutes: number;
          priceAmount: number;
          currency: string;
        }>;
        staff?: Array<{
          id: string;
          displayName: string;
          roleTitle: string;
          specialty: string;
        }>;
      }>;
      languageCode?: string;
    };

    const need = String(body.need ?? '').trim();
    const companies = (body.companies ?? []).slice(0, 100);

    if (need.length < 3 || companies.length === 0) {
      res.status(400).json({
        error: 'Décrivez votre besoin (3 caractères min.) et fournissez la liste des établissements.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour utiliser l’orientation IA.',
      });
      return;
    }

    const targetLangLabel = resolveAiLanguageLabel(body.languageCode);
    const prompt = `Tu es Evlan, l'assistant d'orientation RDV Pro. Un client exprime son besoin ci-dessous.
Appuie-toi sur TOUTES les données enregistrées de chaque entreprise (secteur, prestations, tarifs, spécialités de l'équipe, localité/pays/adresse, horaires, jours d'ouverture, contacts, notes) pour choisir l'établissement le plus adapté et formuler un motif et une explication précise en ${targetLangLabel}.
N'invente aucune donnée absente de la liste.

Besoin client : "${need}"

Entreprises enregistrées sur la plateforme :
${JSON.stringify(companies)}`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          recommendedCompanyId: { type: Type.STRING },
          recommendedCompanyName: { type: Type.STRING },
          detectedSector: { type: Type.STRING },
          urgency: {
            type: Type.STRING,
            enum: ['low', 'normal', 'high', 'emergency'],
          },
          explanation: { type: Type.STRING },
          suggestedReason: { type: Type.STRING },
        },
        required: [
          'recommendedCompanyId',
          'recommendedCompanyName',
          'detectedSector',
          'urgency',
          'explanation',
          'suggestedReason',
        ],
      });

      const parsed = JSON.parse(jsonText) as CompanyMatchRecommendation;
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de l’orientation IA.';
      console.error('Gemini recommend-company error:', err);
      res.status(502).json({
        error: `Orientation IA indisponible (${message}).`,
      });
    }
  });

  app.post('/api/ai/analyze-availability', async (req: Request, res: Response) => {
    const body = req.body as {
      company?: {
        id: string;
        name: string;
        sector: string;
        openingDays: string[];
        openingTime: string;
        closingTime: string;
        averageDuration: number;
      };
      staff?: Array<{
        id: string;
        displayName: string;
        roleTitle: string;
        specialty: string;
      }>;
      services?: Array<{
        id: string;
        title: string;
        durationMinutes: number;
      }>;
      snapshot?: {
        targetDate: string;
        activeStaffCount: number;
        averageDuration: number;
        totalHistoricalAppointments: number;
        cancellationRatePct: number;
        morningSharePct: number;
        afternoonSharePct: number;
        peakHours: string[];
        quietHours: string[];
        bookedOnTargetDateCount: number;
        targetDateOccupancyPct: number;
        candidateWindows: Array<{
          startTime: string;
          endTime: string;
          bookedCount: number;
          remainingCapacity: number;
          historicalDemandCount: number;
          isPublishedSlot: boolean;
        }>;
        bookedSlotsSummary: Array<{
          time: string;
          durationMinutes: number;
          staffName: string | null;
          status: string;
        }>;
      };
      aiInstructions?: string | null;
      aiEnabled?: boolean;
      languageCode?: string;
    };

    if (body.aiEnabled === false) {
      res.status(400).json({
        error: 'L’analyse IA est désactivée dans les paramètres de cet établissement.',
      });
      return;
    }

    if (!body.company || !body.snapshot?.targetDate) {
      res.status(400).json({
        error: 'Les informations établissement et la date cible sont requises pour l’analyse.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour activer l’analyseur de disponibilités IA.',
      });
      return;
    }

    const snap = body.snapshot;
    const availLangLabel = resolveAiLanguageLabel(body.languageCode);
    const prompt = `Tu es l'analyseur IA de planification et de capacité pour l'établissement "${body.company.name}" (${body.company.sector}).
À partir des habitudes historiques de réservation et de la capacité des praticiens, recommande les 3 à 4 meilleurs créneaux à ouvrir ou proposer aux clients pour la date cible ${snap.targetDate}.

Capacité & Paramètres :
- Horaires : ${body.company.openingTime} à ${body.company.closingTime}
- Jours d'ouverture : ${body.company.openingDays.join(', ')}
- Praticiens actifs (${snap.activeStaffCount}) : ${JSON.stringify(body.staff ?? [])}
- Durée moyenne de prestation : ${snap.averageDuration} minutes
- Consignes internes : ${body.aiInstructions ?? 'Aucune consigne particulière.'}

Tendances historiques :
- Volume historique analysé : ${snap.totalHistoricalAppointments} RDV
- Taux d'annulation : ${snap.cancellationRatePct} %
- Répartition matin / après-midi : ${snap.morningSharePct} % matin / ${snap.afternoonSharePct} % après-midi
- Heures de pointe historiques : ${snap.peakHours.join(', ') || 'Données insuffisantes'}
- Heures creuses à valoriser : ${snap.quietHours.join(', ') || 'Données insuffisantes'}

Charge actuelle le ${snap.targetDate} (${snap.bookedOnTargetDateCount} RDV, occupation ${snap.targetDateOccupancyPct} %) :
- RDV déjà enregistrés ce jour-là : ${JSON.stringify(snap.bookedSlotsSummary)}
- Fenêtres candidates avec capacité restante : ${JSON.stringify(snap.candidateWindows)}

Consignes de sortie strictes (en ${availLangLabel}) :
1. Propose 3 à 4 créneaux optimaux (date="${snap.targetDate}", startTime="HH:MM", endTime="HH:MM") choisis parmi les fenêtres où remainingCapacity > 0.
2. Équilibre la charge : privilégie les créneaux sans saturation qui correspondent aux heures appréciées ou lissent les heures creuses.
3. Assigne un praticien actif si disponible (recommendedStaffName) ou null.
4. Attribue un score de pertinence (60 à 99), un libellé court (label, max 45 car.), et une justification concise (rationale) en ${availLangLabel}.
5. Rédige capacitySummary (synthèse capacité) et historicalInsight (analyse des tendances historiques) en ${availLangLabel}.`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          occupancyRatePercent: { type: Type.INTEGER },
          capacitySummary: { type: Type.STRING },
          historicalInsight: { type: Type.STRING },
          recommendedSlots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING },
                startTime: { type: Type.STRING },
                endTime: { type: Type.STRING },
                score: { type: Type.INTEGER },
                recommendedStaffName: { type: Type.STRING, nullable: true },
                label: { type: Type.STRING },
                rationale: { type: Type.STRING },
              },
              required: [
                'date',
                'startTime',
                'endTime',
                'score',
                'label',
                'rationale',
              ],
            },
          },
        },
        required: [
          'occupancyRatePercent',
          'capacitySummary',
          'historicalInsight',
          'recommendedSlots',
        ],
      });

      const parsed = JSON.parse(jsonText) as Omit<
        AvailabilityAnalysis,
        'targetDate' | 'analysisMode'
      >;

      const normalizeTime = (t: string): string => {
        const m = String(t ?? '').trim().match(/^(\d{1,2}):(\d{2})/);
        if (!m) return '09:00';
        return `${String(Math.min(23, Number(m[1]))).padStart(2, '0')}:${String(Math.min(59, Number(m[2]))).padStart(2, '0')}`;
      };

      const analysis: AvailabilityAnalysis = {
        targetDate: snap.targetDate,
        occupancyRatePercent: Math.min(100, Math.max(0, Number(parsed.occupancyRatePercent) || snap.targetDateOccupancyPct)),
        capacitySummary: parsed.capacitySummary,
        historicalInsight: parsed.historicalInsight,
        recommendedSlots: (parsed.recommendedSlots ?? []).slice(0, 4).map((slot) => ({
          date: snap.targetDate,
          startTime: normalizeTime(slot.startTime),
          endTime: normalizeTime(slot.endTime),
          score: Math.min(99, Math.max(50, Number(slot.score) || 85)),
          recommendedStaffName: slot.recommendedStaffName ?? null,
          label: String(slot.label || 'Créneau optimal').slice(0, 80),
          rationale: String(slot.rationale || ''),
        })),
        analysisMode: 'model',
      };

      res.json(analysis);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de l’analyse de capacité Gemini.';
      console.error('Gemini analyze-availability error:', err);
      res.status(502).json({
        error: `Analyse de capacité IA indisponible (${message}).`,
      });
    }
  });

  app.post('/api/ai/client-assistant', async (req: Request, res: Response) => {
    const body = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      currentDateIso?: string;
      clientName?: string;
      companies?: Array<{
        id: string;
        name: string;
        sector: string;
        city: string;
        locality?: string | null;
        country?: string | null;
        address: string;
        publicPhone?: string;
        contactEmail?: string;
        latitude?: number;
        longitude?: number;
        openingDays: string[];
        openingTime: string;
        closingTime: string;
        averageDuration: number;
        rating: number;
        reviewCount: number;
      }>;
      catalogByCompany?: Array<{
        companyId: string;
        services: Array<{
          id: string;
          title: string;
          category: string;
          durationMinutes: number;
          priceAmount: number;
          currency: string;
        }>;
        staff?: Array<{
          id: string;
          displayName: string;
          roleTitle: string;
          specialty: string;
        }>;
        slots: Array<{
          date: string;
          startTime: string;
          endTime: string;
          label: string;
        }>;
        upcomingAvailableDays?: Array<{
          date: string;
          weekday: string;
          availableTimes: string[];
          totalFreeSlots: number;
        }>;
      }>;
      clientAppointments?: Array<{
        id: string;
        companyName: string;
        status: string;
        requestedDate: string;
        requestedTime?: string | null;
        proposedDate?: string | null;
        proposedTime?: string | null;
        serviceName?: string | null;
        clientReminder30mEnabled?: boolean;
      }>;
      languageCode?: string;
    };

    const userMessage = String(body.message ?? '').trim();
    if (userMessage.length < 2) {
      res.status(400).json({
        error: 'Écrivez votre question ou besoin (2 caractères min.).',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour activer l’assistant IA.',
      });
      return;
    }

    const todayIso = body.currentDateIso ?? new Date().toISOString().slice(0, 10);
    const companies = (body.companies ?? []).slice(0, 100);
    const catalog = (body.catalogByCompany ?? []).slice(0, 100).map((entry) => ({
      companyId: entry.companyId,
      services: (entry.services ?? []).slice(0, 50),
      staff: (entry.staff ?? []).slice(0, 40),
      slots: (entry.slots ?? [])
        .filter((sl) => String(sl.date ?? '') >= todayIso)
        .slice(0, 20),
      upcomingAvailableDays: (entry.upcomingAvailableDays ?? [])
        .filter((day) => String(day.date ?? '') >= todayIso)
        .slice(0, 5),
    }));

    const catalogByCompanyId = new Map(catalog.map((c) => [c.companyId, c]));
    const registeredCompaniesDirectory = companies.map((company) => {
      const entry = catalogByCompanyId.get(company.id);
      return {
        id: company.id,
        name: company.name,
        sector: company.sector,
        location: {
          address: company.address,
          locality: company.locality ?? company.city,
          city: company.city,
          country: company.country ?? null,
          latitude: company.latitude ?? null,
          longitude: company.longitude ?? null,
        },
        contact: {
          publicPhone: company.publicPhone ?? null,
          contactEmail: company.contactEmail ?? null,
        },
        schedule: {
          openingDays: company.openingDays ?? [],
          openingTime: company.openingTime,
          closingTime: company.closingTime,
          averageDurationMinutes: company.averageDuration,
        },
        rating: company.rating,
        reviewCount: company.reviewCount,
        services: entry?.services ?? [],
        staff: entry?.staff ?? [],
        publishedOpenSlots: entry?.slots ?? [],
        upcomingAvailableDays: entry?.upcomingAvailableDays ?? [],
      };
    });

    const history = (body.history ?? []).slice(-6);
    const clientApts = (body.clientAppointments ?? []).slice(0, 8);
    const assistantLangLabel = resolveAiLanguageLabel(body.languageCode);

    const prompt = `Tu es Evlan, l'assistant IA personnel de RDV Pro pour les clients.
Présente-toi sous le nom Evlan si on te salue ou si le client te demande qui tu es.
Tu as un accès complet aux données publiques enregistrées de chaque entreprise de la plateforme (profil, secteur, localisation/pays/adresse, téléphone/e-mail publics, jours et horaires d'ouverture, durée moyenne, note/avis, catalogue complet des prestations et tarifs, équipe/praticiens et spécialités, créneaux publiés et prochaines disponibilités réelles).
Réponds en ${assistantLangLabel} clair, direct et utile (2 à 5 phrases concises selon le besoin de comparaison ou d'orientation, sans blabla sur le fonctionnement général de l'interface), pour tous les champs texte (reply, formulatedReason, recommendedCompanies[].reason, quickReplies), en t'appuyant UNIQUEMENT sur les données réelles ci-dessous.

Actions pour le client (${body.clientName ?? 'Client'}) :
1. Aider le client à s'orienter et choisir entre les entreprises enregistrées en comparant et citant exactement leurs données réelles : prestations, tarifs exacts + devise, durées, praticiens/équipe et spécialités, adresse/localité/pays, téléphone/e-mail publics, jours/horaires d'ouverture, notes et avis.
2. Recommander les structures et intervenants les plus adaptés (matchedServiceId/matchedServiceTitle et matchedStaffId/matchedStaffName quand pertinents).
3. Formuler le motif de demande (formulatedReason + detectedUrgency).
4. Proposer des plages horaires concrètes issues de upcomingAvailableDays ou publishedOpenSlots dès aujourd'hui (${todayIso}).
5. Remplir bookingDraft quand le besoin est clair pour pré-remplir Planifier en un clic (incluant serviceId et staffId si pertinents).
6. Rappel 30 min : si le client demande d'activer ou désactiver un rappel 30 minutes avant un de ses rendez-vous (clientAppointments), renseigne reminderAction avec l'appointmentId exact, companyName, date, time, enabled (true/false) et note courte.

Date du jour : ${todayIso}

Historique récent de conversation :
${history.length > 0 ? JSON.stringify(history) : 'Début de conversation.'}

Rendez-vous actuels du client :
${clientApts.length > 0 ? JSON.stringify(clientApts) : 'Aucun rendez-vous enregistré pour ce client.'}

Annuaire complet des entreprises enregistrées sur la plateforme :
${registeredCompaniesDirectory.length > 0 ? JSON.stringify(registeredCompaniesDirectory) : 'Aucune structure chargée.'}

Message du client : "${userMessage}"

Règles strictes :
- N'invente jamais de companyId, serviceId, staffId, appointmentId, tarif, numéro de téléphone, adresse, praticien ou créneau qui ne figure pas dans l'annuaire ci-dessus.
- Si une information demandée (ex: tarif ou prestation non listée) n'est pas enregistrée pour une entreprise, indique-le honnêtement et propose de contacter l'entreprise via ses coordonnées enregistrées si disponibles.
- Laisse appUsageTip à null (pas d'explication superflue).
- Si le client pose une question générale sans chercher d'entreprise, recommendedCompanies et suggestedSlots peuvent être [].
- quickReplies doit contenir 2 à 3 suggestions courtes de suite.
- Pour suggestedSlots, utilise date "YYYY-MM-DD" (>= ${todayIso}) et time "HH:MM", uniquement sur un jour de la semaine inclus dans schedule.openingDays de la structure (et de préférence présent dans upcomingAvailableDays.availableTimes ou publishedOpenSlots).`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            enum: [
              'recommend_company',
              'explain_problem',
              'suggest_slots',
              'app_help',
              'appointment_status',
              'general',
            ],
          },
          formulatedReason: { type: Type.STRING, nullable: true },
          detectedUrgency: {
            type: Type.STRING,
            enum: ['low', 'normal', 'high', 'emergency'],
            nullable: true,
          },
          appUsageTip: { type: Type.STRING, nullable: true },
          recommendedCompanies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                companyId: { type: Type.STRING },
                companyName: { type: Type.STRING },
                sector: { type: Type.STRING },
                city: { type: Type.STRING },
                rating: { type: Type.NUMBER },
                matchedServiceId: { type: Type.STRING, nullable: true },
                matchedServiceTitle: { type: Type.STRING, nullable: true },
                matchedStaffId: { type: Type.STRING, nullable: true },
                matchedStaffName: { type: Type.STRING, nullable: true },
                reason: { type: Type.STRING },
              },
              required: [
                'companyId',
                'companyName',
                'sector',
                'city',
                'rating',
                'reason',
              ],
            },
          },
          suggestedSlots: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                companyId: { type: Type.STRING },
                companyName: { type: Type.STRING },
                date: { type: Type.STRING },
                time: { type: Type.STRING },
                label: { type: Type.STRING },
                serviceId: { type: Type.STRING, nullable: true },
                serviceTitle: { type: Type.STRING, nullable: true },
                staffId: { type: Type.STRING, nullable: true },
                staffName: { type: Type.STRING, nullable: true },
              },
              required: ['companyId', 'companyName', 'date', 'time', 'label'],
            },
          },
          quickReplies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          bookingDraft: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              companyId: { type: Type.STRING },
              serviceId: { type: Type.STRING, nullable: true },
              staffId: { type: Type.STRING, nullable: true },
              date: { type: Type.STRING },
              time: { type: Type.STRING },
              reason: { type: Type.STRING },
              urgency: {
                type: Type.STRING,
                enum: ['low', 'normal', 'high', 'emergency'],
              },
            },
            required: ['companyId', 'date', 'time', 'reason', 'urgency'],
          },
          reminderAction: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              appointmentId: { type: Type.STRING },
              companyName: { type: Type.STRING },
              date: { type: Type.STRING },
              time: { type: Type.STRING },
              enabled: { type: Type.BOOLEAN },
              note: { type: Type.STRING },
            },
            required: ['appointmentId', 'companyName', 'date', 'time', 'enabled', 'note'],
          },
        },
        required: [
          'reply',
          'intent',
          'recommendedCompanies',
          'suggestedSlots',
          'quickReplies',
        ],
      });

      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const validCompanyIds = new Set(companies.map((c) => c.id));
      const companyRecordById = new Map(companies.map((c) => [c.id, c]));
      const validAppointmentMap = new Map(clientApts.map((a) => [a.id, a]));

      const resolveValidService = (companyId: string, rawServiceId: unknown, rawTitle?: unknown) => {
        const entry = catalogByCompanyId.get(companyId);
        if (!entry) return { id: null, title: rawTitle ? String(rawTitle) : null };
        const idStr = rawServiceId ? String(rawServiceId).trim() : '';
        const byId = idStr ? entry.services.find((s) => s.id === idStr) : undefined;
        if (byId) return { id: byId.id, title: byId.title };
        const titleStr = rawTitle ? String(rawTitle).trim().toLowerCase() : '';
        const byTitle = titleStr
          ? entry.services.find((s) => s.title.trim().toLowerCase() === titleStr)
          : undefined;
        if (byTitle) return { id: byTitle.id, title: byTitle.title };
        return { id: null, title: null };
      };

      const resolveValidStaff = (companyId: string, rawStaffId: unknown, rawStaffName?: unknown) => {
        const entry = catalogByCompanyId.get(companyId);
        if (!entry) return { id: null, name: rawStaffName ? String(rawStaffName) : null };
        const idStr = rawStaffId ? String(rawStaffId).trim() : '';
        const byId = idStr ? entry.staff.find((m) => m.id === idStr) : undefined;
        if (byId) return { id: byId.id, name: byId.displayName };
        const nameStr = rawStaffName ? String(rawStaffName).trim().toLowerCase() : '';
        const byName = nameStr
          ? entry.staff.find((m) => m.displayName.trim().toLowerCase() === nameStr)
          : undefined;
        if (byName) return { id: byName.id, name: byName.displayName };
        return { id: null, name: null };
      };

      const rawCompanies = Array.isArray(parsed.recommendedCompanies)
        ? (parsed.recommendedCompanies as Array<Record<string, unknown>>)
        : [];
      const recommendedCompanies = rawCompanies
        .filter((c) => validCompanyIds.has(String(c.companyId ?? '')))
        .slice(0, 3)
        .map((c) => {
          const companyId = String(c.companyId);
          const rec = companyRecordById.get(companyId);
          const srv = resolveValidService(companyId, c.matchedServiceId, c.matchedServiceTitle);
          const stf = resolveValidStaff(companyId, c.matchedStaffId, c.matchedStaffName);
          return {
            companyId,
            companyName: rec?.name ?? String(c.companyName ?? ''),
            sector: rec?.sector ?? String(c.sector ?? ''),
            city: rec?.city ?? String(c.city ?? ''),
            rating: Number(rec?.rating ?? c.rating) || 4.8,
            matchedServiceId: srv.id,
            matchedServiceTitle: srv.title,
            matchedStaffId: stf.id,
            matchedStaffName: stf.name,
            reason: String(c.reason ?? ''),
          };
        });

      const rawSlots = Array.isArray(parsed.suggestedSlots)
        ? (parsed.suggestedSlots as Array<Record<string, unknown>>)
        : [];
      const suggestedSlots = rawSlots
        .filter((s) => validCompanyIds.has(String(s.companyId ?? '')))
        .slice(0, 4)
        .map((s) => {
          const companyId = String(s.companyId);
          const rec = companyRecordById.get(companyId);
          const srv = resolveValidService(companyId, s.serviceId, s.serviceTitle);
          const stf = resolveValidStaff(companyId, s.staffId, s.staffName);
          return {
            companyId,
            companyName: rec?.name ?? String(s.companyName ?? ''),
            date: String(s.date ?? todayIso).slice(0, 10),
            time: String(s.time ?? '10:00').slice(0, 5),
            label: String(s.label ?? 'Créneau conseillé'),
            serviceId: srv.id,
            serviceTitle: srv.title,
            staffId: stf.id,
            staffName: stf.name,
          };
        });

      const rawDraft = parsed.bookingDraft as Record<string, unknown> | null | undefined;
      const draftCompanyId = rawDraft ? String(rawDraft.companyId ?? '') : '';
      const bookingDraft =
        rawDraft && validCompanyIds.has(draftCompanyId)
          ? {
              companyId: draftCompanyId,
              serviceId: resolveValidService(draftCompanyId, rawDraft.serviceId).id,
              staffId: resolveValidStaff(draftCompanyId, rawDraft.staffId).id,
              date: String(rawDraft.date ?? todayIso).slice(0, 10),
              time: String(rawDraft.time ?? '10:00').slice(0, 5),
              reason: String(rawDraft.reason ?? userMessage),
              urgency: (['low', 'normal', 'high', 'emergency'].includes(
                String(rawDraft.urgency),
              )
                ? String(rawDraft.urgency)
                : 'normal') as 'low' | 'normal' | 'high' | 'emergency',
            }
          : null;

      const rawReminder = parsed.reminderAction as Record<string, unknown> | null | undefined;
      const matchedApt = rawReminder
        ? validAppointmentMap.get(String(rawReminder.appointmentId ?? ''))
        : undefined;
      const reminderAction = matchedApt
        ? {
            appointmentId: matchedApt.id,
            companyName: matchedApt.companyName,
            date: String(matchedApt.proposedDate ?? matchedApt.requestedDate).slice(0, 10),
            time: String(
              matchedApt.proposedTime ?? matchedApt.requestedTime ?? rawReminder?.time ?? '09:00',
            ).slice(0, 5),
            enabled: Boolean(rawReminder?.enabled ?? true),
            note: String(
              rawReminder?.note ??
                'Rappel par messagerie notifié 30 minutes avant votre rendez-vous.',
            ),
          }
        : null;

      res.json({
        reply: String(parsed.reply ?? ''),
        intent: String(parsed.intent ?? 'general'),
        formulatedReason: parsed.formulatedReason
          ? String(parsed.formulatedReason)
          : null,
        detectedUrgency: parsed.detectedUrgency
          ? String(parsed.detectedUrgency)
          : null,
        appUsageTip: parsed.appUsageTip ? String(parsed.appUsageTip) : null,
        recommendedCompanies,
        suggestedSlots,
        quickReplies: Array.isArray(parsed.quickReplies)
          ? (parsed.quickReplies as unknown[]).map(String).slice(0, 3)
          : [],
        bookingDraft,
        reminderAction,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur d’Evlan.';
      console.error('Gemini client-assistant error:', err);
      res.status(502).json({
        error: `Evlan est momentanément indisponible (${message}).`,
      });
    }
  });

  app.post('/api/ai/transcribe-audio', async (req: Request, res: Response) => {
    const body = req.body as {
      audioBase64?: string;
      mimeType?: string;
      languageCode?: string;
    };

    const rawBase64 = String(body.audioBase64 ?? '').trim();
    const rawMime = String(body.mimeType ?? 'audio/webm')
      .split(';')[0]
      .trim()
      .toLowerCase();

    if (!rawBase64 || rawBase64.length < 32) {
      res.status(400).json({
        error: 'Enregistrement audio vide ou invalide.',
      });
      return;
    }
    if (rawBase64.length > 14_000_000) {
      res.status(400).json({
        error: 'Fichier audio trop volumineux (max 10 Mo).',
      });
      return;
    }
    if (!/^audio\/[a-z0-9.+-]+$/.test(rawMime)) {
      res.status(400).json({
        error: 'Format audio non pris en charge.',
      });
      return;
    }

    const ai = getAiClient('v1beta');
    if (!ai) {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY manquante côté serveur pour la transcription vocale.',
      });
      return;
    }

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: rawMime,
                  data: rawBase64,
                },
              },
              {
                text: `Transcris fidèlement cet enregistrement audio dans la langue parlée (langue attendue : ${resolveAiLanguageLabel(body.languageCode)}). Retourne uniquement le texte prononcé, sans guillemets ni commentaire.`,
              },
            ],
          },
        }),
        25000,
        'gemini-3.5-transcribe',
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(422).json({
          error: 'Aucune parole détectée dans votre message vocal.',
        });
        return;
      }

      res.json({ text });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de la transcription audio.';
      console.error('Gemini transcribe-audio error:', err);
      res.status(502).json({
        error: `Transcription vocale indisponible (${message}).`,
      });
    }
  });

  app.post('/api/ai/text-to-speech', async (req: Request, res: Response) => {
    const body = req.body as {
      text?: string;
      voiceName?: string;
      languageCode?: string;
    };

    const rawText = String(body.text ?? '').trim();
    if (rawText.length < 2) {
      res.status(400).json({
        error: 'Le texte à synthétiser en audio est requis.',
      });
      return;
    }

    const allowedVoices = new Set(['Kore', 'Aoede', 'Charon', 'Fenrir', 'Puck']);
    const voiceName = allowedVoices.has(String(body.voiceName))
      ? (String(body.voiceName) as 'Kore' | 'Aoede' | 'Charon' | 'Fenrir' | 'Puck')
      : 'Kore';

    const ai = getAiClient('v1beta');
    if (!ai) {
      res.status(503).json({
        error: 'Clé GEMINI_API_KEY manquante côté serveur pour la synthèse vocale.',
      });
      return;
    }

    const clippedText = rawText.slice(0, 2200);

    try {
      const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
      const serialized = await generateWithFallback(async (modelName) => {
        const response = await withTimeout(
          ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: clippedText,
                    speechMetadata: {
                      style: `Clear, warm, professional assistant speaking ${resolveAiLanguageLabel(body.languageCode)}`,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          }),
          30000,
          modelName,
        );

        const audioPart = response.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData?.data,
        );
        const audioBase64 = audioPart?.inlineData?.data;
        const mimeType = audioPart?.inlineData?.mimeType || 'audio/wav';

        if (!audioBase64) {
          throw new Error(`Réponse vide du modèle vocal ${modelName}`);
        }

        return JSON.stringify({
          audioBase64,
          mimeType,
          voiceName,
        });
      }, ttsModels);

      res.json(JSON.parse(serialized));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de la synthèse vocale.';
      console.error('Gemini text-to-speech error:', err);
      res.status(502).json({
        error: `Synthèse vocale indisponible (${message}).`,
      });
    }
  });

  app.post('/api/ai/suggest-company-replies', async (req: Request, res: Response) => {
    const body = req.body as {
      company?: {
        id: string;
        name: string;
        sector: string;
        openingTime: string;
        closingTime: string;
        averageDuration: number;
      };
      appointment?: {
        id: string;
        clientName: string;
        reason: string;
        status: string;
        urgency: string;
        requestedDate: string;
        requestedTime?: string | null;
        proposedDate?: string | null;
        proposedTime?: string | null;
        serviceName?: string | null;
      };
      messages?: Array<{
        senderRole: 'client' | 'company' | 'ai';
        senderName: string;
        body: string;
      }>;
      latestClientQuestion?: string;
      aiInstructions?: string | null;
      aiEnabled?: boolean;
      languageCode?: string;
    };

    if (body.aiEnabled === false) {
      res.status(400).json({
        error: 'L’assistant IA est désactivé dans les paramètres de votre établissement.',
      });
      return;
    }

    if (!body.company || !body.appointment) {
      res.status(400).json({
        error: 'Les informations de l’établissement et du rendez-vous sont requises.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour générer des suggestions de réponses.',
      });
      return;
    }

    const thread = (body.messages ?? []).slice(-10);
    const lastClientMessage =
      [...thread].reverse().find((m) => m.senderRole === 'client')?.body ??
      body.latestClientQuestion?.trim() ??
      body.appointment.reason;

    const repliesLangLabel = resolveAiLanguageLabel(body.languageCode);

    const prompt = `Tu es le conseiller communication IA de l'établissement "${body.company.name}" (${body.company.sector}).
Un client (${body.appointment.clientName}) a envoyé une question ou une demande dans le cadre d'un rendez-vous.
Propose 4 types de réponses distinctes, professionnelles, prêtes à envoyer en ${repliesLangLabel} (sans placeholders entre crochets), adaptées au dernier message du client et au contexte du dossier.
Rédige également detectedClientIntent et chaque typeLabel en ${repliesLangLabel}.

Contexte de l'établissement :
- Horaires : ${body.company.openingTime} à ${body.company.closingTime}
- Durée moyenne : ${body.company.averageDuration} min
- Consignes internes : ${body.aiInstructions ?? 'Aucune consigne particulière.'}

Dossier RDV :
- Client : ${body.appointment.clientName}
- Prestation : ${body.appointment.serviceName ?? 'Non précisée'}
- Statut : ${body.appointment.status} (Urgence : ${body.appointment.urgency})
- Date / Heure demandée : ${body.appointment.requestedDate} à ${body.appointment.requestedTime ?? 'Horaire libre'}
- Créneau proposé : ${body.appointment.proposedDate ?? 'Aucun'} ${body.appointment.proposedTime ?? ''}
- Motif initial : ${body.appointment.reason}

Historique récent de la conversation :
${thread.length > 0 ? JSON.stringify(thread) : 'Aucun message échangé pour le moment.'}

Dernier message ou question à traiter en priorité :
"${lastClientMessage}"

Tu DOIS fournir exactement 4 suggestions distinctes en ${repliesLangLabel} couvrant ces 4 types :
1. tone="concise" : réponse courte, claire et immédiate (2-3 phrases max).
2. tone="reassuring" : réponse chaleureuse, empathique et explicative pour rassurer le client.
3. tone="slot_proposal" : réponse orientée solution concrète (horaire compatible ${body.company.openingTime}–${body.company.closingTime}, préparation ou étape suivante).
4. tone="clarification" : réponse polie posant 1 à 2 questions utiles pour mieux préparer l'accueil du client.`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          detectedClientIntent: { type: Type.STRING },
          suggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                typeLabel: { type: Type.STRING },
                tone: {
                  type: Type.STRING,
                  enum: ['concise', 'reassuring', 'slot_proposal', 'clarification'],
                },
                message: { type: Type.STRING },
              },
              required: ['id', 'typeLabel', 'tone', 'message'],
            },
          },
        },
        required: ['detectedClientIntent', 'suggestions'],
      });

      const parsed = JSON.parse(jsonText) as {
        detectedClientIntent?: string;
        suggestions?: Array<{
          id?: string;
          typeLabel?: string;
          tone?: string;
          message?: string;
        }>;
      };

      const validTones = new Set(['concise', 'reassuring', 'slot_proposal', 'clarification']);
      const suggestions = (parsed.suggestions ?? [])
        .filter((s) => String(s.message ?? '').trim().length > 0)
        .slice(0, 4)
        .map((s, idx) => ({
          id: String(s.id || `reply_${idx + 1}`),
          typeLabel: String(s.typeLabel || 'Réponse suggérée'),
          tone: (validTones.has(String(s.tone)) ? String(s.tone) : 'concise') as
            | 'concise'
            | 'reassuring'
            | 'slot_proposal'
            | 'clarification',
          message: String(s.message ?? '').trim(),
        }));

      res.json({
        detectedClientIntent: String(
          parsed.detectedClientIntent || 'Question ou suivi de rendez-vous client',
        ),
        suggestions,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de la génération des réponses IA.';
      console.error('Gemini suggest-company-replies error:', err);
      res.status(502).json({
        error: `Impossible de générer les suggestions de réponses IA (${message}).`,
      });
    }
  });

  app.post('/api/ai/send-30m-reminder-email', async (req: Request, res: Response) => {
    const body = req.body as {
      company?: {
        id: string;
        name: string;
        sector: string;
        city: string;
        address: string;
        publicPhone: string;
        contactEmail: string;
      };
      appointment?: {
        id: string;
        clientName: string;
        clientEmail: string;
        serviceName?: string | null;
        staffName?: string | null;
        date: string;
        time: string;
        reason: string;
      };
      reminderTemplate?: {
        subject: string;
        body: string;
      } | null;
      aiInstructions?: string | null;
      aiEnabled?: boolean;
      languageCode?: string;
    };

    if (body.aiEnabled === false) {
      res.status(400).json({
        error: 'L’assistant IA est désactivé dans les paramètres de votre établissement.',
      });
      return;
    }

    if (!body.company || !body.appointment || !body.appointment.clientEmail?.includes('@')) {
      res.status(400).json({
        error: 'Les coordonnées complètes du client et de l’établissement sont requises.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY manquante côté serveur. Configurez-la dans Settings > Secrets pour générer l’e-mail de rappel.',
      });
      return;
    }

    const reminderLangLabel = resolveAiLanguageLabel(body.languageCode);
    const prompt = `Tu es l'assistant e-mail IA de l'établissement "${body.company.name}" (${body.company.sector}).
Rédige un e-mail de rappel courtois, clair et personnalisé en ${reminderLangLabel} envoyé au client 30 minutes avant le début de son rendez-vous.

Informations de l'établissement :
- Nom : ${body.company.name}
- Adresse : ${body.company.address}, ${body.company.city}
- Téléphone : ${body.company.publicPhone}
- Consignes internes : ${body.aiInstructions ?? 'Aucune consigne particulière.'}

Informations du rendez-vous :
- Client : ${body.appointment.clientName}
- Prestation : ${body.appointment.serviceName ?? 'Rendez-vous professionnel'}
- Intervenant : ${body.appointment.staffName ?? 'Équipe sur place'}
- Date : ${body.appointment.date}
- Heure : ${body.appointment.time}
- Motif : ${body.appointment.reason}

Modèle de rappel personnalisé configuré par l'établissement (à adapter en ${reminderLangLabel} sans laisser aucune accolade {{...}}) :
${body.reminderTemplate ? `Objet : ${body.reminderTemplate.subject}\nCorps : ${body.reminderTemplate.body}` : `Aucun modèle personnalisé — rédige un rappel professionnel en ${reminderLangLabel} 30 minutes avant le rendez-vous.`}

Règles strictes :
- Rédige subject et body en ${reminderLangLabel}.
- Indique clairement que le rendez-vous commence dans 30 minutes (à ${body.appointment.time}).
- Rappelle l'adresse exacte et le numéro de téléphone en cas d'imprévu.
- Ne laisse aucun placeholder type {{...}} ou [Nom].`;

    try {
      const jsonText = await generateGeminiJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          body: { type: Type.STRING },
        },
        required: ['subject', 'body'],
      });

      const parsed = JSON.parse(jsonText) as { subject?: string; body?: string };
      const subject = String(
        parsed.subject || `Rappel — Votre rendez-vous dans 30 minutes chez ${body.company.name}`,
      ).trim();
      const emailBody = String(
        parsed.body ||
          `Bonjour ${body.appointment.clientName},\n\nVotre rendez-vous chez ${body.company.name} commence dans 30 minutes à ${body.appointment.time} (${body.company.address}).\n\nÀ tout de suite,\n${body.company.name}`,
      ).trim();

      const recipientEmail = body.appointment.clientEmail.trim();
      const sentAtIso = new Date().toISOString();

      const smtpHost = process.env.SMTP_HOST?.trim();
      const smtpUser = process.env.SMTP_USER?.trim();
      const smtpPass = process.env.SMTP_PASS?.trim();

      if (smtpHost && smtpUser && smtpPass) {
        try {
          const port = Number(process.env.SMTP_PORT || 587);
          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port,
            secure: port === 465,
            auth: { user: smtpUser, pass: smtpPass },
          });
          await transporter.sendMail({
            from: process.env.SMTP_FROM?.trim() || `${body.company.name} <${smtpUser}>`,
            replyTo: body.company.contactEmail,
            to: recipientEmail,
            subject,
            text: emailBody,
          });
          res.json({
            deliveryStatus: 'sent_smtp',
            recipientEmail,
            subject,
            body: emailBody,
            sentAtIso,
          });
          return;
        } catch (smtpErr) {
          const smtpMsg = smtpErr instanceof Error ? smtpErr.message : String(smtpErr);
          console.warn('SMTP dispatch failed, returning prepared_no_smtp:', smtpMsg);
          res.json({
            deliveryStatus: 'prepared_no_smtp',
            recipientEmail,
            subject,
            body: emailBody,
            sentAtIso,
            infoMessage:
              'E-mail IA rédigé et journalisé (échec authentification SMTP sortant : vérifiez SMTP_USER / mot de passe d’application).',
          });
          return;
        }
      }

      res.json({
        deliveryStatus: 'prepared_no_smtp',
        recipientEmail,
        subject,
        body: emailBody,
        sentAtIso,
        infoMessage:
          'E-mail IA rédigé et journalisé (configurez SMTP_HOST, SMTP_USER et SMTP_PASS pour activer le transport SMTP sortant).',
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erreur lors de la préparation de l’e-mail de rappel 30 min.';
      console.error('Gemini send-30m-reminder-email error:', err);
      res.status(502).json({
        error: `Impossible de traiter le rappel e-mail 30 min (${message}).`,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API introuvable.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api') || req.originalUrl.startsWith('/api')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const msg = err instanceof Error ? err.message : 'Erreur serveur API.';
      if (!res.headersSent) {
        res.status(status).json({ error: msg });
      }
      return;
    }
    next(err);
  });

  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: { server: httpServer }, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RDV Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
