// Voice announcer using original HUIT-AIMS-v4-LOCKED mp3 clips + tactile tap click

export class ScoreAnnouncer {
  constructor() {
    this.muted = false;
    this.queue = [];
    this.playing = false;
    this.currentAudio = null;
    this._tapCtx = null;
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.muted) this.stop();
  }

  stop() {
    this.queue = [];
    this.playing = false;
    if (this.currentAudio) {
      try { this.currentAudio.pause(); this.currentAudio.currentTime = 0; } catch (_) {}
      this.currentAudio = null;
    }
  }

  playTap() {
    try {
      if (navigator.vibrate) navigator.vibrate(14);
    } catch (_) {}
    if (this.muted) return;
    try {
      if (!this._tapCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) this._tapCtx = new Ctx();
      }
      if (!this._tapCtx) return;
      if (this._tapCtx.state === 'suspended') this._tapCtx.resume().catch(() => {});
      const now = this._tapCtx.currentTime;
      const osc = this._tapCtx.createOscillator();
      const gain = this._tapCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.032);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      osc.connect(gain).connect(this._tapCtx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch (_) {}
  }

  enqueue(urls) {
    if (this.muted) return;
    for (const u of urls) this.queue.push(u);
    if (!this.playing) this._next();
  }

  _next() {
    if (this.muted || !this.queue.length) {
      this.playing = false;
      this.currentAudio = null;
      return;
    }
    this.playing = true;
    const url = this.queue.shift();
    const audio = new Audio(url);
    this.currentAudio = audio;
    const done = () => {
      if (this.currentAudio === audio) this.currentAudio = null;
      this._next();
    };
    audio.addEventListener('ended', done, { once: true });
    audio.addEventListener('error', done, { once: true });
    audio.play().catch(done);
  }

  playShot(score) {
    const s = Math.max(0, Math.min(10, Math.round(Number(score) || 0)));
    const file = s >= 5 ? `so-${String(s).padStart(2, '0')}.mp3` : 'so-00.mp3';
    this.enqueue([
      './assets/audio/ak-shot-single.mp3',
      `./assets/audio/shot-scores/${file}`,
    ]);
  }

  playTotal(total) {
    const t = Math.max(0, Math.min(30, Math.round(Number(total) || 0)));
    const file = t >= 5 ? `tong-${String(t).padStart(2, '0')}.mp3` : 'tong-00.mp3';
    this.enqueue([
      './assets/audio/score-phrases/ban.mp3',
      `./assets/audio/score-phrases/${file}`,
    ]);
  }
}
