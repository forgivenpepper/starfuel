// Gemini 2.5 Studio Director TTS Client (gemini-2.5-flash-preview-tts / gemini-2.5-pro-preview-tts)
// Uses structured [Audio Profile] + [Scene] + [Director's Notes] + [Transcript] prompting
// for authentic, warm, human-sounding Istanbul Turkish narration at full native 24kHz PCM -> WAV,
// plus IndexedDB persistence for zero-latency replay and zero redundant API calls.

export type GeminiTtsModel =
  | 'gemini-2.5-flash-preview-tts'
  | 'gemini-2.5-pro-preview-tts';

export interface GeminiVoiceOption {
  id: string;
  label: string;
  desc: string;
}

export const GEMINI_TTS_VOICES: GeminiVoiceOption[] = [
  { id: 'Aoede', label: 'Aoede (Açılış Masalcısı • Önerilen)', desc: 'İlk açılıştaki sıcak, gerçekçi masalcı sesi' },
  { id: 'Sulafat', label: 'Sulafat (Yumuşak & Sıcak)', desc: 'Çok gerçekçi, yumuşak anne/masalcı tonu' },
  { id: 'Vindemiatrix', label: 'Vindemiatrix (Huzurlu)', desc: 'Sakin, güven veren ve doğal nefesli ton' },
  { id: 'Kore', label: 'Kore (Berrak & Sevgi Dolu)', desc: 'Net telaffuzlu, içten ve sıcak anlatıcı' },
  { id: 'Zephyr', label: 'Zephyr (Canlı & Güler Yüzlü)', desc: 'Parlak, enerjik ve güler yüzlü ton' },
  { id: 'Puck', label: 'Puck (Oyuncu Zumi)', desc: 'Neşeli, meraklı ve çocuksu arkadaş sesi' },
  { id: 'Autonoe', label: 'Autonoe (Samimi Hikâyeci)', desc: 'Doğal sohbet havasında sıcak ses' },
];

export const GEMINI_STYLE_PRESETS: { id: string; label: string; prompt: string }[] = [
  {
    id: 'natural-mom',
    label: '🤱 Gerçek Anne / Doğal Masalcı (Önerilen)',
    prompt:
      'Speak like a real, loving Turkish mother sitting right beside her 6-year-old child reading a picture book before sleep. Use completely natural, everyday Istanbul Turkish with gentle organic breathing, a subtle warm smile in the voice, soft natural pauses at commas and ellipses, and ZERO robotic announcer, radio-host, or overly theatrical cartoon tone.',
  },
  {
    id: 'storyteller',
    label: '✨ Sıcak Masalcı',
    prompt:
      'Speak like a warm, intimate Turkish storybook narrator in a quiet cozy studio. Keep the pacing unhurried, human, and conversational with natural micro-pauses and soft emotional warmth on quoted dialogue. Never sound synthetic or rushed.',
  },
  {
    id: 'zumi',
    label: '👽 Samimi Arkadaş Zumi',
    prompt:
      'Speak as a friendly, curious, gentle little space companion talking directly to a 6-year-old best friend in natural Istanbul Turkish. Warm, cheerful, genuinely smiling, and human — avoid shrill cartoon exaggeration or robotic pitch spikes.',
  },
  {
    id: 'lullaby',
    label: '🌙 Uyku / Ninni',
    prompt:
      'Speak in a hushed, tender, unhurried bedtime voice in natural Istanbul Turkish, close to the microphone, soft breathy warmth, deeply soothing and calm.',
  },
];

const API_KEY_STORAGE = 'yildiz_yakiti_gemini_api_key_v1';
const TTS_CONFIG_STORAGE = 'yildiz_yakiti_gemini_tts_cfg_v2';

export interface GeminiTtsSavedConfig {
  model: GeminiTtsModel;
  voiceName: string;
  stylePrompt: string;
}

/**
 * Normalizes Turkish text for natural human pronunciation before sending to TTS:
 * - Expands hyphenated numbers like "Pırıltı-7" -> "Pırıltı Yedi"
 * - Normalizes Turkish smart quotes and spacing
 */
export function prepareTurkishForNaturalSpeech(rawText: string): string {
  let t = rawText.trim().replace(/\s+/g, ' ');
  t = t.replace(/Pırıltı-7’nin/gi, 'Pırıltı Yedi’nin');
  t = t.replace(/Pırıltı-7'nin/gi, 'Pırıltı Yedi’nin');
  t = t.replace(/Pırıltı-7’yi/gi, 'Pırıltı Yedi’yi');
  t = t.replace(/Pırıltı-7/gi, 'Pırıltı Yedi');
  t = t.replace(/5-7/g, 'beş yedi');
  t = t.replace(/%(\d+)/g, 'yüzde $1');
  return t;
}

/**
 * Builds Google's structured Director's Notes prompt so Gemini 2.5 TTS produces
 * genuine human vocal acting instead of flat AI reading.
 */
export function buildDirectorTtsPrompt(text: string, stylePrompt?: string): string {
  const spokenText = prepareTurkishForNaturalSpeech(text);
  const direction = (stylePrompt && stylePrompt.trim()) || GEMINI_STYLE_PRESETS[0].prompt;

  return `[Audio Profile]
Speaker: A real native Istanbul Turkish speaker with a warm, gentle, intimate, natural human voice. No foreign accent, no robotic cadence, no radio-commercial or AI-assistant flatness.

[Scene]
Environment: A quiet, cozy, close-microphone home reading corner. Intimate acoustic warmth, relaxed and genuine presence.

[Director's Notes]
${direction}
Important: Read ONLY the Turkish transcript below verbatim. Do not add greetings, explanations, or commentary. Take soft, natural human breaths at punctuation and let sentences flow organically.

[Transcript]
${spokenText}`;
}

export function loadGeminiApiKey(): string {
  const envKey =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GEMINI_API_KEY || '';
  if (typeof window === 'undefined') return envKey;
  try {
    return window.localStorage.getItem(API_KEY_STORAGE) || envKey;
  } catch {
    return envKey;
  }
}

export function saveGeminiApiKey(key: string) {
  if (typeof window === 'undefined') return;
  try {
    if (key.trim()) {
      window.localStorage.setItem(API_KEY_STORAGE, key.trim());
    } else {
      window.localStorage.removeItem(API_KEY_STORAGE);
    }
  } catch {
    // ignore
  }
}

export function loadGeminiTtsConfig(): GeminiTtsSavedConfig {
  const defaults: GeminiTtsSavedConfig = {
    model: 'gemini-2.5-flash-preview-tts',
    voiceName: 'Aoede',
    stylePrompt: GEMINI_STYLE_PRESETS[0].prompt,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(TTS_CONFIG_STORAGE);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveGeminiTtsConfig(cfg: Partial<GeminiTtsSavedConfig>) {
  if (typeof window === 'undefined') return;
  try {
    const current = loadGeminiTtsConfig();
    window.localStorage.setItem(TTS_CONFIG_STORAGE, JSON.stringify({ ...current, ...cfg }));
  } catch {
    // ignore
  }
}

/**
 * Decodes base64 string into a Uint8Array
 */
function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes Uint8Array into a base64 string safely in chunks
 */
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Wraps raw 16-bit signed little-endian mono PCM bytes in a standard 44-byte RIFF/WAVE header.
 * Keeps full native 24kHz studio sample rate so human breath & warmth are never lost.
 */
function wrapPcmInWav(
  pcmBytes: Uint8Array,
  sampleRate: number = 24000,
  channels: number = 1
): Uint8Array {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const out = new Uint8Array(buffer);
  out.set(pcmBytes, 44);
  return out;
}

export interface GenerateGeminiTtsParams {
  apiKey: string;
  text: string;
  voiceName: string;
  stylePrompt?: string;
  model?: GeminiTtsModel;
}

export interface GenerateGeminiTtsResult {
  audioDataUrl: string;
  mimeType: string;
}

/**
 * Calls the Google Gemini TTS API directly from the browser using Director's Notes prompting
 * and returns a crisp native 24kHz `data:audio/wav;base64,...` URL.
 */
export async function generateGeminiTtsAudio({
  apiKey,
  text,
  voiceName,
  stylePrompt,
  model = 'gemini-2.5-flash-preview-tts',
}: GenerateGeminiTtsParams): Promise<GenerateGeminiTtsResult> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Lütfen önce Gemini API anahtarınızı girin.');
  }

  const promptText = buildDirectorTtsPrompt(text, stylePrompt);

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName || 'Sulafat',
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    let errMsg = `Gemini API Hatası (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        errMsg = errJson.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(errMsg);
  }

  const json = await response.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find(
    (p: { inlineData?: { mimeType?: string; data?: string } }) => p?.inlineData?.data
  );

  if (!audioPart?.inlineData?.data) {
    throw new Error('Gemini API ses verisi döndürmedi. Lütfen modeli veya metni kontrol edin.');
  }

  const rawMime: string = audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000';
  const rawBase64: string = audioPart.inlineData.data;

  if (rawMime.toLowerCase().includes('l16') || rawMime.toLowerCase().includes('pcm')) {
    const rateMatch = rawMime.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    const pcmBytes = base64ToBytes(rawBase64);
    const wavBytes = wrapPcmInWav(pcmBytes, sampleRate, 1);
    const wavBase64 = bytesToBase64(wavBytes);
    return {
      audioDataUrl: `data:audio/wav;base64,${wavBase64}`,
      mimeType: 'audio/wav',
    };
  }

  return {
    audioDataUrl: `data:${rawMime};base64,${rawBase64}`,
    mimeType: rawMime,
  };
}

// =========================================================================
// Lightweight IndexedDB Store for Custom / Gemini / ElevenLabs Audios
// =========================================================================
const IDB_NAME = 'yildiz_yakiti_audio_db_v1';
const IDB_STORE = 'page_audios';

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveAudioToIdb(key: string, dataUrl: string): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAudioFromIdb(key: string): Promise<string | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function removeAudioFromIdb(key: string): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAllAudiosFromIdb(): Promise<Record<string, string>> {
  const db = await openAudioDb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const result: Record<string, string> = {};
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
            result[cursor.key] = cursor.value;
          }
          cursor.continue();
        } else {
          resolve(result);
        }
      };
      cursorReq.onerror = () => resolve(result);
    } catch {
      resolve({});
    }
  });
}
