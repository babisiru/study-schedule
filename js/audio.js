let audioCtx = null;
let ambientNode = null;

function ensureAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playChime(type = 'success') {
  try {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.18);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.start(now);
      osc.stop(now + 1.2);
    } else if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch (e) {
    console.warn('Audio playback unavailable:', e);
  }
}

export function playAmbientSound(type) {
  stopAmbientSound();
  if (type === 'none') return;

  try {
    const ctx = ensureAudioContext();
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();
    let lfo = null;
    let lfoGain = null;

    if (type === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
    } else if (type === 'whitenoise') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, ctx.currentTime);
      filter.Q.setValueAtTime(1.0, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.04, ctx.currentTime);
    } else if (type === 'waves') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.09, ctx.currentTime);

      lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.12, ctx.currentTime);
      lfoGain.gain.setValueAtTime(250, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    } else if (type === 'binaural') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
    }

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    whiteNoise.start();

    ambientNode = { whiteNoise, gainNode, lfo, lfoGain };
  } catch (err) {
    console.warn('Ambient sound error:', err);
  }
}

export function stopAmbientSound() {
  if (!ambientNode) return;

  try {
    ambientNode.whiteNoise.stop();
    ambientNode.whiteNoise.disconnect();
  } catch (e) {}

  if (ambientNode.lfo) {
    try {
      ambientNode.lfo.stop();
      ambientNode.lfo.disconnect();
    } catch (e) {}
  }

  if (ambientNode.lfoGain) {
    try {
      ambientNode.lfoGain.disconnect();
    } catch (e) {}
  }

  ambientNode = null;
}

export function initAmbientSounds() {
  document.querySelectorAll('#ambientSoundButtons .ambient-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#ambientSoundButtons .ambient-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      playAmbientSound(btn.dataset.sound);
    });
  });
}

export function triggerConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = [];
  const colors = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7'];

  for (let i = 0; i < 70; i++) {
    pieces.push({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.7) * 16,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      alpha: 1,
    });
  }

  let animationFrame;
  function update() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let activePieces = 0;

    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.4;
      p.rotation += p.vRot;
      p.alpha -= 0.015;

      if (p.alpha > 0) {
        activePieces++;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    });

    if (activePieces > 0) {
      animationFrame = requestAnimationFrame(update);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      cancelAnimationFrame(animationFrame);
    }
  }

  update();
}
