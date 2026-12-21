const canvas = document.getElementById("forestCanvas");
const ctx = canvas.getContext("2d");

const experience = document.getElementById("experience");
const enterButton = document.getElementById("enterButton");

let width = 0;
let height = 0;
let dpr = 1;

const pointer = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0,
  active: false
};

const particles = [];
const ripples = [];
const leaves = [];

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

const random = (min, max) =>
  Math.random() * (max - min) + min;

function resizeCanvas() {
  width = experience.clientWidth;
  height = experience.clientHeight;

  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  pointer.x = width / 2;
  pointer.y = height / 2;
  pointer.targetX = pointer.x;
  pointer.targetY = pointer.y;

  createEnvironment();
}

function createEnvironment() {
  particles.length = 0;
  leaves.length = 0;

  const particleCount = Math.min(
    100,
    Math.floor(width * height / 11000)
  );

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: random(0, width),
      y: random(0, height),
      radius: random(1, 3),
      speed: random(0.15, 0.6),
      phase: random(0, Math.PI * 2),
      glow: random(8, 20)
    });
  }

  for (let i = 0; i < 16; i++) {
    leaves.push({
      x: random(0, width),
      y: random(0, height),
      size: random(5, 12),
      speed: random(0.25, 0.8),
      rotation: random(0, Math.PI * 2),
      drift: random(-0.5, 0.5)
    });
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(
    0, 0, 0, height
  );

  gradient.addColorStop(0, "#06150e");
  gradient.addColorStop(0.5, "#123b26");
  gradient.addColorStop(1, "#020b07");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Atmospheric light

  const lightX = width * 0.5 - pointer.x * 0.025;
  const lightY = height * 0.43 - pointer.y * 0.025;

  const light = ctx.createRadialGradient(
    lightX,
    lightY,
    10,
    lightX,
    lightY,
    height * 0.65
  );

  light.addColorStop(0, "rgba(57, 190, 105, 0.22)");
  light.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
}

function drawForestLayer(depth, color, baseHeight) {
  const offset = pointer.x * depth * 0.035;

  ctx.fillStyle = color;
  ctx.beginPath();

  ctx.moveTo(0, height);

  const segment = width / 8;

  for (let i = 0; i <= 8; i++) {
    const x = i * segment + offset;

    const treeHeight =
      baseHeight + Math.sin(i * 2.1) * 35;

    ctx.lineTo(x, height - treeHeight);
    ctx.lineTo(x + segment * 0.5, height - treeHeight * 0.4);
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawForest() {
  drawForestLayer(0.3, "#102d1d", height * 0.42);
  drawForestLayer(0.6, "#0b2417", height * 0.32);
  drawForestLayer(1, "#06170e", height * 0.22);
}

function drawFog(time) {
  const fogCount = 4;

  for (let i = 0; i < fogCount; i++) {
    const movement = reducedMotion.matches
      ? 0
      : Math.sin(time * 0.0002 + i) * 45;

    const x =
      width * (i / fogCount) +
      movement -
      pointer.x * 0.015;

    const y = height * (0.55 + i * 0.04);

    const fog = ctx.createRadialGradient(
      x, y, 10,
      x, y, width * 0.3
    );

    fog.addColorStop(0, "rgba(170, 220, 185, 0.09)");
    fog.addColorStop(1, "rgba(170, 220, 185, 0)");

    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, width, height);
  }
}

function drawParticles(time) {
  particles.forEach(particle => {
    if (!reducedMotion.matches) {
      particle.y -= particle.speed;
      particle.phase += 0.025;
      particle.x += Math.sin(particle.phase) * 0.35;
    }

    if (particle.y < -10) {
      particle.y = height + 10;
    }

    const dx = pointer.x - particle.x;
    const dy = pointer.y - particle.y;
    const distance = Math.hypot(dx, dy);

    const influence = Math.max(
      0,
      1 - distance / 120
    );

    const pulse = reducedMotion.matches
      ? 0.7
      : 0.5 + Math.sin(time * 0.002 + particle.phase) * 0.5;

    const alpha = 0.25 + pulse * 0.6 + influence * 0.4;

    ctx.beginPath();

    ctx.arc(
      particle.x,
      particle.y,
      particle.radius + influence * 2,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = `rgba(163, 230, 53, ${Math.min(alpha, 1)})`;

    ctx.shadowBlur = particle.glow;
    ctx.shadowColor = "#10b981";

    ctx.fill();

    ctx.shadowBlur = 0;
  });
}

function drawLeaves() {
  leaves.forEach(leaf => {
    if (!reducedMotion.matches) {
      leaf.y += leaf.speed;
      leaf.x += leaf.drift + Math.sin(leaf.rotation) * 0.3;
      leaf.rotation += 0.01;
    }

    if (leaf.y > height + 20) {
      leaf.y = -20;
      leaf.x = random(0, width);
    }

    const dx = pointer.x - leaf.x;
    const dy = pointer.y - leaf.y;

    const distance = Math.hypot(dx, dy);

    const influence = Math.max(
      0,
      1 - distance / 140
    );

    ctx.save();

    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rotation + influence * 0.4);

    ctx.fillStyle = `rgba(120, 220, 95, ${0.45 + influence * 0.4})`;

    ctx.beginPath();
    ctx.ellipse(
      0, 0,
      leaf.size,
      leaf.size * 0.45,
      0,
      0,
      Math.PI * 2
    );

    ctx.fill();
    ctx.restore();
  });
}

function drawRipples() {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const ripple = ripples[i];

    ripple.radius += 2.5;
    ripple.opacity -= 0.012;

    if (ripple.opacity <= 0) {
      ripples.splice(i, 1);
      continue;
    }

    ctx.beginPath();

    ctx.arc(
      ripple.x,
      ripple.y,
      ripple.radius,
      0,
      Math.PI * 2
    );

    ctx.strokeStyle = `rgba(80, 255, 170, ${ripple.opacity})`;
    ctx.lineWidth = 2;

    ctx.shadowBlur = 15;
    ctx.shadowColor = "#10b981";

    ctx.stroke();

    ctx.shadowBlur = 0;
  }
}

function render(time) {
  pointer.x += (pointer.targetX - pointer.x) * 0.06;
  pointer.y += (pointer.targetY - pointer.y) * 0.06;

  drawBackground();
  drawForest();
  drawFog(time);
  drawParticles(time);
  drawLeaves();
  drawRipples();

  requestAnimationFrame(render);
}

// Pointer interaction: mouse, pen and touch

canvas.addEventListener("pointermove", event => {
  const rect = canvas.getBoundingClientRect();

  pointer.targetX = event.clientX - rect.left;
  pointer.targetY = event.clientY - rect.top;
  pointer.active = true;
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});

canvas.addEventListener("pointerdown", event => {
  const rect = canvas.getBoundingClientRect();

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  ripples.push({
    x,
    y,
    radius: 5,
    opacity: 0.9
  });
});

// Keyboard interaction

window.addEventListener("keydown", event => {
  const movement = 35;

  if (event.key === "ArrowLeft") {
    pointer.targetX -= movement;
  }

  if (event.key === "ArrowRight") {
    pointer.targetX += movement;
  }

  if (event.key === "ArrowUp") {
    pointer.targetY -= movement;
  }

  if (event.key === "ArrowDown") {
    pointer.targetY += movement;
  }

  pointer.targetX = Math.max(0, Math.min(width, pointer.targetX));
  pointer.targetY = Math.max(0, Math.min(height, pointer.targetY));

  if (event.key === "Enter") {
    enterButton.click();
  }
});

// Button interaction

enterButton.addEventListener("click", () => {
  enterButton.textContent = "EXPERIENCE COMING SOON";
});

// Resize

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
requestAnimationFrame(render);