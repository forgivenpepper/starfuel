// Gemini TTS API Client (gemini-2.5-flash-preview-tts / gemini-2.5-pro-preview-tts)
// Converts Gemini's raw 24kHz PCM (audio/L16) output into a clean playable WAV file
// and persists generated studio voices in IndexedDB so they survive reloads without hitting localStorage limits.

export type GeminiTtsModel =
  | 'gemini-2.5-flash-preview-tts'
  | 'gemini-2.5-pro-preview-tts';

export interface GeminiVoiceOption {
  id: string;
  label: string;
  desc: string;
}

export const GEMINI_TTS_VOICES: GeminiVoiceOption[] = [
  { id: 'Aoede', label: 'Aoede (Masalcı)', desc: 'Sıcak, masalsı ve akıcı kadın sesi' },
  { id: 'Kore', label: 'Kore (Sevgi Dolu)', desc: 'Net, güven veren sıcak anlatıcı' },
  { id: 'Leda', label: 'Leda (Yumuşak)', desc: 'Genç, yumuşak ve nazik ton' },
  { id: 'Puck', label: 'Puck (Neşeli Zumi)', desc: 'Oyuncu, enerjik ve neşeli karakter' },
  { id: 'Zephyr', label: 'Zephyr (Canlı)', desc: 'Parlak, berrak ve dinamik ses' },
  { id: 'Sulafat', label: 'Sulafat (Ninni)', desc: 'Çok sakin, uyku öncesi huzurlu ton' },
];

export const GEMINI_STYLE_PRESETS: { id: string; label: string; prompt: string }[] = [
  {
    id: 'storyteller',
    label: '✨ Sıcak Masalcı',
    prompt:
      '5-7 yaşındaki bir çocuğa sevgi dolu, sıcak, masalsı ve akıcı bir Türkçe sesle oku. Diyalog kısımlarında hafifçe neşelen ve cümle aralarında doğal nefes ver:',
  },
  {
    id: 'zumi',
    label: '👽 Neşeli Zumi',
    prompt:
      'Sevimli, meraklı ve çok neşeli küçük bir uzaylı arkadaş gibi, heyecanlı ve güler yüzlü bir Türkçe tonla çocuklara seslenerek oku:',
  },
  {
    id: 'lullaby',
    label: '🌙 Uyku / Ninni',
    prompt:
      'Yatmadan önce bir çocuğa masal okur gibi çok yumuşak, yavaş, huzurlu ve rahatlatıcı bir Türkçe ses tonuyla fısıldamaya yakın sıcaklıkta oku:',
  },
  {
    id: 'theatrical',
    label: '🎭 Tiyatral',
    prompt:
      'Çocuk tiyatrosu anlatıcısı gibi canlı, ses efektlerini (Ting, Mırrr, Çın çın) vurgulayarak ve duyguları hissettirerek Türkçe oku:',
  },
];

const API_KEY_STORAGE = 'yildiz_yakiti_gemini_api_key_v1';
const TTS_CONFIG_STORAGE = 'yildiz_yakiti_gemini_tts_cfg_v1';

export interface GeminiTtsSavedConfig {
  model: GeminiTtsModel;
  voiceName: string;
  stylePrompt: string;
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
 */
function wrapPcmInWav(pcmBytes: Uint8Array, sampleRate: number = 24000, channels: number = 1): Uint8Array {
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
 * Calls the Google Gemini TTS API directly from the browser using the user's API key
 * and returns a ready-to-play `data:audio/wav;base64,...` URL.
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

  const promptText = stylePrompt?.trim()
    ? `Read aloud the following Turkish fairy-tale text only, do not reply or add commentary. Voice style instruction: ${stylePrompt.trim()}\n\n${text.trim()}`
    : `Read aloud the following Turkish fairy-tale text only:\n\n${text.trim()}`;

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
              voiceName: voiceName || 'Aoede',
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

  // If raw PCM (audio/L16 or audio/pcm), wrap in a valid RIFF/WAV header so <audio> plays it cleanly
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
// Lightweight IndexedDB Store for Custom / Gemini-Generated Page Audios
// Prevents hitting the ~5 MB localStorage quota when saving many WAV files!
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
