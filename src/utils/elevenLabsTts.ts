// ElevenLabs Ultra-Realistic Human Turkish TTS Client (eleven_multilingual_v2 / eleven_v3)
// Provides studio-indistinguishable human Turkish voice generation with custom Voice ID support,
// fine-tuned stability/similarity/style settings, and localStorage config persistence.

import { prepareTurkishForNaturalSpeech } from './geminiTts';

export type ElevenLabsModelId = 'eleven_multilingual_v2' | 'eleven_flash_v2_5' | 'eleven_v3';

export interface ElevenLabsVoicePreset {
  id: string;
  label: string;
  desc: string;
}

/**
 * Curated ElevenLabs voices known for ultra-natural, warm multilingual Turkish delivery.
 * Users can also paste ANY native Turkish Voice ID from ElevenLabs Voice Library!
 */
export const ELEVENLABS_VOICE_PRESETS: ElevenLabsVoicePreset[] = [
  { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Sarah (Sıcak & Doğal)', desc: 'Yumuşak, içten ve çok gerçekçi hikâye anlatıcısı' },
  { id: 'XB0fDUnXU5powFXDhCwa', label: 'Charlotte (Masalsı)', desc: 'Duygulu, akıcı ve sakin masal sesi' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', label: 'Lily (Samimi & Nazik)', desc: 'Yumuşak nefesli, huzurlu çocuk kitabı anlatıcısı' },
  { id: 'cgSgspJ2msm6clMCkdW9', label: 'Jessica (Neşeli Zumi)', desc: 'Canlı, güler yüzlü ve arkadaşça ses' },
  { id: 'XrExE9yKIg1WjnnlVkGX', label: 'Matilda (Sıcak Anlatıcı)', desc: 'Doğal sohbet temposunda gerçekçi anlatıcı' },
];

export interface ElevenLabsConfig {
  apiKey: string;
  voiceId: string;
  modelId: ElevenLabsModelId;
  stability: number; // 0.0 - 1.0 (lower = more expressive/human)
  similarityBoost: number; // 0.0 - 1.0
  style: number; // 0.0 - 1.0
  speed: number; // 0.7 - 1.2
}

const EL_CONFIG_STORAGE = 'yildiz_yakiti_elevenlabs_cfg_v1';

export function loadElevenLabsConfig(): ElevenLabsConfig {
  const envKey =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_ELEVENLABS_API_KEY || '';
  const defaults: ElevenLabsConfig = {
    apiKey: envKey,
    voiceId: ELEVENLABS_VOICE_PRESETS[0].id,
    modelId: 'eleven_multilingual_v2',
    stability: 0.44,
    similarityBoost: 0.78,
    style: 0.35,
    speed: 0.96,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(EL_CONFIG_STORAGE);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      apiKey: parsed.apiKey || envKey,
    };
  } catch {
    return defaults;
  }
}

export function saveElevenLabsConfig(patch: Partial<ElevenLabsConfig>) {
  if (typeof window === 'undefined') return;
  try {
    const current = loadElevenLabsConfig();
    window.localStorage.setItem(EL_CONFIG_STORAGE, JSON.stringify({ ...current, ...patch }));
  } catch {
    // ignore
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function generateElevenLabsTtsAudio(params: {
  text: string;
  config?: Partial<ElevenLabsConfig>;
}): Promise<{ audioDataUrl: string; mimeType: string }> {
  const cfg = { ...loadElevenLabsConfig(), ...(params.config || {}) };
  const apiKey = cfg.apiKey.trim();
  const voiceId = cfg.voiceId.trim();

  if (!apiKey) {
    throw new Error('Lütfen ElevenLabs API anahtarınızı girin.');
  }
  if (!voiceId) {
    throw new Error('Lütfen geçerli bir ElevenLabs Ses (Voice) ID seçin veya yapıştırın.');
  }

  const spokenText = prepareTurkishForNaturalSpeech(params.text);
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voiceId
  )}?output_format=mp3_44100_128`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: spokenText,
      model_id: cfg.modelId,
      language_code: 'tr',
      voice_settings: {
        stability: cfg.stability,
        similarity_boost: cfg.similarityBoost,
        style: cfg.style,
        use_speaker_boost: true,
        speed: cfg.speed,
      },
    }),
  });

  if (!response.ok) {
    let errMsg = `ElevenLabs API Hatası (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.detail?.message) {
        errMsg = errJson.detail.message;
      } else if (typeof errJson?.detail === 'string') {
        errMsg = errJson.detail;
      }
    } catch {
      // keep default
    }
    throw new Error(errMsg);
  }

  const audioBuf = await response.arrayBuffer();
  const b64 = arrayBufferToBase64(audioBuf);
  return {
    audioDataUrl: `data:audio/mpeg;base64,${b64}`,
    mimeType: 'audio/mpeg',
  };
}
