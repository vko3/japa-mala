// passes microphone sound to the app in small pieces. Nothing is stored
registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process(i) { const x = i[0][0]; if (x) for (let k = 0; k < x.length; k++) { this.b[this.n++] = x[k]; if (this.n === 1024) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; }
});
