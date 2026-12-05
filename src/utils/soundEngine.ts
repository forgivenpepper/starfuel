// Studio-Grade Web Audio API Synthesizer + Neural Turkish (`tr-TR-EmelNeural`) & Expressive Fairy-Tale Narrator
// Features:
// - Automatic playback of pre-generated `tr-TR-EmelNeural` neural Turkish MP3 files from `/assets/audio/voice-manifest.json`
// - Exact millisecond WordBoundary karaoke synchronization for `RoomStoryBookletModal`
// - Web Audio API Automatic Voice Mastering Chain (High-Pass 85Hz -> Warmth/Clarity EQ -> Dynamics Compressor)
// - Smart fallback to Natural/Neural browser Web Speech API for custom user-edited texts
// - Soft procedural fairy-tale music box / celesta ambience & papery page-turn SFX

import {
  generateGeminiTtsAudio,
  loadAudioFromIdb,
  loadGeminiApiKey,
  loadGeminiTtsConfig,
  saveAudioToIdb,
} from './geminiTts';
import {
  generateElevenLabsTtsAudio,
  loadElevenLabsConfig,
} from './elevenLabsTts';

type SpeakingListener = (isSpeaking: boolean) => void;

export type StoryVoicePreset = 'masalci' | 'zumi' | 'ninni';
export type LiveTtsProvider = 'elevenlabs' | 'gemini' | 'off';

export interface VoiceOptionInfo {
  name: string;
  lang: string;
  isNeural: boolean;
}

export interface StoryNarrationCallbacks {
  onWordIndex?: (wordIndex: number) => void;
  onSentenceIndex?: (sentenceIndex: number) => void;
  onComplete?: () => void;
}

interface WordTimingEntry {
  t: number; // milliseconds
  w: string;
}

interface ManifestVoiceEntry {
  url: string;
  provider?: 'gemini' | 'neural';
  words: WordTimingEntry[];
}

interface VoiceManifest {
  voice: string;
  byText: Record<string, ManifestVoiceEntry>;
}

interface NarrationSegment {
  text: string;
  wordStartIndex: number;
  wordCount: number;
  rateFactor: number;
  pitchOffset: number;
  pauseAfterMs: number;
}

const VOICE_PREFS_KEY = 'yildiz_yakiti_voice_prefs_v1';

function normalizeLookupText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ');
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private speaking: boolean = false;
  private listeners: Set<SpeakingListener> = new Set();
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  // Storyteller & Studio Voice preferences
  private voicePreset: StoryVoicePreset = 'masalci';
  private preferredVoiceName: string = '';
  private storyMusicEnabled: boolean = true;
  private liveTtsProvider: LiveTtsProvider = 'off';
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private liveCooldownUntil: number = 0;
  private memoryAudioCache: Map<string, string> = new Map();

  // Pre-generated `tr-TR-EmelNeural` MP3 manifest
  private manifest: VoiceManifest | null = null;
  private manifestPromise: Promise<VoiceManifest | null> | null = null;

  // Active narration session tracking
  private narrationSessionId: number = 0;
  private activeSegmentTimers: ReturnType<typeof setTimeout>[] = [];
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeAudioSyncRaf: number | null = null;

  // Automatic Web Audio Voice Mastering Chain (HPF -> Warmth -> Clarity -> Compressor)
  private voiceMasterInput: AudioNode | null = null;

  // Procedural Fairy-Tale Music Box loop state
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep: number = 0;
  private musicMasterGain: GainNode | null = null;
  private isMusicPlaying: boolean = false;

  constructor() {
    this.loadVoicePrefs();
    if (typeof window !== 'undefined') {
      this.ensureManifestLoaded();
      // Unlock Web AudioContext on the very first user gesture so SFX/music never stay suspended
      const unlockAudio = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      };
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      if ('speechSynthesis' in window) {
        const refresh = () => {
          this.cachedVoices = window.speechSynthesis.getVoices() || [];
        };
        refresh();
        window.speechSynthesis.onvoiceschanged = refresh;
      }
    }
  }

  private ensureManifestLoaded(): Promise<VoiceManifest | null> {
    if (this.manifest) return Promise.resolve(this.manifest);
    if (this.manifestPromise) return this.manifestPromise;

    this.manifestPromise = fetch('/assets/audio/voice-manifest.json')
      .then((res) => (res.ok ? (res.json() as Promise<VoiceManifest>) : null))
      .then((data) => {
        if (data && data.byText) {
          const normalizedByText: Record<string, ManifestVoiceEntry> = {};
          Object.entries(data.byText).forEach(([k, v]) => {
            normalizedByText[normalizeLookupText(k)] = v;
          });
          this.manifest = {
            voice: data.voice,
            byText: normalizedByText,
          };
        }
        return this.manifest;
      })
      .catch(() => null);

    return this.manifestPromise;
  }

  public hasNeuralAudioForText(text: string): boolean {
    if (!this.manifest) return false;
    return Boolean(this.manifest.byText[normalizeLookupText(text)]);
  }

  public getAudioProviderForText(text: string): 'gemini' | 'neural' | null {
    if (!this.manifest) return null;
    const entry = this.manifest.byText[normalizeLookupText(text)];
    if (!entry) return null;
    if (entry.provider === 'gemini' || entry.url.includes('gemini-')) {
      return 'gemini';
    }
    return 'neural';
  }

  private lookupNeuralAudio(text: string): ManifestVoiceEntry | null {
    if (!this.manifest) return null;
    return this.manifest.byText[normalizeLookupText(text)] || null;
  }

  private loadVoicePrefs() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(VOICE_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.voicePreset) this.voicePreset = parsed.voicePreset;
      if (typeof parsed.preferredVoiceName === 'string') {
        this.preferredVoiceName = parsed.preferredVoiceName;
      }
      if (typeof parsed.storyMusicEnabled === 'boolean') {
        this.storyMusicEnabled = parsed.storyMusicEnabled;
      }
      if (
        parsed.liveTtsProvider === 'elevenlabs' ||
        parsed.liveTtsProvider === 'gemini' ||
        parsed.liveTtsProvider === 'off'
      ) {
        this.liveTtsProvider = parsed.liveTtsProvider;
      } else if (loadElevenLabsConfig().apiKey) {
        this.liveTtsProvider = 'elevenlabs';
      }
    } catch {
      // ignore
    }
  }

  private saveVoicePrefs() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        VOICE_PREFS_KEY,
        JSON.stringify({
          voicePreset: this.voicePreset,
          preferredVoiceName: this.preferredVoiceName,
          storyMusicEnabled: this.storyMusicEnabled,
          liveTtsProvider: this.liveTtsProvider,
        })
      );
    } catch {
      // ignore
    }
  }

  public getLiveTtsProvider(): LiveTtsProvider {
    return this.liveTtsProvider;
  }

  public setLiveTtsProvider(provider: LiveTtsProvider) {
    this.liveTtsProvider = provider;
    this.saveVoicePrefs();
  }

  /**
   * Checks IndexedDB / memory cache for a previously live-synthesized natural studio voice,
   * or synthesizes one on-the-fly with ElevenLabs / Gemini 2.5 Director TTS and caches it!
   */
  private async tryLiveStudioVoice(
    text: string,
    sessionId: number,
    callbacks?: StoryNarrationCallbacks
  ): Promise<boolean> {
    if (this.liveTtsProvider === 'off' || this.muted) return false;
    const normKey = normalizeLookupText(text);
    const cacheKey = `live::${this.liveTtsProvider}::${normKey}`;

    // 1. Instant memory or IndexedDB hit
    let cachedUrl = this.memoryAudioCache.get(cacheKey) || (await loadAudioFromIdb(cacheKey));
    if (cachedUrl) {
      this.memoryAudioCache.set(cacheKey, cachedUrl);
      if (this.narrationSessionId !== sessionId) return true;
      this.playMasteredAudio(cachedUrl, sessionId, 1.0, text, undefined, callbacks);
      return true;
    }

    // Respect rate-limit cooldown if API recently returned 429
    if (Date.now() < this.liveCooldownUntil) {
      return false;
    }

    try {
      const elCfg = loadElevenLabsConfig();
      const geminiKey = loadGeminiApiKey();

      if (this.liveTtsProvider === 'elevenlabs' && elCfg.apiKey) {
        const res = await generateElevenLabsTtsAudio({ text });
        if (res.audioDataUrl) {
          this.memoryAudioCache.set(cacheKey, res.audioDataUrl);
          saveAudioToIdb(cacheKey, res.audioDataUrl);
          if (this.narrationSessionId !== sessionId) return true;
          this.playMasteredAudio(res.audioDataUrl, sessionId, 1.0, text, undefined, callbacks);
          return true;
        }
      } else if (this.liveTtsProvider === 'gemini' && geminiKey) {
        const gCfg = loadGeminiTtsConfig();
        const res = await generateGeminiTtsAudio({
          apiKey: geminiKey,
          text,
          voiceName: gCfg.voiceName,
          stylePrompt: gCfg.stylePrompt,
          model: gCfg.model,
        });
        if (res.audioDataUrl) {
          this.memoryAudioCache.set(cacheKey, res.audioDataUrl);
          saveAudioToIdb(cacheKey, res.audioDataUrl);
          if (this.narrationSessionId !== sessionId) return true;
          this.playMasteredAudio(res.audioDataUrl, sessionId, 1.0, text, undefined, callbacks);
          return true;
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate')) {
        this.liveCooldownUntil = Date.now() + 25000;
      }
    }
    return false;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Builds a studio-grade automatic voice mastering bus:
   * High-Pass (85Hz) -> Warmth Low-Shelf (+2dB @ 220Hz) -> Presence Peak (+2.2dB @ 3.1kHz) -> Gentle Compressor
   */
  private getVoiceMasteringInput(): AudioNode | null {
    const ctx = this.getContext();
    if (!ctx) return null;
    if (this.voiceMasterInput) return this.voiceMasterInput;

    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.setValueAtTime(85, ctx.currentTime);

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowshelf';
    warmth.frequency.setValueAtTime(220, ctx.currentTime);
    warmth.gain.setValueAtTime(2.0, ctx.currentTime);

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.setValueAtTime(3100, ctx.currentTime);
    presence.Q.setValueAtTime(1.1, ctx.currentTime);
    presence.gain.setValueAtTime(2.2, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(16, ctx.currentTime);
    compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
    compressor.attack.setValueAtTime(0.008, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);

    hpf.connect(warmth);
    warmth.connect(presence);
    presence.connect(compressor);
    compressor.connect(ctx.destination);

    this.voiceMasterInput = hpf;
    return this.voiceMasterInput;
  }

  private setSpeakingState(next: boolean) {
    this.speaking = next;
    this.listeners.forEach((fn) => fn(next));
    this.updateMusicDucking();
  }

  public subscribeSpeaking(fn: SpeakingListener): () => void {
    this.listeners.add(fn);
    fn(this.speaking);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public getVoicePreset(): StoryVoicePreset {
    return this.voicePreset;
  }

  public setVoicePreset(preset: StoryVoicePreset) {
    this.voicePreset = preset;
    this.saveVoicePrefs();
  }

  public getPreferredVoiceName(): string {
    return this.preferredVoiceName;
  }

  public setPreferredVoiceName(name: string) {
    this.preferredVoiceName = name;
    this.saveVoicePrefs();
  }

  public isStoryMusicEnabled(): boolean {
    return this.storyMusicEnabled;
  }

  public setStoryMusicEnabled(enabled: boolean) {
    this.storyMusicEnabled = enabled;
    this.saveVoicePrefs();
    if (!enabled) {
      this.stopStoryMusic();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopNarration();
      this.stopStoryMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private scoreTurkishVoice(v: SpeechSynthesisVoice): number {
    const lang = v.lang.toLowerCase();
    const name = v.name.toLowerCase();
    if (!lang.startsWith('tr') && !name.includes('turkish') && !name.includes('türkçe')) {
      return -1;
    }

    let score = 10;
    if (name.includes('natural') || name.includes('neural')) score += 60;
    if (name.includes('emel')) score += 45;
    if (name.includes('online')) score += 30;
    if (name.includes('google')) score += 35;
    if (name.includes('yelda') || name.includes('enhanced') || name.includes('premium')) score += 40;
    if (name.includes('seda') || name.includes('filiz') || name.includes('aylin')) score += 25;
    if (name.includes('ahmet')) score += 18;
    if (name.includes('tolga')) score -= 8;
    if (!v.localService) score += 8;
    return score;
  }

  public getAvailableTurkishVoices(): VoiceOptionInfo[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const raw = window.speechSynthesis.getVoices();
    if (raw && raw.length > 0) {
      this.cachedVoices = raw;
    }
    return this.cachedVoices
      .map((v) => ({ v, score: this.scoreTurkishVoice(v) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map(({ v, score }) => ({
        name: v.name,
        lang: v.lang,
        isNeural: score >= 45,
      }));
  }

  private pickBestTurkishVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const raw = window.speechSynthesis.getVoices();
    if (raw && raw.length > 0) {
      this.cachedVoices = raw;
    }
    if (this.preferredVoiceName) {
      const exact = this.cachedVoices.find((v) => v.name === this.preferredVoiceName);
      if (exact) return exact;
    }

    const ranked = this.cachedVoices
      .map((v) => ({ v, score: this.scoreTurkishVoice(v) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score);

    return ranked.length > 0 ? ranked[0].v : null;
  }

  private getPresetBaseParams(isStoryMode: boolean): { rate: number; pitch: number } {
    switch (this.voicePreset) {
      case 'zumi':
        return isStoryMode ? { rate: 0.95, pitch: 1.22 } : { rate: 0.98, pitch: 1.24 };
      case 'ninni':
        return isStoryMode ? { rate: 0.80, pitch: 0.96 } : { rate: 0.86, pitch: 1.0 };
      case 'masalci':
      default:
        return isStoryMode ? { rate: 0.89, pitch: 1.07 } : { rate: 0.94, pitch: 1.10 };
    }
  }

  private getNeuralPlaybackRate(_isStoryMode: boolean, _isNaturalStudioAudio: boolean = false): number {
    // Keep strictly 1.0x for natural un-warped playback (zero metallic browser time-stretch artifacts!)
    return this.voicePreset === 'ninni' ? 0.95 : 1.0;
  }

  private clearNarrationTimers() {
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    this.activeSegmentTimers.forEach((t) => clearTimeout(t));
    this.activeSegmentTimers = [];
    if (this.activeAudioSyncRaf !== null) {
      cancelAnimationFrame(this.activeAudioSyncRaf);
      this.activeAudioSyncRaf = null;
    }
  }

  /** Cleanly stops all active audio & speech synthesis */
  public stopNarration() {
    this.narrationSessionId += 1;
    this.clearNarrationTimers();

    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.pause();
        this.activeAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    this.setSpeakingState(false);
  }

  /**
   * Plays an MP3/WAV audio file (Gemini 2.5 Flash TTS, `tr-TR-EmelNeural`, or user-recorded audio)
   * directly via HTMLAudioElement so AudioContext suspension can NEVER mute playback,
   * with real-time frame-accurate karaoke word highlighting!
   */
  private playMasteredAudio(
    audioUrl: string,
    sessionId: number,
    playbackRate: number,
    textForWords: string,
    exactWordTimings?: WordTimingEntry[],
    callbacks?: StoryNarrationCallbacks,
    onErrorFallback?: () => void
  ) {
    try {
      const audio = new Audio(audioUrl);
      audio.volume = 0.98;
      audio.playbackRate = playbackRate;
      this.activeAudioEl = audio;
      this.setSpeakingState(true);

      const displayWords = textForWords.trim().split(/\s+/).filter(Boolean);
      const isGeminiWav = audioUrl.includes('gemini-') || audioUrl.startsWith('data:audio/');
      const hasExactTimings = Boolean(
        !isGeminiWav && exactWordTimings && exactWordTimings.length > 0
      );

      // Real-time frame-accurate karaoke sync loop
      const syncLoop = () => {
        if (this.narrationSessionId !== sessionId || !this.activeAudioEl) return;
        const currentMs = audio.currentTime * 1000;

        if (hasExactTimings && exactWordTimings) {
          let activeIdx = 0;
          for (let i = 0; i < exactWordTimings.length; i++) {
            if (currentMs >= exactWordTimings[i].t) {
              activeIdx = i;
            } else {
              break;
            }
          }
          // Map neural WordBoundary index proportionally if punctuation splits slightly differ
          const mappedIdx =
            exactWordTimings.length === displayWords.length
              ? activeIdx
              : Math.min(
                  displayWords.length - 1,
                  Math.round(
                    (activeIdx / Math.max(1, exactWordTimings.length - 1)) *
                      Math.max(0, displayWords.length - 1)
                  )
                );
          callbacks?.onWordIndex?.(mappedIdx);
        } else if (displayWords.length > 0 && isFinite(audio.duration) && audio.duration > 0) {
          const ratio = Math.min(0.999, Math.max(0, audio.currentTime / audio.duration));
          callbacks?.onWordIndex?.(Math.floor(ratio * displayWords.length));
        }

        if (!audio.paused && !audio.ended) {
          this.activeAudioSyncRaf = requestAnimationFrame(syncLoop);
        }
      };

      audio.onplay = () => {
        if (this.narrationSessionId === sessionId) {
          this.setSpeakingState(true);
          this.activeAudioSyncRaf = requestAnimationFrame(syncLoop);
        }
      };

      audio.onended = () => {
        if (this.narrationSessionId !== sessionId) return;
        this.clearNarrationTimers();
        this.activeAudioEl = null;
        this.setSpeakingState(false);
        callbacks?.onWordIndex?.(-1);
        callbacks?.onComplete?.();
      };

      audio.onerror = () => {
        if (this.narrationSessionId !== sessionId) return;
        this.clearNarrationTimers();
        this.activeAudioEl = null;
        if (onErrorFallback) {
          onErrorFallback();
        } else {
          this.setSpeakingState(false);
          callbacks?.onWordIndex?.(-1);
          callbacks?.onComplete?.();
        }
      };

      audio.play().catch(() => {
        if (this.narrationSessionId === sessionId && onErrorFallback) {
          onErrorFallback();
        }
      });
    } catch {
      if (onErrorFallback) onErrorFallback();
    }
  }

  private buildStorySegments(text: string): NarrationSegment[] {
    const clean = text.trim();
    if (!clean) return [];

    const rawParts = clean
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const segments: NarrationSegment[] = [];
    let runningWordIndex = 0;

    rawParts.forEach((part, idx) => {
      const words = part.split(/\s+/).filter(Boolean);
      const lower = part.toLowerCase();

      let rateFactor = 1.0;
      let pitchOffset = 0.0;
      let pauseAfterMs = 340;

      if (lower.includes('bir varmış') || (idx === 0 && lower.startsWith('bir '))) {
        rateFactor = 0.92;
        pitchOffset = 0.03;
        pauseAfterMs = 430;
      }
      if (part.includes('“') || part.includes('"') || part.includes('‘')) {
        pitchOffset += 0.09;
        rateFactor = 0.98;
        pauseAfterMs = 360;
      }
      if (part.endsWith('!')) {
        pitchOffset += 0.07;
        rateFactor = Math.min(1.04, rateFactor + 0.03);
        pauseAfterMs = 380;
      }
      if (part.endsWith('?')) {
        pitchOffset += 0.08;
        rateFactor = 0.95;
        pauseAfterMs = 420;
      }
      if (part.endsWith('...') || part.endsWith('…')) {
        rateFactor = 0.88;
        pauseAfterMs = 520;
      }

      segments.push({
        text: part,
        wordStartIndex: runningWordIndex,
        wordCount: words.length,
        rateFactor,
        pitchOffset,
        pauseAfterMs,
      });

      runningWordIndex += words.length;
    });

    return segments;
  }

  /**
   * Speaks an in-game Zumi prompt — automatically uses pre-generated `tr-TR-EmelNeural` MP3
   * if available in `/assets/audio/voice-manifest.json`, else falls back cleanly to browser TTS.
   */
  public speakTurkish(text: string) {
    this.stopNarration();

    if (this.muted || typeof window === 'undefined' || !text.trim()) {
      return;
    }

    const sessionId = this.narrationSessionId;

    const run = (manifest: VoiceManifest | null) => {
      if (this.narrationSessionId !== sessionId) return;

      const neuralMatch = manifest?.byText[normalizeLookupText(text)];
      const isStudioHumanMatch = Boolean(
        neuralMatch &&
          (neuralMatch.provider === 'gemini' ||
            neuralMatch.url.includes('gemini-') ||
            neuralMatch.url.includes('eleven-'))
      );

      if (neuralMatch && !this.preferredVoiceName && (isStudioHumanMatch || this.liveTtsProvider !== 'elevenlabs')) {
        this.playMasteredAudio(
          neuralMatch.url,
          sessionId,
          this.getNeuralPlaybackRate(false, isStudioHumanMatch),
          text,
          neuralMatch.words,
          undefined,
          () => this.speakViaBrowserTTS(text, sessionId)
        );
        return;
      }

      // If missing from pre-generated manifest (e.g., new galaxy/level line) or user enabled ElevenLabs,
      // try cached/live realistic studio TTS before falling back to browser TTS!
      this.tryLiveStudioVoice(text, sessionId).then((played) => {
        if (!played && this.narrationSessionId === sessionId) {
          if (neuralMatch) {
            this.playMasteredAudio(
              neuralMatch.url,
              sessionId,
              1.0,
              text,
              neuralMatch.words,
              undefined,
              () => this.speakViaBrowserTTS(text, sessionId)
            );
          } else {
            this.speakViaBrowserTTS(text, sessionId);
          }
        }
      });
    };

    if (this.manifest) {
      run(this.manifest);
    } else {
      this.ensureManifestLoaded().then(run);
    }
  }

  private speakViaBrowserTTS(text: string, sessionId: number) {
    if (this.narrationSessionId !== sessionId || this.muted) return;

    const base = this.getPresetBaseParams(false);
    const estimatedMs = Math.min(7500, Math.max(1600, text.length * 70));

    this.setSpeakingState(true);
    this.fallbackTimer = setTimeout(() => {
      if (this.narrationSessionId === sessionId) {
        this.setSpeakingState(false);
      }
    }, estimatedMs);

    if (!('speechSynthesis' in window)) return;

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';
      utterance.rate = base.rate;
      utterance.pitch = base.pitch;
      utterance.volume = 0.96;

      const bestVoice = this.pickBestTurkishVoice();
      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      utterance.onstart = () => {
        if (this.narrationSessionId === sessionId) {
          this.setSpeakingState(true);
        }
      };
      utterance.onend = () => {
        if (this.narrationSessionId === sessionId) {
          this.clearNarrationTimers();
          this.setSpeakingState(false);
        }
      };
      utterance.onerror = () => {
        if (this.narrationSessionId === sessionId) {
          this.clearNarrationTimers();
          this.setSpeakingState(false);
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      // Fallback timer handles speaking animation
    }
  }

  /**
   * Studio-Grade Fairy-Tale Page Narration!
   * Priority Order:
   * 1. User's custom recorded/uploaded audio (`customAudioUrl`)
   * 2. Pre-generated `tr-TR-EmelNeural` Neural Turkish MP3 with exact millisecond WordBoundary karaoke timestamps!
   * 3. Expressive sentence-by-sentence browser Turkish TTS fallback (for newly edited custom texts)
   */
  public narrateStoryPage(
    text: string,
    customAudioUrl?: string,
    callbacks?: StoryNarrationCallbacks
  ) {
    this.stopNarration();

    if (this.muted || typeof window === 'undefined') {
      callbacks?.onWordIndex?.(-1);
      return;
    }

    const sessionId = this.narrationSessionId;

    // Priority 1: User-recorded microphone audio, uploaded MP3, or Gemini TTS WAV
    if (customAudioUrl && customAudioUrl.trim() && customAudioUrl !== '__idb__') {
      this.playMasteredAudio(
        customAudioUrl,
        sessionId,
        1.0,
        text,
        undefined,
        callbacks,
        () => this.narrateStoryPage(text, undefined, callbacks)
      );
      return;
    }

    const runWithManifest = (manifest: VoiceManifest | null) => {
      if (this.narrationSessionId !== sessionId) return;

      // Priority 2: Pre-generated 24kHz Gemini / ElevenLabs / Neural audio
      const neuralMatch = manifest?.byText[normalizeLookupText(text)];
      const isStudioHumanMatch = Boolean(
        neuralMatch &&
          (neuralMatch.provider === 'gemini' ||
            neuralMatch.url.includes('gemini-') ||
            neuralMatch.url.includes('eleven-'))
      );

      if (neuralMatch && !this.preferredVoiceName && (isStudioHumanMatch || this.liveTtsProvider !== 'elevenlabs')) {
        this.playMasteredAudio(
          neuralMatch.url,
          sessionId,
          this.getNeuralPlaybackRate(true, isStudioHumanMatch),
          text,
          neuralMatch.words,
          callbacks,
          () => this.narrateStoryViaBrowserTTS(text, sessionId, callbacks)
        );
        return;
      }

      // Priority 3: Cached or Live Realistic Studio Voice (ElevenLabs / Gemini 2.5 Director)
      this.tryLiveStudioVoice(text, sessionId, callbacks).then((played) => {
        if (!played && this.narrationSessionId === sessionId) {
          if (neuralMatch) {
            this.playMasteredAudio(
              neuralMatch.url,
              sessionId,
              1.0,
              text,
              neuralMatch.words,
              callbacks,
              () => this.narrateStoryViaBrowserTTS(text, sessionId, callbacks)
            );
          } else {
            this.narrateStoryViaBrowserTTS(text, sessionId, callbacks);
          }
        }
      });
    };

    if (this.manifest) {
      runWithManifest(this.manifest);
    } else {
      this.ensureManifestLoaded().then(runWithManifest);
    }
  }

  private narrateStoryViaBrowserTTS(
    text: string,
    sessionId: number,
    callbacks?: StoryNarrationCallbacks
  ) {
    if (this.narrationSessionId !== sessionId) return;

    const segments = this.buildStorySegments(text);
    if (segments.length === 0) {
      callbacks?.onComplete?.();
      return;
    }

    const base = this.getPresetBaseParams(true);
    const bestVoice = this.pickBestTurkishVoice();
    const hasSpeech = 'speechSynthesis' in window;

    this.setSpeakingState(true);

    const speakSegmentAt = (segIdx: number) => {
      if (this.narrationSessionId !== sessionId) return;

      if (segIdx >= segments.length) {
        this.clearNarrationTimers();
        this.setSpeakingState(false);
        callbacks?.onWordIndex?.(-1);
        callbacks?.onComplete?.();
        return;
      }

      const seg = segments[segIdx];
      callbacks?.onSentenceIndex?.(segIdx);
      callbacks?.onWordIndex?.(seg.wordStartIndex);

      const segRate = Math.max(0.72, Math.min(1.18, base.rate * seg.rateFactor));
      const segPitch = Math.max(0.82, Math.min(1.38, base.pitch + seg.pitchOffset));

      const estimatedSegMs = Math.max(
        950,
        Math.round((seg.text.length * 64) / segRate)
      );
      const msPerWord = estimatedSegMs / Math.max(1, seg.wordCount);

      let boundaryFired = false;
      const segWordTimers: ReturnType<typeof setTimeout>[] = [];

      for (let w = 1; w < seg.wordCount; w++) {
        const t = setTimeout(() => {
          if (this.narrationSessionId === sessionId && !boundaryFired) {
            callbacks?.onWordIndex?.(seg.wordStartIndex + w);
          }
        }, Math.round(w * msPerWord));
        segWordTimers.push(t);
        this.activeSegmentTimers.push(t);
      }

      const advanceToNext = () => {
        segWordTimers.forEach((t) => clearTimeout(t));
        if (this.narrationSessionId !== sessionId) return;
        const pauseTimer = setTimeout(() => {
          if (this.narrationSessionId === sessionId) {
            speakSegmentAt(segIdx + 1);
          }
        }, seg.pauseAfterMs);
        this.activeSegmentTimers.push(pauseTimer);
      };

      if (!hasSpeech) {
        const simEnd = setTimeout(advanceToNext, estimatedSegMs);
        this.activeSegmentTimers.push(simEnd);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(seg.text);
        utterance.lang = 'tr-TR';
        utterance.rate = segRate;
        utterance.pitch = segPitch;
        utterance.volume = 0.98;
        if (bestVoice) {
          utterance.voice = bestVoice;
        }

        utterance.onboundary = (event) => {
          if (this.narrationSessionId !== sessionId) return;
          if (event.name === 'word' || typeof event.charIndex === 'number') {
            boundaryFired = true;
            const before = seg.text.slice(0, event.charIndex).trim();
            const localWordIdx = before ? before.split(/\s+/).length : 0;
            callbacks?.onWordIndex?.(
              Math.min(seg.wordStartIndex + seg.wordCount - 1, seg.wordStartIndex + localWordIdx)
            );
          }
        };

        const watchdog = setTimeout(() => {
          if (this.narrationSessionId === sessionId) {
            advanceToNext();
          }
        }, estimatedSegMs + 3200);
        this.activeSegmentTimers.push(watchdog);

        utterance.onend = () => {
          clearTimeout(watchdog);
          advanceToNext();
        };
        utterance.onerror = () => {
          clearTimeout(watchdog);
          advanceToNext();
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        const simEnd = setTimeout(advanceToNext, estimatedSegMs);
        this.activeSegmentTimers.push(simEnd);
      }
    };

    speakSegmentAt(0);
  }

  /** Soft Fairy-Tale Music Box & Harp Ambience */
  public startStoryMusic() {
    if (this.muted || !this.storyMusicEnabled || this.isMusicPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    const master = ctx.createGain();
    master.gain.setValueAtTime(this.speaking ? 0.022 : 0.044, ctx.currentTime);
    master.connect(ctx.destination);
    this.musicMasterGain = master;

    const melody = [
      349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0,
      349.23, 523.25, 698.46, 659.25, 587.33, 440.0, 523.25, 392.0,
    ];

    const playNote = () => {
      if (!this.isMusicPlaying || this.muted || !this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep += 1;

      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      const harmGain = this.ctx.createGain();
      harmGain.gain.setValueAtTime(0.18, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.65, now + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

      osc.connect(noteGain);
      harmonic.connect(harmGain);
      harmGain.connect(noteGain);
      noteGain.connect(this.musicMasterGain);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 1.4);
      harmonic.stop(now + 1.4);
    };

    playNote();
    this.musicTimer = setInterval(playNote, 680);
  }

  private updateMusicDucking() {
    if (!this.ctx || !this.musicMasterGain || !this.isMusicPlaying) return;
    const now = this.ctx.currentTime;
    const target = this.speaking ? 0.018 : 0.044;
    try {
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.linearRampToValueAtTime(target, now + 0.25);
    } catch {
      // ignore
    }
  }

  public stopStoryMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMasterGain && this.ctx) {
      try {
        this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.15);
      } catch {
        // ignore
      }
      this.musicMasterGain = null;
    }
  }

  /** Crisp storybook paper page-turn rustle + tiny golden sparkle chime */
  public playPageTurn() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.16);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.2);

    chimeGain.gain.setValueAtTime(0.001, now + 0.09);
    chimeGain.gain.linearRampToValueAtTime(0.08, now + 0.11);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    osc.start(now + 0.09);
    osc.stop(now + 0.36);
  }

  /** Soft harp glissando when opening a fairy-tale book */
  public playBookOpenHarp() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const harpNotes = [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5];
    harpNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  /** Soft bubble pop when picking up an item */
  public playPickup() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.09);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Soft magical sparkle sound when interacting with room props */
  public playSparkleAction() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  /** Cute cat meow / purr trill when tapping the sleeping ginger cat */
  public playCatMeow() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.32);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  /** Cuckoo clock two-note woodblock chime */
  public playCuckooClock() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [659.25, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.18;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    });
  }

  /** Warm marimba/bell chime when dropping an item into the right target */
  public playCorrectDrop(comboStep: number = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchMultiplier = Math.pow(1.03, Math.min(comboStep, 8));
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = idx === 3 ? 'triangle' : 'sine';
      const startTime = now + idx * 0.055;
      const duration = 0.28;

      osc.frequency.setValueAtTime(freq * pitchMultiplier, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.15 - idx * 0.02, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    });
  }

  /** Gentle, non-punitive soft spring bounce when an item returns to its spot */
  public playGentleBounce() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(285, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.28);
  }

  /** Magical cosmic whoosh when entering a Black Hole portal */
  public playPortalWarp() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chords = [261.63, 329.63, 392.0, 523.25, 659.25];

    chords.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const startTime = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq * 0.85, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, startTime + 0.55);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.09, startTime + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.62);
    });
  }

  /** Soft locked portal tap sound */
  public playLockedTap() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [392, 349.23].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.09;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  /** Joyful fanfare when all items in the room are cleaned up */
  public playMissionComplete() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const melody = [
      { freq: 523.25, delay: 0, dur: 0.16 },
      { freq: 659.25, delay: 0.13, dur: 0.16 },
      { freq: 783.99, delay: 0.26, dur: 0.16 },
      { freq: 1046.5, delay: 0.4, dur: 0.45 },
      { freq: 1318.5, delay: 0.55, dur: 0.55 },
    ];

    melody.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + note.delay;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + note.dur + 0.02);
    });
  }

  /** Sparkling fuel stream tick when Star Fuel fills the spaceship bar */
  public playFuelChargeTick(step: number = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 440 + step * 38;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.11);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.14);
  }
}

export const soundEngine = new SoundEngine();
