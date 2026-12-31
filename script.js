const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const magicCanvas = document.getElementById("magic");
const magicCtx = magicCanvas.getContext("2d");
let width = 0;
let height = 0;
let dpr = 1;

const palette = [
  [220, 174, 104],
  [239, 175, 186],
  [173, 151, 210],
  [248, 237, 215],
  [116, 150, 206]
];

const rockets = [];
const particles = [];
const confetti = [];
const balloons = [];
const stars = [];
const glowRings = [];
let autoTimer = 0;
let audioContext = null;
let soundEnabled = true;
let dronePhase = 0;
let soundMutedByUser = false;
let celebrationUntil = 0;
let celebrationTimer = null;
const backgroundMusic = document.getElementById("backgroundMusic");
let musicStarted = false;
const isMobileDevice = window.matchMedia("(max-width: 700px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
let lastAnimationFrame = 0;
let magicFrameRunning = false;

function setMusicVolume(volume) {
  if (!backgroundMusic) return;
  backgroundMusic.volume = Math.max(0, Math.min(1, volume));
}

async function startMusic() {
  if (!backgroundMusic || !soundEnabled || soundMutedByUser) return;
  const ownerView = window.location.hash.toLowerCase() === "#bukaduluan";
  setMusicVolume(ownerView || surpriseUnlocked ? .09 : .65);
  try {
    await backgroundMusic.play();
    musicStarted = true;
    document.getElementById("lockMusicLabel").textContent = "Jeda lagu";
    document.getElementById("lockMusicButton").classList.add("playing");
    document.getElementById("soundToggle").classList.add("playing");
    document.getElementById("soundLabel").textContent = "Playing";
    document.getElementById("soundToggle").setAttribute("aria-label", "Matikan suara");
  } catch (_) {
    musicStarted = false;
    document.getElementById("lockMusicLabel").textContent = "Sentuh untuk putar lagu";
  }
}

async function enableAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state !== "running") {
    await audioContext.resume();
  }
  soundEnabled = true;
}

window.addEventListener("pointerdown", (event) => {
  if (!soundMutedByUser) {
    enableAudio().catch(() => {});
    if (!event.target.closest || !event.target.closest("#lockMusicButton")) {
      startMusic();
    }
  }
}, { once: true });

window.addEventListener("keydown", () => {
  if (!soundMutedByUser) enableAudio().catch(() => {});
}, { once: true });

enableAudio().catch(() => {});

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  magicCanvas.width = width * dpr;
  magicCanvas.height = height * dpr;
  magicCanvas.style.width = width + "px";
  magicCanvas.style.height = height + "px";
  magicCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function launchFirework(x, y, colorIndex, type = "burst") {
  rockets.push({
    x,
    y: height + 20,
    tx: x,
    ty: y,
    speed: 7 + Math.random() * 3,
    color: palette[colorIndex ?? Math.floor(Math.random() * palette.length)],
    trail: [],
    type
  });
}

function burst(x, y, color, count = 85, type = "burst") {
  const ring = type === "ring";
  const particleLimit = isMobileDevice ? 480 : 1100;
  const availableParticles = Math.max(0, particleLimit - particles.length);
  count = Math.min(count, Math.floor(availableParticles / 1.28));
  if (!count) return;
  for (let i = 0; i < count; i++) {
    let angle;
    let velocity;
    if (ring) {
      angle = (Math.PI * 2 * i) / count;
      velocity = 2.5 + Math.random() * 1;
    } else {
      angle = Math.random() * Math.PI * 2;
      velocity = 1.2 + Math.random() * 4.1;
    }
    particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      gravity: .025 + Math.random() * .018,
      friction: .978,
      life: 1,
      decay: .006 + Math.random() * .008,
      size: .8 + Math.random() * 1.5,
      color,
      twinkle: Math.random() > .72
    });
  }

  // Add a second inner crown and slow golden sparks for a more luxurious look.
  for (let i = 0; i < count * .24; i++) {
    const angle = (Math.PI * 2 * i) / (count * .42);
    const velocity = 1.2 + (i % 5) * .32;
    particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      gravity: .018,
      friction: .984,
      life: .9,
      decay: .004 + Math.random() * .004,
      size: 1.1 + Math.random() * 1.4,
      color: i % 3 === 0 ? palette[0] : palette[1],
      twinkle: true
    });
  }

  glowRings.push({ x, y, radius: 8, life: .9 });
  startMagicAnimation();
}

function playPop() {
  if (!soundEnabled || !audioContext) return;
  const now = audioContext.currentTime;

  const noiseLength = audioContext.sampleRate * .48;
  const noiseBuffer = audioContext.createBuffer(1, noiseLength, audioContext.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    const envelope = 1 - i / noiseLength;
    const crackle = Math.random() > .92 ? (Math.random() * 2 - 1) * 1.25 : 0;
    noiseData[i] = ((Math.random() * 2 - 1) * .55 + crackle) * envelope;
  }

  const noise = audioContext.createBufferSource();
  const noiseFilter = audioContext.createBiquadFilter();
  const noiseGain = audioContext.createGain();
  noise.buffer = noiseBuffer;
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.setValueAtTime(900 + Math.random() * 700, now);
  noiseFilter.Q.value = .7;
  noiseGain.gain.setValueAtTime(.42, now);
  noiseGain.gain.exponentialRampToValueAtTime(.001, now + .48);
  noise.connect(noiseFilter).connect(noiseGain).connect(audioContext.destination);
  noise.start(now);
  noise.stop(now + .48);

  [0, .06, .12].forEach((delay, index) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = index === 0 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(110 - index * 22, now + delay);
    osc.frequency.exponentialRampToValueAtTime(38, now + delay + .28);
    gain.gain.setValueAtTime(.15, now + delay);
    gain.gain.exponentialRampToValueAtTime(.001, now + delay + .28);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(now + delay);
    osc.stop(now + delay + .29);
  });
}

function scatterConfetti(count = 140) {
  if (isMobileDevice) count = Math.min(count, 80);
  for (let i = 0; i < count; i++) {
    confetti.push({
      x: width * (.25 + Math.random() * .5),
      y: height * (.42 + Math.random() * .12),
      vx: (Math.random() - .5) * 5,
      vy: -2 - Math.random() * 5,
      gravity: .025 + Math.random() * .025,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - .5) * .18,
      life: 1,
      decay: .0035 + Math.random() * .003,
      size: 3 + Math.random() * 5,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }
  startMagicAnimation();
}

function releaseBalloons(count = 10) {
  if (isMobileDevice) count = Math.min(count, 7);
  for (let i = 0; i < count; i++) {
    balloons.push({
      x: width * (.08 + Math.random() * .84),
      y: height + 60 + Math.random() * 180,
      vx: (Math.random() - .5) * .35,
      vy: -(0.45 + Math.random() * .55),
      sway: Math.random() * Math.PI * 2,
      size: 13 + Math.random() * 12,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 1
    });
  }
  startMagicAnimation();
}

function addGlow(x, y) {
  glowRings.push({ x, y, radius: 10, life: 1 });
  startMagicAnimation();
}

function twinkleStars(count = 28) {
  if (isMobileDevice) count = Math.min(count, 25);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * width,
      y: height * (.12 + Math.random() * .72),
      radius: .6 + Math.random() * 1.8,
      life: .4 + Math.random() * .6,
      decay: .004 + Math.random() * .006,
      phase: Math.random() * Math.PI * 2
    });
  }
  startMagicAnimation();
}

function startMagicAnimation() {
  if (magicFrameRunning) return;
  magicFrameRunning = true;
  requestAnimationFrame(drawMagic);
}

function drawMagic(time) {
  magicCtx.clearRect(0, 0, width, height);

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.spin;
    p.life -= p.decay;
    if (p.life <= 0) {
      confetti.splice(i, 1);
      continue;
    }
    magicCtx.save();
    magicCtx.globalAlpha = p.life;
    magicCtx.translate(p.x, p.y);
    magicCtx.rotate(p.rotation);
    magicCtx.fillStyle = `rgb(${p.color.join(",")})`;
    magicCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    magicCtx.restore();
  }

  for (let i = balloons.length - 1; i >= 0; i--) {
    const b = balloons[i];
    b.sway += .018;
    b.x += b.vx + Math.sin(b.sway) * .25;
    b.y += b.vy;
    if (b.y < -90) {
      balloons.splice(i, 1);
      continue;
    }
    magicCtx.beginPath();
    magicCtx.fillStyle = `rgba(${b.color.join(",")},.72)`;
    magicCtx.shadowColor = `rgba(${b.color.join(",")},.55)`;
    magicCtx.shadowBlur = 12;
    magicCtx.ellipse(b.x, b.y, b.size * .72, b.size, 0, 0, Math.PI * 2);
    magicCtx.fill();
    magicCtx.beginPath();
    magicCtx.moveTo(b.x, b.y + b.size);
    magicCtx.lineTo(b.x - 4, b.y + b.size + 18);
    magicCtx.strokeStyle = "rgba(248,237,215,.38)";
    magicCtx.stroke();
  }
  magicCtx.shadowBlur = 0;

  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i];
    s.life -= s.decay;
    if (s.life <= 0) {
      stars.splice(i, 1);
      continue;
    }
    const pulse = .45 + Math.sin(time * .008 + s.phase) * .45;
    magicCtx.globalAlpha = Math.max(s.life * pulse, 0);
    magicCtx.fillStyle = "#f8edd7";
    magicCtx.beginPath();
    magicCtx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    magicCtx.fill();
  }

  for (let i = glowRings.length - 1; i >= 0; i--) {
    const g = glowRings[i];
    g.radius += 4.2;
    g.life -= .018;
    if (g.life <= 0) {
      glowRings.splice(i, 1);
      continue;
    }
    magicCtx.globalAlpha = g.life * .7;
    magicCtx.strokeStyle = "#efafba";
    magicCtx.shadowColor = "#efafba";
    magicCtx.shadowBlur = 16;
    magicCtx.beginPath();
    magicCtx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
    magicCtx.stroke();
  }
  magicCtx.globalAlpha = 1;
  magicCtx.shadowBlur = 0;
  if (confetti.length || balloons.length || stars.length || glowRings.length) {
    requestAnimationFrame(drawMagic);
  } else {
    magicFrameRunning = false;
  }
}

function drawLoveDrone(time) {
  dronePhase += .003;
  const cx = width / 2;
  const cy = height * (.16 + Math.sin(dronePhase * .7) * .012);
  const scale = Math.min(width / 1000, 1);
  const points = [];
  const pointCount = isMobileDevice ? 30 : 52;

  for (let i = 0; i <= pointCount; i++) {
    const t = (i / pointCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    points.push({
      x: cx + hx * 7.2 * scale,
      y: cy + hy * 7.2 * scale
    });
  }

  points.forEach((point, i) => {
    const progress = (i / points.length + dronePhase * .06) % 1;
    const pulse = .72 + Math.sin(time * .006 + i * .8) * .28;
    const px = point.x + Math.sin(dronePhase * 1.4 + i) * 3 * scale;
    const py = point.y + Math.cos(dronePhase * 1.1 + i) * 3 * scale;

    ctx.beginPath();
    ctx.fillStyle = `rgba(239, 175, 186, ${pulse})`;
    ctx.shadowColor = "rgba(239, 175, 186, .95)";
    ctx.shadowBlur = 12;
    ctx.arc(px, py, (1.15 + progress * .35) * scale, 0, Math.PI * 2);
    ctx.fill();

    if (i % 4 === 0) {
      ctx.beginPath();
      ctx.moveTo(px - 4 * scale, py + 4 * scale);
      ctx.lineTo(px - 9 * scale, py + 14 * scale);
      ctx.strokeStyle = "rgba(220, 174, 104, .18)";
      ctx.lineWidth = scale;
      ctx.stroke();
    }
  });

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 68 * scale, 150 * scale, 22 * scale, Math.sin(dronePhase) * .05, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(220, 174, 104, .10)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function animate(time) {
  if (isMobileDevice && time - lastAnimationFrame < 1000 / 30) {
    requestAnimationFrame(animate);
    return;
  }
  lastAnimationFrame = time;
  ctx.clearRect(0, 0, width, height);
  drawLoveDrone(time);

  const ownerView = window.location.hash.toLowerCase() === "#bukaduluan";
  const celebrationLocked = !ownerView && !surpriseUnlocked;

  if (!celebrationLocked) {
    if (celebrationUntil && performance.now() < celebrationUntil) {
      if (autoTimer > (isMobileDevice ? 45 : 18) + Math.random() * (isMobileDevice ? 30 : 28)) {
        autoTimer = 0;
        const x = width * (.08 + Math.random() * .84);
        const y = height * (.10 + Math.random() * .46);
        launchFirework(x, y, Math.floor(Math.random() * palette.length), Math.random() > .72 ? "ring" : "burst");
      }
    } else if (celebrationUntil) {
      celebrationUntil = 0;
    }

    autoTimer++;
    if (!celebrationUntil && autoTimer > (isMobileDevice ? 115 : 72) + Math.random() * (isMobileDevice ? 65 : 55)) {
      autoTimer = 0;
      const x = width * (.12 + Math.random() * .76);
      const y = height * (.12 + Math.random() * .38);
      launchFirework(x, y);
    }
  }

  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 8) r.trail.shift();

    const dx = r.tx - r.x;
    const dy = r.ty - r.y;
    r.x += dx * .055;
    r.y += dy * .055;

    ctx.save();
    r.trail.forEach((p, index) => {
      ctx.globalAlpha = index / r.trail.length * .7;
      ctx.fillStyle = `rgb(${r.color.join(",")})`;
      ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
    });
    ctx.restore();

    if (Math.hypot(dx, dy) < r.speed) {
      burst(r.tx, r.ty, r.color, r.type === "ring" ? (isMobileDevice ? 40 : 90) : (isMobileDevice ? 32 : 68), r.type);
      playPop();
      rockets.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vx *= p.friction;
    p.vy = p.vy * p.friction + p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(p.life, 0);
    ctx.fillStyle = `rgb(${p.color.join(",")})`;
    ctx.shadowColor = `rgb(${p.color.join(",")})`;
    ctx.shadowBlur = p.twinkle ? 5 : 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

function celebrate() {
  if (soundEnabled && audioContext) {
    audioContext.resume();
  }
  startMusic();
  celebrationUntil = performance.now() + 10 * 60 * 1000;
  if (celebrationTimer) clearInterval(celebrationTimer);

  celebrationTimer = setInterval(() => {
    if (performance.now() >= celebrationUntil) {
      clearInterval(celebrationTimer);
      celebrationTimer = null;
      const celebrateButton = document.querySelector("#celebrate span");
      if (celebrateButton) celebrateButton.textContent = "Rayakan malam ini";
      document.getElementById("stopCelebrate").hidden = true;
      return;
    }

    const burstCount = isMobileDevice ? 1 : 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => {
        if (performance.now() >= celebrationUntil) return;
        const x = width * (.08 + Math.random() * .84);
        const y = height * (.10 + Math.random() * .42);
        launchFirework(x, y, Math.floor(Math.random() * palette.length), Math.random() > .68 ? "ring" : "burst");
      }, i * 220);
    }
  }, isMobileDevice ? 3200 : 1800);

  const positions = [
    [.18, .22, 0], [.34, .31, 2], [.68, .25, 1],
    [.82, .36, 3], [.50, .18, 4], [.24, .43, 1],
    [.76, .46, 2], [.42, .42, 0], [.62, .40, 3]
  ];
  scatterConfetti(260);
  releaseBalloons(18);
  twinkleStars(64);
  addGlow(width * .5, height * .38);
  positions.slice(0, isMobileDevice ? 4 : positions.length).forEach((pos, i) => {
    setTimeout(() => {
      launchFirework(width * pos[0], height * pos[1], pos[2], i === 4 ? "ring" : "burst");
    }, i * 180);
  });
}

document.getElementById("celebrate").addEventListener("click", (event) => {
  celebrate();
  event.currentTarget.querySelector("span").textContent = "Perayaan 10 menit";
  document.getElementById("stopCelebrate").hidden = false;
});

document.getElementById("stopCelebrate").addEventListener("click", () => {
  celebrationUntil = 0;
  if (!backgroundMusic.paused && soundEnabled && !soundMutedByUser) {
    setMusicVolume(.09);
  }
  if (celebrationTimer) {
    clearInterval(celebrationTimer);
    celebrationTimer = null;
  }
  document.querySelector("#celebrate span").textContent = "Rayakan malam ini";
  document.getElementById("stopCelebrate").hidden = true;
});

const wishModal = document.getElementById("wishModal");
document.getElementById("wishButton").addEventListener("click", () => {
  wishModal.classList.add("open");
  wishModal.setAttribute("aria-hidden", "false");
  scatterConfetti(100);
  twinkleStars(35);
});
document.getElementById("closeWish").addEventListener("click", () => {
  wishModal.classList.remove("open");
  wishModal.setAttribute("aria-hidden", "true");
});
wishModal.addEventListener("click", (event) => {
  if (event.target === wishModal) {
    wishModal.classList.remove("open");
    wishModal.setAttribute("aria-hidden", "true");
  }
});

const hopeModal = document.getElementById("hopeModal");
const memoryModal = document.getElementById("memoryModal");

function openModal(modal) {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  scatterConfetti(70);
  twinkleStars(24);
}

function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("hopeButton").addEventListener("click", () => openModal(hopeModal));
document.getElementById("memoryButton").addEventListener("click", () => openModal(memoryModal));
document.getElementById("closeHope").addEventListener("click", () => closeModal(hopeModal));
document.getElementById("closeMemory").addEventListener("click", () => closeModal(memoryModal));

hopeModal.addEventListener("click", (event) => {
  if (event.target === hopeModal) closeModal(hopeModal);
});
memoryModal.addEventListener("click", (event) => {
  if (event.target === memoryModal) closeModal(memoryModal);
});
document.getElementById("memoryCelebrate").addEventListener("click", () => {
  closeModal(memoryModal);
  celebrate();
});

const storyModal = document.getElementById("storyModal");

function openStoryModal() {
  storyModal.classList.add("open");
  storyModal.setAttribute("aria-hidden", "false");
}

document.getElementById("closeStory").addEventListener("click", () => {
  storyModal.classList.remove("open");
  storyModal.setAttribute("aria-hidden", "true");
});

document.getElementById("storyButton").addEventListener("click", () => {
  openStoryModal();
  scatterConfetti(80);
  twinkleStars(30);
});

storyModal.addEventListener("click", (event) => {
  if (event.target === storyModal) {
    storyModal.classList.remove("open");
    storyModal.setAttribute("aria-hidden", "true");
  }
});

document.querySelectorAll(".story-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".story-tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".story-page").forEach((page) => page.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`[data-story-page="${tab.dataset.storyTab}"]`).classList.add("active");
  });
});

const lockScreen = document.getElementById("lockScreen");
let surpriseUnlocked = false;

function applyLinkMode() {
  const ownerView = window.location.hash.toLowerCase() === "#bukaduluan";
  lockScreen.classList.toggle("visible", !ownerView && !surpriseUnlocked);
  if (!ownerView && !surpriseUnlocked && backgroundMusic) {
    setMusicVolume(.65);
  }
}

applyLinkMode();
window.addEventListener("hashchange", applyLinkMode);

document.getElementById("lockMusicButton").addEventListener("click", async () => {
  if (backgroundMusic.paused) {
    soundEnabled = true;
    soundMutedByUser = false;
    await startMusic();
  } else {
    backgroundMusic.pause();
    musicStarted = false;
    document.getElementById("lockMusicLabel").textContent = "Putar lagu";
    document.getElementById("lockMusicButton").classList.remove("playing");
    document.getElementById("soundToggle").classList.remove("playing");
    document.getElementById("soundLabel").textContent = "Sound";
    document.getElementById("soundToggle").setAttribute("aria-label", "Aktifkan suara");
  }
});

const letter = document.getElementById("letter");
document.getElementById("openLetter").addEventListener("click", () => {
  letter.classList.add("open");
  letter.setAttribute("aria-hidden", "false");
});
document.getElementById("closeLetter").addEventListener("click", () => {
  letter.classList.remove("open");
  letter.setAttribute("aria-hidden", "true");
});

document.getElementById("soundToggle").addEventListener("click", async (event) => {
  soundEnabled = !soundEnabled;
  soundMutedByUser = !soundEnabled;
  if (soundEnabled) {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    await startMusic();
  } else if (backgroundMusic) {
    backgroundMusic.pause();
  }
  event.currentTarget.classList.toggle("playing", soundEnabled);
  document.getElementById("soundLabel").textContent = soundEnabled ? "Playing" : "Sound";
  event.currentTarget.setAttribute("aria-label", soundEnabled ? "Matikan suara" : "Aktifkan suara");
});

function updateCountdown() {
  const malaysiaParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const parts = Object.fromEntries(malaysiaParts.map(part => [part.type, part.value]));
  const malaysiaTimestamp =
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );
  const targetTimestamp = Date.UTC(2027, 0, 1, 0, 0, 0);
  const remainingTo2027 = targetTimestamp - malaysiaTimestamp;
  const isUnlocked = remainingTo2027 <= 0;
  let diff = isUnlocked ? 0 : remainingTo2027;
  const ownerView = window.location.hash.toLowerCase() === "#bukaduluan";

  if (isUnlocked && !surpriseUnlocked) {
    surpriseUnlocked = true;
    lockScreen.classList.remove("visible");
    if (!ownerView) {
      enableAudio().catch(() => {});
      startMusic();
      scatterConfetti(220);
      releaseBalloons(16);
      twinkleStars(60);
      celebrate();
      openStoryModal();
    }
  }

  if (!ownerView) {
    lockScreen.classList.toggle("visible", !surpriseUnlocked);
  }

  if (isUnlocked) {
    const nextYear = Number(parts.year) + 1;
    const nextTarget = Date.UTC(nextYear, 0, 1, 0, 0, 0);
    diff = nextTarget - malaysiaTimestamp;
  }

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  const minutes = Math.floor((diff / 60000) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  document.getElementById("days").textContent = String(days).padStart(2, "0");
  document.getElementById("hours").textContent = String(hours).padStart(2, "0");
  document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
  document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");

  const lockDiff = isUnlocked ? 0 : remainingTo2027;
  const lockDays = Math.floor(lockDiff / 86400000);
  const lockHours = Math.floor((lockDiff / 3600000) % 24);
  const lockMinutes = Math.floor((lockDiff / 60000) % 60);
  const lockSeconds = Math.floor((lockDiff / 1000) % 60);
  document.getElementById("lockDays").textContent = String(lockDays).padStart(2, "0");
  document.getElementById("lockHours").textContent = String(lockHours).padStart(2, "0");
  document.getElementById("lockMinutes").textContent = String(lockMinutes).padStart(2, "0");
  document.getElementById("lockSeconds").textContent = String(lockSeconds).padStart(2, "0");
}

setInterval(updateCountdown, 1000);
updateCountdown();

setTimeout(() => {
  launchFirework(width * .3, height * .27, 0);
  launchFirework(width * .7, height * .33, 1);
}, 700);
