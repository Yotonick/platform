const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const endOverlay = document.getElementById("endOverlay");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const hintLabel = document.getElementById("hintLabel");
const chapterLabel = document.getElementById("chapterLabel");
const endText = document.getElementById("endText");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WORLD_WIDTH = 5600;
const GRAVITY = 0.65;

const input = {
  left: false,
  right: false,
  jumpHeld: false,
  interact: false,
};

const storyLines = [
  { x: 280, text: "Где заканчивается сон и начинается страх?" },
  { x: 1240, text: "Тишина громче крика." },
  { x: 2120, text: "Тени — это память без слов." },
  { x: 3440, text: "Если отпустить боль, останется ли я?" },
  { x: 5100, text: "Надежда — это тоже путь." },
];

const chapterMarks = [
  { x: 0, name: "Глава I — Падение" },
  { x: 1900, name: "Глава II — Коридор" },
  { x: 3900, name: "Глава III — Тонкий свет" },
];

const state = {
  running: false,
  ended: false,
  cameraX: 0,
  checkpoint: { x: 120, y: 460 },
  activeHint: "",
  shownLines: new Set(),
  switches: {
    bridge: false,
    gate: false,
    light: false,
  },
  messageUntil: 0,
};

const player = {
  x: state.checkpoint.x,
  y: state.checkpoint.y,
  w: 28,
  h: 56,
  vx: 0,
  vy: 0,
  speed: 0.6,
  maxSpeed: 5,
  jumpStrength: -12.8,
  onGround: false,
  facing: 1,
  dead: false,
  respawnTimer: 0,
};

const staticPlatforms = [
  rect(0, 620, 1200, 120),
  rect(1600, 620, 480, 120),
  rect(2250, 620, 430, 120),
  rect(2920, 620, 520, 120),
  rect(3950, 620, 700, 120),
  rect(4860, 620, 880, 120),

  rect(580, 520, 140, 24),
  rect(850, 470, 120, 20),
  rect(1670, 520, 120, 18),
  rect(2500, 490, 140, 20),
  rect(3160, 530, 150, 18),
  rect(4220, 530, 170, 18),
  rect(5160, 460, 200, 20),
];

const pits = [
  rect(1210, 630, 360, 120),
  rect(2085, 630, 150, 120),
  rect(3460, 630, 470, 120),
];

const spikes = [
  rect(1360, 598, 120, 22),
  rect(3530, 598, 180, 22),
  rect(3760, 598, 130, 22),
];

const checkpoints = [
  { x: 730, y: 620, reached: false },
  { x: 2600, y: 620, reached: false },
  { x: 4320, y: 620, reached: false },
];

const bridgeSwitch = {
  zone: rect(1770, 582, 52, 38),
  text: "Нажми E: опустить мост",
};

const gateSwitch = {
  zone: rect(3260, 582, 52, 38),
  text: "Нажми E: открыть путь",
};

const lightSwitch = {
  zone: rect(4560, 582, 52, 38),
  text: "Нажми E: зажечь свет",
};

const dreamFragments = [
  { x: 915, y: 430, collected: false },
  { x: 2540, y: 450, collected: false },
  { x: 4280, y: 490, collected: false },
  { x: 5300, y: 420, collected: false },
];

function rect(x, y, w, h) {
  return { x, y, w, h };
}

function dynamicPlatforms() {
  const result = [];
  if (state.switches.bridge) {
    result.push(rect(1220, 560, 350, 28));
  }
  if (state.switches.gate) {
    result.push(rect(3470, 560, 320, 20));
  }
  if (state.switches.light) {
    result.push(rect(4700, 520, 160, 20));
  }
  return result;
}

function worldPlatforms() {
  return [...staticPlatforms, ...dynamicPlatforms()];
}

function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resetPlayer() {
  player.x = state.checkpoint.x;
  player.y = state.checkpoint.y;
  player.vx = 0;
  player.vy = 0;
  player.dead = false;
  player.respawnTimer = 0;
}

function killPlayer(reason = "") {
  if (player.dead || !state.running) return;
  player.dead = true;
  player.respawnTimer = 900;
  if (reason) {
    pushHint(reason, 1200);
  }
}

function pushHint(text, duration = 1800) {
  state.activeHint = text;
  state.messageUntil = performance.now() + duration;
}

function update(dt) {
  if (!state.running || state.ended) return;

  if (player.dead) {
    player.respawnTimer -= dt;
    if (player.respawnTimer <= 0) resetPlayer();
    return;
  }

  const now = performance.now();
  if (state.messageUntil > 0 && now > state.messageUntil) {
    state.activeHint = "";
    state.messageUntil = 0;
  }

  player.onGround = false;
  const move = Number(input.right) - Number(input.left);

  if (move !== 0) {
    player.vx += move * player.speed;
    player.facing = move;
  } else {
    player.vx *= 0.82;
  }

  player.vx = Math.max(-player.maxSpeed, Math.min(player.maxSpeed, player.vx));

  if (input.jumpHeld && player.onGround) {
    player.vy = player.jumpStrength;
    player.onGround = false;
  }

  player.vy += GRAVITY;
  player.vy = Math.min(player.vy, 16);

  // Horizontal
  player.x += player.vx;
  const platforms = worldPlatforms();
  for (const p of platforms) {
    if (intersects(player, p)) {
      if (player.vx > 0) player.x = p.x - player.w;
      if (player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  }

  // Vertical
  player.y += player.vy;
  for (const p of platforms) {
    if (intersects(player, p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }

  if (player.y > HEIGHT + 200) {
    killPlayer("Ты провалился в пустоту.");
  }

  for (const pit of pits) {
    if (intersects(player, pit)) {
      killPlayer("Темнота поглотила тебя.");
      break;
    }
  }

  for (const spike of spikes) {
    if (intersects(player, spike)) {
      killPlayer("Слишком резкий шаг.");
      break;
    }
  }

  for (const cp of checkpoints) {
    if (!cp.reached && Math.abs(player.x - cp.x) < 26) {
      cp.reached = true;
      state.checkpoint = { x: cp.x, y: 530 };
      pushHint("Контрольная точка сохранена", 1100);
    }
  }

  for (const frag of dreamFragments) {
    if (!frag.collected && intersects(player, { x: frag.x - 10, y: frag.y - 10, w: 20, h: 20 })) {
      frag.collected = true;
      pushHint("Осколок памяти найден", 1000);
    }
  }

  interactionLogic();
  handleStory();
  updateChapter();

  if (player.x > 5480) {
    finishGame();
  }

  const desiredCam = player.x - WIDTH * 0.38;
  state.cameraX += (desiredCam - state.cameraX) * 0.09;
  state.cameraX = Math.max(0, Math.min(WORLD_WIDTH - WIDTH, state.cameraX));
}

function interactionLogic() {
  const nearBridge = intersects(player, expand(bridgeSwitch.zone, 24));
  const nearGate = intersects(player, expand(gateSwitch.zone, 24));
  const nearLight = intersects(player, expand(lightSwitch.zone, 24));

  let contextualHint = "";

  if (nearBridge && !state.switches.bridge) contextualHint = bridgeSwitch.text;
  if (nearGate && !state.switches.gate) contextualHint = gateSwitch.text;
  if (nearLight && !state.switches.light) contextualHint = lightSwitch.text;

  if (!state.activeHint && contextualHint) {
    hintLabel.textContent = contextualHint;
  } else if (!state.activeHint) {
    hintLabel.textContent = "A/D — движение • Space/W — прыжок • E — взаимодействие • R — рестарт";
  }

  if (!input.interact) return;

  if (nearBridge && !state.switches.bridge) {
    state.switches.bridge = true;
    pushHint("Механизм вздохнул и опустил мост", 1700);
  } else if (nearGate && !state.switches.gate) {
    state.switches.gate = true;
    pushHint("Засов сдвинулся. Путь открыт", 1700);
  } else if (nearLight && !state.switches.light) {
    state.switches.light = true;
    pushHint("Сквозь мрак пробился слабый свет", 1700);
  }

  input.interact = false;
}

function handleStory() {
  for (const line of storyLines) {
    if (player.x >= line.x && !state.shownLines.has(line.x)) {
      state.shownLines.add(line.x);
      pushHint(line.text, 2800);
      break;
    }
  }

  if (state.activeHint) {
    hintLabel.textContent = state.activeHint;
  }
}

function updateChapter() {
  let current = chapterMarks[0].name;
  for (const mark of chapterMarks) {
    if (player.x >= mark.x) current = mark.name;
  }
  chapterLabel.textContent = current;
}

function finishGame() {
  state.running = false;
  state.ended = true;
  endOverlay.classList.remove("hidden");

  const collected = dreamFragments.filter((f) => f.collected).length;
  if (collected === dreamFragments.length) {
    endText.textContent =
      "Ты собрал все осколки памяти. Кошмар не исчез, но ты перестал быть в нем один. За тьмой действительно есть утро.";
  } else {
    endText.textContent =
      "Ты выбрался к свету, но часть воспоминаний осталась в темноте. Иногда надежда — это просто первый шаг назад к себе.";
  }
}

function expand(r, pad) {
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
}

function render() {
  // Background
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#262626");
  gradient.addColorStop(0.35, "#151515");
  gradient.addColorStop(1, "#050505");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Fog layers
  for (let i = 0; i < 4; i++) {
    const alpha = 0.04 + i * 0.02;
    const offset = ((performance.now() * 0.01 * (i + 1)) % WIDTH) - WIDTH;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(offset, 80 + i * 120, WIDTH, 90);
    ctx.fillRect(offset + WIDTH, 80 + i * 120, WIDTH, 90);
  }

  ctx.save();
  ctx.translate(-state.cameraX, 0);

  drawSilhouetteBackground();

  // Pits
  for (const pit of pits) {
    ctx.fillStyle = "#000";
    ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
  }

  // Platforms
  for (const p of worldPlatforms()) {
    ctx.fillStyle = "#0f0f0f";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(p.x, p.y, p.w, 3);
  }

  drawSwitch(bridgeSwitch.zone, state.switches.bridge);
  drawSwitch(gateSwitch.zone, state.switches.gate);
  drawSwitch(lightSwitch.zone, state.switches.light);

  drawHazards();
  drawCheckpointFlags();
  drawFragments();
  drawExitGlow();
  drawPlayer();
  drawFilmGrain();

  ctx.restore();
}

function drawSilhouetteBackground() {
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  for (let i = 0; i < 28; i++) {
    const x = i * 240 + 60;
    const h = 140 + (i % 6) * 40;
    ctx.fillRect(x, HEIGHT - 620, 50, h);
    ctx.beginPath();
    ctx.arc(x + 25, HEIGHT - 620, 55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSwitch(zone, active) {
  ctx.fillStyle = active ? "#6f6f6f" : "#2c2c2c";
  ctx.fillRect(zone.x, zone.y + 10, zone.w, zone.h - 10);
  ctx.fillStyle = active ? "#d9d9d9" : "#858585";
  ctx.fillRect(zone.x + zone.w / 2 - 4, zone.y, 8, 14);
}

function drawHazards() {
  ctx.fillStyle = "#171717";
  for (const spike of spikes) {
    for (let x = spike.x; x < spike.x + spike.w; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, spike.y + spike.h);
      ctx.lineTo(x + 7, spike.y);
      ctx.lineTo(x + 14, spike.y + spike.h);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawCheckpointFlags() {
  for (const cp of checkpoints) {
    ctx.strokeStyle = cp.reached ? "#cfcfcf" : "#525252";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cp.x, 560);
    ctx.lineTo(cp.x, 500);
    ctx.stroke();
    ctx.fillStyle = cp.reached ? "#f0f0f0" : "#636363";
    ctx.beginPath();
    ctx.moveTo(cp.x, 500);
    ctx.lineTo(cp.x + 24, 510);
    ctx.lineTo(cp.x, 520);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFragments() {
  for (const f of dreamFragments) {
    if (f.collected) continue;
    const pulse = Math.sin(performance.now() * 0.01 + f.x) * 3;
    ctx.fillStyle = "rgba(230,230,230,0.9)";
    ctx.beginPath();
    ctx.arc(f.x, f.y + pulse, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExitGlow() {
  const glowX = 5520;
  const glow = ctx.createRadialGradient(glowX, 520, 20, glowX, 520, 180);
  glow.addColorStop(0, "rgba(255,255,255,0.36)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(glowX - 180, 340, 360, 320);
}

function drawPlayer() {
  if (player.dead) return;

  const x = player.x;
  const y = player.y;

  ctx.fillStyle = "#121212";
  ctx.fillRect(x, y + 10, player.w, player.h - 10);

  // head
  ctx.beginPath();
  ctx.arc(x + player.w / 2, y + 12, 12, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  ctx.fillStyle = "#e5e5e5";
  const eyeShift = player.facing > 0 ? 2 : -2;
  ctx.fillRect(x + 10 + eyeShift, y + 10, 3, 3);
  ctx.fillRect(x + 15 + eyeShift, y + 10, 3, 3);

  // feet shadow
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(x + 2, y + player.h - 6, player.w - 4, 4);
}

function drawFilmGrain() {
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let i = 0; i < 190; i++) {
    const x = Math.random() * WIDTH;
    const y = Math.random() * HEIGHT;
    ctx.fillRect(x, y, 1, 1);
  }
}

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(33, now - lastTime);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "a" || key === "arrowleft") input.left = true;
  if (key === "d" || key === "arrowright") input.right = true;
  if (key === " " || key === "w" || key === "arrowup") {
    if (player.onGround && !player.dead) player.vy = player.jumpStrength;
    input.jumpHeld = true;
  }
  if (key === "e") input.interact = true;
  if (key === "r") {
    resetPlayer();
    pushHint("Петля сна началась заново", 1200);
  }
});

window.addEventListener("keyup", (e) => {
  const key = e.key.toLowerCase();
  if (key === "a" || key === "arrowleft") input.left = false;
  if (key === "d" || key === "arrowright") input.right = false;
  if (key === " " || key === "w" || key === "arrowup") input.jumpHeld = false;
  if (key === "e") input.interact = false;
});

startBtn.addEventListener("click", () => {
  overlay.classList.add("hidden");
  state.running = true;
  canvas.focus?.();
  pushHint("Сон начался...", 1400);
});

restartBtn.addEventListener("click", () => {
  // Full reset
  endOverlay.classList.add("hidden");
  state.running = true;
  state.ended = false;
  state.cameraX = 0;
  state.checkpoint = { x: 120, y: 460 };
  state.shownLines.clear();
  state.switches.bridge = false;
  state.switches.gate = false;
  state.switches.light = false;
  state.activeHint = "";
  state.messageUntil = 0;
  checkpoints.forEach((cp) => (cp.reached = false));
  dreamFragments.forEach((f) => (f.collected = false));
  resetPlayer();
  chapterLabel.textContent = chapterMarks[0].name;
  hintLabel.textContent = "A/D — движение • Space/W — прыжок • E — взаимодействие • R — рестарт";
});

resetPlayer();
requestAnimationFrame(gameLoop);
