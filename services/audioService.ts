
class AudioService {
  private context: AudioContext | null = null;
  private noiseNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private gainNode: GainNode | null = null;
  private isRunning: boolean = false;

  constructor() {}

  async init() {
    if (this.context) return;
    this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.gainNode = this.context.createGain();
    this.gainNode.connect(this.context.destination);
    this.gainNode.gain.value = 0.2; // Base noise level
  }

  startNoise() {
    if (!this.context || this.isRunning) return;
    
    // ScriptProcessor is legacy but reliable for simple white noise here
    const bufferSize = 4096;
    const noise = this.context.createScriptProcessor(bufferSize, 1, 1);
    noise.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
    };

    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1000;
    filter.Q.value = 1;

    noise.connect(filter);
    filter.connect(this.gainNode!);
    this.noiseNode = noise;
    this.isRunning = true;
  }

  stopNoise() {
    if (this.noiseNode) {
      this.noiseNode.disconnect();
      this.noiseNode = null;
    }
    this.isRunning = false;
  }

  // Simulates a broken "blip" of a voice
  playFragment() {
    if (!this.context || !this.isRunning) return;
    
    const duration = 0.1 + Math.random() * 0.4;
    const osc = this.context.createOscillator();
    const g = this.context.createGain();
    
    osc.type = Math.random() > 0.5 ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(100 + Math.random() * 400, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50 + Math.random() * 100, this.context.currentTime + duration);

    g.gain.setValueAtTime(0, this.context.currentTime);
    g.gain.linearRampToValueAtTime(0.5, this.context.currentTime + 0.05);
    g.gain.linearRampToValueAtTime(0, this.context.currentTime + duration);

    const dist = this.context.createWaveShaper();
    dist.curve = this.makeDistortionCurve(400);

    osc.connect(dist);
    dist.connect(g);
    g.connect(this.gainNode!);

    osc.start();
    osc.stop(this.context.currentTime + duration);
  }

  private makeDistortionCurve(amount: number) {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  setVolume(val: number) {
    if (this.gainNode) {
      this.gainNode.gain.setTargetAtTime(val, this.context!.currentTime, 0.1);
    }
  }
}

export const audioService = new AudioService();
