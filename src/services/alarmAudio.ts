/**
 * Engine Audio Alarm v1.1.2
 * - Sumber utama: berkas media alarm 10 detik (/assets/aistudio/...mp4)
 * - Fallback otomatis: Web Audio API apabila autoplay/codec media dibatasi
 * - Volume TIDAK dikunci permanen agar pengguna tetap dapat menurunkan volume perangkat
 * - Berhenti otomatis tepat saat durasi selesai (5 detik / 10 detik) atau saat dihentikan
 */

export const ALARM_MEDIA_SRC =
  '/assets/aistudio/59daf06a4b8e1d53f8b7d2c466139b15_1796992473566_e9a8f9dc.mp4';

export const BACK_ALARM_DURATION_MS = 5000;
export const HOME_EXIT_ALARM_DURATION_MS = 15000;

export type AlarmMode = 'none' | 'back_5s' | 'exit_15s';

class ExamAlarmAudioEngine {
  private mediaEl: HTMLVideoElement | null = null;
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillator: OscillatorNode | null = null;
  private modulatorInterval: number | null = null;
  private cycleTimer: number | null = null;
  private mode: AlarmMode = 'none';
  private fallbackActive = false;
  private activeToken = 0;

  private ensureMediaElement(): HTMLVideoElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.mediaEl) {
      const video = document.createElement('video');
      video.src = ALARM_MEDIA_SRC;
      video.preload = 'auto';
      video.playsInline = true;
      video.muted = false;
      video.volume = 1.0;
      video.style.display = 'none';
      video.setAttribute('aria-hidden', 'true');
      document.body.appendChild(video);
      this.mediaEl = video;
    }
    return this.mediaEl;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public primeAudio(): void {
    const media = this.ensureMediaElement();
    if (media) {
      media.load();
    }
    this.ensureAudioContext();
  }

  public getMode(): AlarmMode {
    return this.mode;
  }

  public isPlaying(): boolean {
    return this.mode !== 'none';
  }

  private startWebAudioFallback(expectedToken: number): void {
    if (this.fallbackActive || this.activeToken !== expectedToken || this.mode === 'none') {
      return;
    }
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    this.fallbackActive = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.85, ctx.currentTime);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(860, ctx.currentTime);
    osc.connect(gain);
    osc.start();

    this.masterGain = gain;
    this.oscillator = osc;

    let highTone = false;
    this.modulatorInterval = window.setInterval(() => {
      if (
        !this.oscillator ||
        !this.audioCtx ||
        !this.fallbackActive ||
        this.activeToken !== expectedToken
      ) {
        return;
      }
      highTone = !highTone;
      this.oscillator.frequency.setTargetAtTime(
        highTone ? 1120 : 820,
        this.audioCtx.currentTime,
        0.03
      );
    }, 280);
  }

  private stopWebAudioFallback(): void {
    this.fallbackActive = false;
    if (this.modulatorInterval !== null) {
      window.clearInterval(this.modulatorInterval);
      this.modulatorInterval = null;
    }
    if (this.oscillator) {
      try {
        this.oscillator.stop();
        this.oscillator.disconnect();
      } catch {
        // Abaikan jika sudah berhenti
      }
      this.oscillator = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Abaikan
      }
      this.masterGain = null;
    }
  }

  private clearCycleTimer(): void {
    if (this.cycleTimer !== null) {
      window.clearTimeout(this.cycleTimer);
      this.cycleTimer = null;
    }
  }

  private playMediaOnce(loopUntilTimerEnds: boolean, expectedToken: number): void {
    const media = this.ensureMediaElement();
    if (!media) {
      this.startWebAudioFallback(expectedToken);
      return;
    }

    media.loop = loopUntilTimerEnds;
    media.muted = false;
    media.volume = 1.0;
    try {
      media.currentTime = 0;
    } catch {
      // Abaikan jika metadata belum termuat
    }

    const playPromise = media.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (this.mode !== 'none' && this.activeToken === expectedToken) {
          this.startWebAudioFallback(expectedToken);
        }
      });
    }
  }

  /**
   * Uji alarm diagnostik 5 detik.
   */
  public playBackWarning5s(onComplete?: () => void): void {
    if (this.mode === 'exit_15s') return;

    this.clearCycleTimer();
    this.stopWebAudioFallback();
    this.activeToken += 1;
    const token = this.activeToken;
    this.mode = 'back_5s';
    this.playMediaOnce(false, token);

    this.cycleTimer = window.setTimeout(() => {
      if (this.mode === 'back_5s' && this.activeToken === token) {
        this.stopAlarm();
        onComplete?.();
      }
    }, BACK_ALARM_DURATION_MS);
  }

  /**
   * Tombol Home / Keluar Aplikasi (1x percobaan = bunyi kuat 15 detik)
   * atau percobaan keluar ringan > 5 kali:
   * Bunyikan alarm kuat 15 detik (15000 ms). Jika masih di luar aplikasi setelah 15 detik,
   * ulangi siklus 15 detik hingga kembali atau sesi diakhiri.
   */
  public playScreenExit15s(
    shouldRepeatAfterCycle?: () => boolean,
    onComplete?: () => void,
    durationMs: number = HOME_EXIT_ALARM_DURATION_MS
  ): void {
    this.clearCycleTimer();
    this.stopWebAudioFallback();
    this.activeToken += 1;
    const token = this.activeToken;
    this.mode = 'exit_15s';

    const runCycle = () => {
      if (this.mode !== 'exit_15s' || this.activeToken !== token) return;
      this.playMediaOnce(true, token);

      this.cycleTimer = window.setTimeout(() => {
        if (this.mode !== 'exit_15s' || this.activeToken !== token) return;
        if (shouldRepeatAfterCycle?.()) {
          runCycle();
        } else {
          this.stopAlarm();
          onComplete?.();
        }
      }, durationMs);
    };

    runCycle();
  }

  public playScreenExit10s(
    shouldRepeatAfterCycle: () => boolean,
    onComplete?: () => void
  ): void {
    this.playScreenExit15s(shouldRepeatAfterCycle, onComplete, HOME_EXIT_ALARM_DURATION_MS);
  }

  public stopAlarm(): void {
    this.activeToken += 1;
    this.mode = 'none';
    this.clearCycleTimer();

    if (this.mediaEl) {
      try {
        this.mediaEl.pause();
        this.mediaEl.currentTime = 0;
        this.mediaEl.loop = false;
      } catch {
        // Abaikan
      }
    }

    this.stopWebAudioFallback();
  }
}

export const examAlarmAudio = new ExamAlarmAudioEngine();
