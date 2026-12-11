"use strict";

const byId = id => document.getElementById(id);
const saveKey = "lantern-drift-v1";
const state = { bank: 24, pending: 0, wisps: 1, level: 0, harvested: 0, beaconUntil: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  for (const key of Object.keys(state)) {
    if (key === "wisps") continue;
    if (Number.isSafeInteger(saved?.[key]) && saved[key] >= 0) state[key] = saved[key];
  }
} catch {}
let garden;
let paused = false;
let ready = false;

function save() {
  const { bank, pending, level, harvested, beaconUntil } = state;
  try { localStorage.setItem(saveKey, JSON.stringify({ bank, pending, level, harvested, beaconUntil })); } catch {}
}

const format = value => value.toLocaleString();
const wispCost = () => Math.ceil(24 * 1.55 ** (state.wisps - 1));
const polishCost = () => Math.ceil(40 * 1.65 ** state.level);
const beaconTime = () => Math.max(0, Math.ceil((state.beaconUntil - Date.now()) / 1000));
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let audio;
let ambience;
let soundOn = true;
let lastHit = -Infinity;
let hitNote = 0;
const kalimbaScale = [261.63, 329.63, 392, 440, 392, 329.63];
try { soundOn = localStorage.getItem("lantern-drift-muted") !== "true"; } catch {}

function unlockSound() {
  if (!soundOn || !AudioEngine) return;
  try {
    audio ??= new AudioEngine();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    if (!ambience) createAmbience();
  } catch {}
}

function createAmbience() {
  const output = audio.createGain();
  output.gain.value = 0;
  output.connect(audio.destination);
  const breath = audio.createGain();
  breath.gain.value = .65;
  breath.connect(output);

  for (const [frequency, level] of [[130.81, .33], [196, .24], [261.63, .12]]) {
    const tone = audio.createOscillator();
    const voice = audio.createGain();
    tone.frequency.value = frequency;
    voice.gain.value = level;
    tone.connect(voice);
    voice.connect(breath);
    tone.start();
  }

  const swell = audio.createOscillator();
  const depth = audio.createGain();
  swell.frequency.value = .09;
  depth.gain.value = .22;
  swell.connect(depth);
  depth.connect(breath.gain);
  swell.start();

  ambience = output;
  updateAmbience();
}

function updateAmbience() {
  if (!ambience) return;
  ambience.gain.setTargetAtTime(soundOn && !paused ? .035 : 0, audio.currentTime, .35);
}

function playSound(event) {
  if (!soundOn || audio?.state !== "running") return;
  const now = audio.currentTime;
  if (event === "hit" && now - lastHit < .13) return;
  if (event === "hit") lastHit = now;
  const notes = {
    hit: [kalimbaScale[hitNote++ % kalimbaScale.length]],
    break: [329.63, 523.25],
    harvest: [261.63, 392, 523.25]
  }[event];
  notes.forEach((pitch, index) => {
    pluckKalimba(pitch, now + index * .105, event === "hit" ? .034 : .058);
  });
}

function pluckKalimba(pitch, start, strength) {
  // Short, inharmonic overtones give the pluck a metallic attack.
  const partials = [
    { ratio: 1, level: 1, decay: .56 },
    { ratio: 2.76, level: .18, decay: .12 },
    { ratio: 5.41, level: .07, decay: .045 }
  ];
  for (const { ratio, level, decay } of partials) {
    const end = start + decay;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = "sine";
    tone.frequency.setValueAtTime(pitch * ratio, start);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(strength * level, start + .006);
    volume.gain.exponentialRampToValueAtTime(strength * level * .2, start + decay * .3);
    volume.gain.exponentialRampToValueAtTime(.0001, end);
    tone.connect(volume);
    volume.connect(audio.destination);
    tone.start(start);
    tone.stop(end);
  }
}

function refreshSoundButton() {
  byId("sound").disabled = !AudioEngine;
  byId("sound").textContent = !AudioEngine ? "Sound unavailable" : soundOn ? "Sound on" : "Sound off";
  byId("sound").setAttribute("aria-pressed", String(soundOn && !!AudioEngine));
}

refreshSoundButton();
window.addEventListener("click", unlockSound, true);
byId("sound").onclick = () => {
  soundOn = !soundOn;
  try { localStorage.setItem("lantern-drift-muted", String(!soundOn)); } catch {}
  refreshSoundButton();
  unlockSound();
  updateAmbience();
};
function updatePanel() {
  const seconds = beaconTime();
  byId("bank").textContent = format(state.bank);
  byId("pending").textContent = format(state.pending);
  byId("count").textContent = state.wisps + (state.wisps === 1 ? " wisp" : " wisps");
  byId("field-status").textContent = paused ? "Field paused" : seconds ? "Beacon lit" : "The tidal garden";
  byId("collect").disabled = !ready || state.pending === 0;
  byId("pause").disabled = !ready;
  describeUpgrade("add", "Call a wisp", state.wisps === 12 ? "Garden full" : format(wispCost()) + " light",
    !ready || state.bank < wispCost() || state.wisps >= 12);
  describeUpgrade("upgrade", "Polish lanterns", format(polishCost()) + " light · " + (2 + state.level) + " light per hit",
    !ready || state.bank < polishCost());
  describeUpgrade("surge", "Kindle a beacon", seconds ? seconds + "s of double light remaining" : "65 light · Double light for 30s",
    !ready || state.bank < 65 || seconds > 0);
}

function describeUpgrade(id, name, detail, unavailable) {
  const button = byId(id);
  const description = name + " · " + detail;
  button.title = description;
  button.setAttribute("aria-label", description);
  button.setAttribute("aria-disabled", String(unavailable));
}

function transact(change, message) {
  change();
  save();
  updatePanel();
  byId("message").textContent = message;
}

byId("collect").onclick = () => {
  const amount = state.pending;
  playSound("harvest");
  transact(() => {
    state.bank += amount;
    state.harvested += amount;
    state.pending = 0;
  }, "Harvested " + format(amount) + " light. Lifetime harvest " + format(state.harvested) + ".");
};
byId("add").onclick = () => {
  if (!ready || state.bank < wispCost() || state.wisps >= 12) return;
  transact(() => {
    state.bank -= wispCost();
    state.wisps++;
    garden.addWisp();
  }, "A new wisp joined the garden.");
};
byId("upgrade").onclick = () => {
  if (!ready || state.bank < polishCost()) return;
  transact(() => {
    state.bank -= polishCost();
    state.level++;
  }, "Each wisp now gathers more light.");
};
byId("surge").onclick = () => {
  if (!ready || state.bank < 65 || beaconTime()) return;
  transact(() => {
    state.bank -= 65;
    state.beaconUntil = Date.now() + 30000;
  }, "The beacon doubles your light for 30 seconds.");
};
byId("pause").onclick = () => {
  paused = !paused;
  updateAmbience();
  byId("pause").setAttribute("aria-pressed", String(paused));
  byId("pause").textContent = paused ? "Resume field" : "Pause field";
  updatePanel();
};
updatePanel();

if (!window.Phaser) {
  byId("load-error").hidden = false;
} else {
  class Garden extends Phaser.Scene {
    create() {
      garden = this;
      this.cells = new Map();
      this.tiles = [];
      this.wisps = [];
      this.ripples = [];
      this.clock = 0;
      this.nextRefresh = 0;
      this.graphics = this.add.graphics();
      this.layout();
      this.addWisp();
      this.scale.on("resize", () => this.layout());
      this.input.on("pointerdown", pointer => {
        if (paused) return;
        const wisp = this.wisps[0];
        const dx = pointer.x - wisp.x;
        const dy = pointer.y - wisp.y;
        if (Math.hypot(dx, dy) > 4) this.setHeading(wisp, Math.atan2(dy, dx));
      });
      ready = true;
      updatePanel();
    }

    cell(col, row) {
      const key = col + "/" + row;
      if (!this.cells.has(key)) {
        const distance = Math.abs(col) + Math.abs(row);
        const strength = distance === 0 ? 0 : Math.min(5, 1 + distance);
        this.cells.set(key, { col, row, strength, health: strength, tone: Math.random() });
      }
      return this.cells.get(key);
    }

    layout() {
      const { width, height } = this.scale;
      this.centerX = width / 2;
      this.centerY = height / 2;
      this.size = Phaser.Math.Clamp(width / 17, 24, 50);
      const extent = Math.ceil((width + height) / (4 * this.size)) + 2;
      this.tiles = [];
      for (let row = -extent; row <= extent; row++) {
        for (let col = -extent; col <= extent; col++) {
          const tile = this.cell(col, row);
          tile.x = this.centerX + (col + row) * this.size;
          tile.y = this.centerY + (col - row) * this.size;
          tile.visible = tile.x >= 10 && tile.x <= width - 10 && tile.y >= 10 && tile.y <= height - 10;
          if (Math.abs(tile.x - this.centerX) < width / 2 + this.size &&
              Math.abs(tile.y - this.centerY) < height / 2 + this.size) this.tiles.push(tile);
        }
      }
      for (const wisp of this.wisps) {
        if (!this.cell(wisp.col, wisp.row).visible) {
          Object.assign(wisp, { u: 0, v: 0, col: 0, row: 0 });
        }
        this.positionWisp(wisp);
        wisp.trail = [];
      }
      this.ripples = [];
    }

    addWisp() {
      const number = this.wisps.length;
      const wisp = {
        u: 0, v: 0, col: 0, row: 0, speed: 81 + number % 4 * 8, trail: [],
        color: [0xc1ffdd, 0xffdc93, 0xd7c3ff, 0xa7f0ff][number % 4]
      };
      this.setHeading(wisp, -.23 + number * 2.4);
      this.positionWisp(wisp);
      this.wisps.push(wisp);
    }

    setHeading(wisp, angle) {
      const x = Math.cos(angle) * wisp.speed;
      const y = Math.sin(angle) * wisp.speed;
      wisp.du = (x + y) / 2;
      wisp.dv = (x - y) / 2;
      wisp.angle = angle;
    }

    positionWisp(wisp) {
      wisp.x = this.centerX + (wisp.u + wisp.v) * this.size;
      wisp.y = this.centerY + (wisp.u - wisp.v) * this.size;
    }

    crossEdge(wisp, coordinate, index, velocity, seconds) {
      const direction = Math.sign(wisp[velocity]);
      if (!direction) return;
      const current = wisp[coordinate];
      const next = wisp[coordinate] + wisp[velocity] * seconds / this.size;
      const edge = wisp[index] + direction * .5;
      const destination = wisp[index] + direction;
      const tile = index === "col" ? this.cell(destination, wisp.row) : this.cell(wisp.col, destination);
      const blocked = !tile.visible || tile.health > 0;
      // A rotated grid axis covers two screen coordinates, so project the arrow's radius.
      const padding = 14 / (Math.SQRT2 * this.size);
      const contact = edge - direction * padding;
      const limit = blocked ? contact : edge;
      if ((next - limit) * direction < 0) {
        wisp[coordinate] = next;
        return;
      }
      if (tile.visible && tile.health > 0) {
        tile.health--;
        const broken = tile.health === 0;
        playSound(broken ? "break" : "hit");
        state.pending += (2 + state.level) * (broken ? 3 : 1) * (beaconTime() ? 2 : 1);
        this.ripples.push({ x: tile.x, y: tile.y, color: broken ? 0xf3d894 : wisp.color, born: this.clock });
      }
      if (tile.visible && tile.health === 0) {
        if ((next - edge) * direction >= 0) wisp[index] = destination;
        wisp[coordinate] = next;
      } else {
        const remaining = Math.min(Math.abs(next - current), Math.abs(next - contact));
        wisp[coordinate] = contact - direction * remaining;
        wisp[velocity] *= -1;
      }
    }

    moveWisp(wisp, delta) {
      const elapsed = Math.min(delta, 100);
      const steps = Math.max(1, Math.ceil(elapsed / 8));
      const seconds = elapsed / steps / 1000;
      for (let step = 0; step < steps; step++) {
        this.crossEdge(wisp, "u", "col", "du", seconds);
        this.crossEdge(wisp, "v", "row", "dv", seconds);
      }
      wisp.angle = Math.atan2(wisp.du - wisp.dv, wisp.du + wisp.dv);
      this.positionWisp(wisp);
    }

    update(time, delta) {
      if (!paused) {
        this.clock += delta;
        for (const wisp of this.wisps) {
          this.moveWisp(wisp, delta);
          const last = wisp.trail.at(-1);
          if (!last || Math.hypot(last.x - wisp.x, last.y - wisp.y) > 5) {
            wisp.trail.push({ x: wisp.x, y: wisp.y });
            if (wisp.trail.length > 23) wisp.trail.shift();
          }
        }
        this.ripples = this.ripples.filter(ripple => this.clock - ripple.born < 720);
      }
      if (time >= this.nextRefresh) {
        this.nextRefresh = time + 250;
        updatePanel();
      }
      this.draw();
    }

    diamond(x, y, radius) {
      const g = this.graphics;
      g.beginPath().moveTo(x, y - radius).lineTo(x + radius, y)
        .lineTo(x, y + radius).lineTo(x - radius, y).closePath();
    }

    draw() {
      const g = this.graphics.clear();
      const tiles = [0x132725, 0x183431, 0x21423c, 0x2b5046, 0x365b4c];
      for (const tile of this.tiles) {
        const shade = Math.floor(tile.tone * tiles.length);
        const damaged = tile.health < tile.strength;
        g.fillStyle(tile.health === 0 ? 0x081314 : damaged ? 0x557263 : tiles[shade]);
        this.diamond(tile.x, tile.y, this.size - 1);
        g.fillPath();
      }
      for (const ripple of this.ripples) {
        const progress = (this.clock - ripple.born) / 720;
        g.lineStyle(2, ripple.color, .65 * (1 - progress));
        this.diamond(ripple.x, ripple.y, 5 + progress * this.size);
        g.strokePath();
      }
      for (const wisp of this.wisps) {
        wisp.trail.forEach((point, index) => {
          const strength = (index + 1) / wisp.trail.length;
          g.fillStyle(wisp.color, strength * .42).fillCircle(point.x, point.y, strength * 3);
        });
        const cos = Math.cos(wisp.angle);
        const sin = Math.sin(wisp.angle);
        const vertex = (along, across) => [wisp.x + along * cos - across * sin, wisp.y + along * sin + across * cos];
        g.fillStyle(wisp.color, .10).fillCircle(wisp.x, wisp.y, 20);
        g.fillStyle(wisp.color, .19).fillCircle(wisp.x, wisp.y, 12);
        g.fillStyle(wisp.color).beginPath().moveTo(...vertex(14, 0))
          .lineTo(...vertex(-8, 7)).lineTo(...vertex(-4, 0))
          .lineTo(...vertex(-8, -7)).closePath().fillPath();
      }
    }
  }

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "field",
    backgroundColor: "#0a1517",
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    scene: Garden
  });
  setInterval(save, 1000);
  window.addEventListener("pagehide", save);
}

