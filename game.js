'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.kind   = 'normal';   // 'normal' | 'estrella'
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
// Asteroide especial que aparece periódicamente, cruza el campo y se autodestruye
// si nadie la alcanza. No se parte ni bloquea el fin del nivel.
class ShootingStar extends Asteroid {
  constructor() {
    const side   = randInt(0, 3);
    const margin = 2;
    let x, y, angle;

    if (side === 0) {          // borde superior
      x = rand(0, W); y = margin;
      angle = rand(Math.PI * 0.25, Math.PI * 0.75);
    } else if (side === 1) {   // borde derecho
      x = W - margin; y = rand(0, H);
      angle = rand(Math.PI * 0.75, Math.PI * 1.25);
    } else if (side === 2) {   // borde inferior
      x = rand(0, W); y = H - margin;
      angle = rand(Math.PI * 1.25, Math.PI * 1.75);
    } else {                   // borde izquierdo
      x = margin; y = rand(0, H);
      angle = rand(Math.PI * 1.75, Math.PI * 2.25);
    }

    super(x, y, 1);
    this.kind   = 'estrella';
    this.points = 150;
    this.radius = 14;
    this.ttl    = 7;   // segundos antes de desaparecer

    const speed = rand(200, 260);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() { return []; }

  draw() {
    const speed = Math.hypot(this.vx, this.vy) || 1;
    const tailX = this.x - (this.vx / speed) * 52;
    const tailY = this.y - (this.vy / speed) * 52;

    ctx.save();

    // Estela en degradado, opuesta a la dirección de avance
    const grad = ctx.createLinearGradient(this.x, this.y, tailX, tailY);
    grad.addColorStop(0, 'rgba(255, 217, 77, 0.9)');
    grad.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth   = 3;
    ctx.lineCap     = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();

    // Cabeza brillante
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ── Ítem de power-up ──────────────────────────────────────────────────────────
// Aparece al azar en el campo y se recoge pasando la nave por encima: no se
// dispara ni forma parte de `asteroids`, así que las balas lo ignoran y no
// puede destruir la nave. `powerupId` indica qué entrada de POWERUP_DEFS otorga.
class Pickup {
  constructor(x, y, powerupId) {
    this.x = x;
    this.y = y;
    this.powerupId = powerupId;
    this.radius = 16;
    this.ttl    = 10;   // segundos antes de desvanecerse
    this.dead   = false;
    this.rot    = rand(0, Math.PI * 2);
  }

  update(dt) {
    this.rot += 2.2 * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo de aviso en los últimos 2 s
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Anillo pulsante
    const pulse = 1 + Math.sin(this.rot * 2) * 0.12;
    ctx.strokeStyle = '#4dd2ff';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Doble chevron giratorio (símbolo de velocidad)
    ctx.rotate(this.rot);
    ctx.lineJoin = 'round';
    for (const ox of [-5, 3]) {
      ctx.beginPath();
      ctx.moveTo(ox - 3, -7);
      ctx.lineTo(ox + 5,  0);
      ctx.lineTo(ox - 3,  7);
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    const skin  = SKIN_DEFS[selectedSkinId] || SKIN_DEFS[SKIN_IDS[0]];
    this.radius = 12 * (skin.scale || 1);   // escala de colisión según la skin
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
    this.skinId        = selectedSkinId;
    this.shield        = false;
    this.shieldFlash   = 0;
    this.shieldRot     = 0;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.shieldFlash   > 0) this.shieldFlash   -= dt;
    if (this.shield) this.shieldRot += 2.5 * dt;

    const ROT    = 3.5;                            // rad/s
    const THRUST = 260 * statMultiplier('thrust'); // px/s² (×2 con "velocidad")
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const scale = this.radius / 12;   // 1 para naves normales, 2 para la skin morada
    const NOSE  = 21 * scale;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;

    // Triple disparo: 3 balas paralelas en línea transversal (una al morro y dos a los lados)
    if (activePowerups.has('tripleShot')) {
      const SPREAD = 10 * scale;
      const px = Math.cos(this.angle + Math.PI / 2);
      const py = Math.sin(this.angle + Math.PI / 2);
      return [
        new Bullet(ox + px * SPREAD, oy + py * SPREAD, this.angle),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox - px * SPREAD, oy - py * SPREAD, this.angle),
      ];
    }

    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;

    // Parpadeo durante invencibilidad de reaparición (el escudo sigue visible)
    const blinking = this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0;

    if (!blinking) {
      const skin = SKIN_DEFS[this.skinId] || SKIN_DEFS[SKIN_IDS[0]];
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.scale(skin.scale || 1, skin.scale || 1);
      skin.draw(ctx, this);
      ctx.restore();
    }

    // Anillo del escudo activo
    if (this.shield) {
      const hit = this.shieldFlash > 0;
      const ringScale = this.radius / 12;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.shieldRot);
      ctx.strokeStyle = hit ? '#fff' : 'rgba(77, 210, 255, 0.9)';
      ctx.lineWidth   = hit ? 3 : 2;

      ctx.beginPath();
      ctx.arc(0, 0, 20 * ringScale, 0, Math.PI * 2);
      ctx.stroke();

      // Segmentos giratorios para dar sensación de energía
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 16 * ringScale, Math.sin(a) * 16 * ringScale);
        ctx.lineTo(Math.cos(a) * 20 * ringScale, Math.sin(a) * 20 * ringScale);
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, pickups, particles;
let score, lives, level;
let state;      // 'menu' | 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;    // cuenta atrás para la próxima estrella fugaz
let pickupTimer;  // cuenta atrás para el próximo ítem de power-up

// ── Power-ups ─────────────────────────────────────────────────────────────────
// Registro declarativo: cada power-up define su disparador, duración y efectos.
// Para agregar uno nuevo basta con añadir otra entrada; si el disparador no es
// "asteroide destruido", emite el evento desde el punto del juego que corresponda.
const POWERUP_DEFS = {
  velocidad: {
    duration: 5,
    label: 'VELOCIDAD',
    trigger: { event: 'pickupCollected' },
    modifiers: { thrust: 2 },   // multiplicador de empuje
  },
  tripleShot: {
    duration: 5,
    label: 'TRIPLE DISPARO',
    trigger: { event: 'pickupCollected' },
    // Sin modifiers: no multiplica un stat, cambia la lógica de disparo (Ship.tryShoot)
  },
  escudo: {
    duration: 8,
    label: 'ESCUDO',
    trigger: { event: 'pickupCollected' },
    // Sin modifiers: es inmunidad, no un multiplicador de estadística.
    onActivate(ship) { ship.shield = true; },
    onExpire(ship)   { ship.shield = false; },
  },
};

let activePowerups = new Map();  // id -> segundos restantes

function activatePowerup(id) {
  const def = POWERUP_DEFS[id];
  if (!def) return;
  activePowerups.set(id, def.duration);  // si ya estaba activo, refresca el tiempo
  if (def.onActivate) def.onActivate(ship);
}

function clearPowerups() {
  activePowerups.clear();
}

function updatePowerups(dt) {
  for (const [id, remaining] of activePowerups) {
    const left = remaining - dt;
    if (left > 0) {
      activePowerups.set(id, left);
    } else {
      activePowerups.delete(id);
      const def = POWERUP_DEFS[id];
      if (def.onExpire) def.onExpire(ship);
    }
  }
}

function statMultiplier(stat) {
  let mult = 1;
  for (const [id, def] of Object.entries(POWERUP_DEFS)) {
    if (activePowerups.has(id) && def.modifiers && def.modifiers[stat] !== undefined)
      mult *= def.modifiers[stat];
  }
  return mult;
}

function onAsteroidDestroyed(a) {
  for (const [id, def] of Object.entries(POWERUP_DEFS)) {
    const t = def.trigger;
    if (t && t.event === 'asteroidDestroyed' && t.asteroidKind === a.kind)
      activatePowerup(id);
  }
}

function onPickupCollected(p) {
  for (const [id, def] of Object.entries(POWERUP_DEFS)) {
    const t = def.trigger;
    if (t && t.event === 'pickupCollected' && id === p.powerupId)
      activatePowerup(id);
  }
}

// ── Skins de la nave ──────────────────────────────────────────────────────────
// Registro declarativo: cada skin define cómo se dibuja la nave (ya trasladada
// y rotada al centro/orientación de la nave). Todas están disponibles desde el
// inicio y se eligen en el menú (estado 'menu').
function drawThrustFlame(ctx, ship, color = 'rgba(255, 130, 0, 0.85)') {
  // Llama del propulsor (más larga con el power-up "velocidad")
  if (!ship.thrusting || Math.random() <= 0.35) return;
  const flame = rand(6, 14) * (statMultiplier('thrust') > 1 ? 1.6 : 1);
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-8 - flame, 0);
  ctx.lineTo(-8,  4);
  ctx.strokeStyle = color;
  ctx.lineWidth   = 1.5;
  ctx.lineJoin    = 'round';
  ctx.stroke();
}

const SKIN_DEFS = {
  clasica: {
    label: 'CLÁSICA',
    draw(ctx, ship) {
      // Silueta clásica: triángulo blanco con muesca trasera
      ctx.strokeStyle = '#fff';
      ctx.lineWidth   = 1.5;
      ctx.lineJoin    = 'round';
      ctx.beginPath();
      ctx.moveTo( 20,  0);   // nariz
      ctx.lineTo(-12, -9);   // ala izquierda
      ctx.lineTo( -7,  0);   // muesca trasera
      ctx.lineTo(-12,  9);   // ala derecha
      ctx.closePath();
      ctx.stroke();
      drawThrustFlame(ctx, ship);
    },
  },

  neon: {
    label: 'NEÓN',
    draw(ctx, ship) {
      ctx.lineJoin    = 'round';
      ctx.strokeStyle = '#4dd2ff';
      ctx.lineWidth   = 1.8;
      ctx.shadowColor = '#4dd2ff';
      ctx.shadowBlur  = 12;
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
      // Núcleo más claro, sin brillo
      ctx.shadowBlur  = 0;
      ctx.strokeStyle = '#d9f8ff';
      ctx.lineWidth   = 0.8;
      ctx.stroke();
      drawThrustFlame(ctx, ship, 'rgba(77, 210, 255, 0.9)');
    },
  },

  retro: {
    label: 'RETRO',
    draw(ctx, ship) {
      ctx.lineJoin    = 'round';
      ctx.fillStyle   = 'rgba(255, 90, 40, 0.25)';
      ctx.strokeStyle = '#ff6b3d';
      ctx.lineWidth   = 1.8;
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Detalle interior en amarillo
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo( 12,  0);
      ctx.lineTo( -6, -4.5);
      ctx.lineTo( -3,  0);
      ctx.lineTo( -6,  4.5);
      ctx.closePath();
      ctx.stroke();
      drawThrustFlame(ctx, ship, 'rgba(255, 107, 61, 0.9)');
    },
  },

  fantasma: {
    label: 'FANTASMA',
    draw(ctx, ship) {
      ctx.lineJoin    = 'round';
      ctx.strokeStyle = 'rgba(190, 200, 255, 0.85)';
      ctx.lineWidth   = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      drawThrustFlame(ctx, ship, 'rgba(190, 200, 255, 0.7)');
    },
  },

  // Skin especial: nave morada del doble de tamaño (visual y colisión) que
  // otorga puntos dobles. Es la única skin con `scale` y `scoreMultiplier`.
  morada: {
    label: 'MORADA',
    scale: 2,
    scoreMultiplier: 2,
    draw(ctx, ship) {
      ctx.lineJoin    = 'round';
      ctx.fillStyle   = 'rgba(178, 107, 255, 0.22)';
      ctx.strokeStyle = '#b26bff';
      ctx.lineWidth   = 1.8;
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Detalle interior en violeta claro
      ctx.strokeStyle = '#e0c8ff';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo( 12,  0);
      ctx.lineTo( -6, -4.5);
      ctx.lineTo( -3,  0);
      ctx.lineTo( -6,  4.5);
      ctx.closePath();
      ctx.stroke();
      drawThrustFlame(ctx, ship, 'rgba(178, 107, 255, 0.9)');
    },
  },
};

const SKIN_IDS = Object.keys(SKIN_DEFS);
const SKIN_STORAGE_KEY = 'asteroids.skin';

function loadSelectedSkin() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    if (saved && SKIN_DEFS[saved]) return saved;
  } catch (e) { /* almacenamiento no disponible */ }
  return SKIN_IDS[0];
}

function saveSelectedSkin(id) {
  try { localStorage.setItem(SKIN_STORAGE_KEY, id); } catch (e) { /* ignorar */ }
}

let selectedSkinId = loadSelectedSkin();
let menuIndex = Math.max(0, SKIN_IDS.indexOf(selectedSkinId));

// Multiplicador de puntaje según la skin equipada (MORADA otorga ×2).
function skinScoreMultiplier(ship) {
  const skin = SKIN_DEFS[ship.skinId] || SKIN_DEFS[SKIN_IDS[0]];
  return skin.scoreMultiplier || 1;
}

// Dibuja una miniatura de la skin apuntando hacia arriba (para el menú)
function drawSkinPreview(skinId, x, y, scale = 1) {
  const skin = SKIN_DEFS[skinId];
  // Las skins con `scale` propio (MORADA, 2×) se compensan en parte para que
  // la vista previa quepa en la tarjeta pero siga viéndose más grande.
  const fit = skin.scale ? scale * Math.sqrt(skin.scale) : scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(fit, fit);
  skin.draw(ctx, { thrusting: true });   // nave de mentira: solo se usa thrusting
  ctx.restore();
}

function drawSkinMenu() {
  const CARD_W = 128;
  const CARD_H = 190;
  const GAP    = 16;
  const n      = SKIN_IDS.length;
  const totalW = n * CARD_W + (n - 1) * GAP;
  const x0     = (W - totalW) / 2;
  const cardY  = 170;

  ctx.textAlign = 'center';

  ctx.fillStyle = '#fff';
  ctx.font      = 'bold 46px monospace';
  ctx.fillText('SKINS', W / 2, 110);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font      = '16px monospace';
  ctx.fillText('ELEGIR APARIENCIA DE LA NAVE', W / 2, 142);

  for (let i = 0; i < n; i++) {
    const id       = SKIN_IDS[i];
    const skin     = SKIN_DEFS[id];
    const x        = x0 + i * (CARD_W + GAP);
    const selected = i === menuIndex;

    if (selected) {
      ctx.fillStyle = 'rgba(255,217,77,0.08)';
      ctx.fillRect(x, cardY, CARD_W, CARD_H);
    }
    ctx.lineWidth   = selected ? 2 : 1;
    ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.strokeRect(x, cardY, CARD_W, CARD_H);

    drawSkinPreview(id, x + CARD_W / 2, cardY + CARD_H / 2 - 14, 1.9);

    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.7)';
    ctx.font      = '15px monospace';
    ctx.fillText(skin.label, x + CARD_W / 2, cardY + CARD_H - 22);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font      = '16px monospace';
  ctx.fillText('←  →  ELEGIR SKIN   —   ESPACIO PARA JUGAR', W / 2, H - 110);
}

function showMenu() {
  state     = 'menu';
  menuIndex = Math.max(0, SKIN_IDS.indexOf(selectedSkinId));
}

// Estrella fugaz: máximo una a la vez, con aparición periódica.
function updateStarSpawn(dt) {
  starTimer -= dt;
  if (starTimer > 0) return;
  if (!asteroids.some(a => a.kind === 'estrella'))
    asteroids.push(new ShootingStar());
  starTimer = rand(12, 20);
}

// Ítem de power-up: máximo uno a la vez, con aparición periódica.
function updatePickupSpawn(dt) {
  pickupTimer -= dt;
  if (pickupTimer > 0) return;
  if (pickups.length === 0) spawnPickup();
  pickupTimer = rand(12, 20);
}

function spawnPickup() {
  // Cualquier power-up cuyo disparador sea "recogido" puede aparecer como ítem.
  const ids = Object.entries(POWERUP_DEFS)
    .filter(([, def]) => def.trigger && def.trigger.event === 'pickupCollected')
    .map(([id]) => id);
  if (!ids.length) return;

  const SAFE_DIST = 130;
  let x, y;
  do {
    x = rand(60, W - 60);
    y = rand(60, H - 60);
  } while (Math.hypot(x - ship.x, y - ship.y) < SAFE_DIST);

  pickups.push(new Pickup(x, y, ids[randInt(0, ids.length - 1)]));
}

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  pickups   = [];
  particles = [];
  activePowerups = new Map();
  starTimer   = 8;   // primera estrella fugaz a los ~8 s
  pickupTimer = 8;   // primer ítem de power-up a los ~8 s
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  asteroids = [];   // descarta estrellas fugaces pendientes
  pickups   = [];   // descarta ítems de power-up pendientes
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  clearPowerups();
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (state === 'menu') {
    const n = SKIN_IDS.length;
    if (pressed('ArrowLeft'))  menuIndex = (menuIndex - 1 + n) % n;
    if (pressed('ArrowRight')) menuIndex = (menuIndex + 1) % n;
    const id = SKIN_IDS[menuIndex];
    if (id !== selectedSkinId) {
      selectedSkinId = id;
      saveSelectedSkin(id);
    }
    if (pressed('Space')) initGame();
    return;
  }

  if (state === 'gameover') {
    if (pressed('Space')) showMenu();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  pickups.forEach(p => p.update(dt));
  particles.forEach(p => p.update(dt));

  updatePowerups(dt);
  updateStarSpawn(dt);
  updatePickupSpawn(dt);

  bullets   = bullets.filter(b => !b.dead);
  pickups   = pickups.filter(p => !p.dead);
  particles = particles.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points * skinScoreMultiplier(ship);
        explode(a.x, a.y, a.kind === 'estrella' ? 14 : a.size * 5);
        newAsteroids.push(...a.split());
        onAsteroidDestroyed(a);
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (a.dead) continue;
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (ship.shield) {
          // El escudo absorbe el impacto: destruye el asteroide sin puntos
          a.dead = true;
          ship.shieldFlash = 0.35;
          explode(a.x, a.y, a.size * 5);
        } else {
          killShip();
          break;
        }
      }
    }
    asteroids = asteroids.filter(a => !a.dead);
  }

  // Nave vs ítem de power-up (se recoge al pasar por encima)
  for (const p of pickups) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      explode(p.x, p.y, 10);
      onPickupCollected(p);
    }
  }
  pickups = pickups.filter(p => !p.dead);

  // Nivel completado (las estrellas fugaces no cuentan)
  if (!asteroids.some(a => a.kind !== 'estrella')) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo( 9,  0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3,  0);
  ctx.lineTo(-6,  5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawPowerupTimers() {
  const BAR_W = 120;
  const BAR_H = 5;
  let y = 46;

  ctx.textAlign = 'left';
  ctx.font = '13px monospace';

  for (const [id, remaining] of activePowerups) {
    const def   = POWERUP_DEFS[id];
    const ratio = Math.max(0, Math.min(1, remaining / def.duration));

    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`${def.label}  ${Math.ceil(remaining)}s`, 14, y);

    // Pista y relleno que se vacía con el tiempo restante
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(14, y + 8, BAR_W, BAR_H);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(14, y + 8, BAR_W * ratio, BAR_H);

    y += 28;
  }
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  drawPowerupTimers();

  // Skin equipada
  ctx.textAlign = 'left';
  ctx.font      = '13px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText(`SKIN ${SKIN_DEFS[ship.skinId].label}`, 14, H - 14);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  if (state === 'menu') {
    drawSkinMenu();
    return;
  }

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  pickups.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA VOLVER AL MENÚ`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

showMenu();
requestAnimationFrame(loop);
