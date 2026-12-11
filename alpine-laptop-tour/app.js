const journey = document.querySelector(".journey");
const stage = document.querySelector(".stage");
const room = document.querySelector(".room");
const laptop = document.querySelector(".laptop");
const screen = document.querySelector(".screen");
const opening = document.querySelector(".opening");
const destination = document.querySelector(".destination");
const terminal = document.querySelector(".terminal");
const query = document.querySelector(".query");
const progressBar = document.querySelector(".progress");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const search = "Lakes in the Dolomites";
const checkpoints = [0, .38, .49, 1];
let frame = 0;
let current;
let target;
let from;
let startedAt;
let camera;
let lastWheelAt = -Infinity;
let wheelTotal = 0;

function measure() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  camera = {
    height,
    width,
    distance: journey.offsetHeight - height,
    targetX: laptop.offsetLeft,
    targetY: laptop.offsetTop,
    fillScale: Math.max(width / screen.clientWidth, height / screen.clientHeight) * 1.13,
  };
}

const clamp = (value) => Math.min(1, Math.max(0, value));

function ease(start, end, value) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function render(progress) {
  const { width, height, targetX, targetY, fillScale } = camera;
  const approach = ease(.04, .38, progress);
  const dive = ease(.49, .82, progress);
  const closeup = 1 + approach * .95;
  const scale = closeup + (Math.max(closeup, fillScale) - closeup) * dive;

  // Follow the center of the screen as the camera moves forward.
  const centerX = targetX + (width / 2 - targetX) * approach;
  const centerY = targetY + (height / 2 - targetY) * approach;
  room.style.transform = `translate3d(${centerX - targetX * scale}px, ${centerY - targetY * scale}px, 0) scale(${scale})`;
  laptop.style.setProperty("--lid-angle", `${-17 * (1 - approach)}deg`);
  opening.style.opacity = 1 - ease(.02, .19, progress);
  opening.inert = progress >= .19;

  query.textContent = search.slice(0, Math.floor(search.length * clamp((progress - .38) / .105)));
  terminal.style.opacity = 1 - ease(.51, .67, progress);

  const reveal = ease(.80, .94, progress);
  destination.style.opacity = reveal;
  destination.style.pointerEvents = reveal > .65 ? "auto" : "none";
  destination.inert = reveal <= .65;
  progressBar.style.transform = `scaleX(${progress})`;
}

function update(now) {
  frame = 0;
  if (reducedMotion.matches) {
    current = undefined;
    opening.style.opacity = "";
    opening.inert = false;
    destination.style.opacity = "";
    destination.style.pointerEvents = "";
    destination.inert = false;
    return;
  }

  const scrollProgress = clamp(-journey.getBoundingClientRect().top / camera.distance);
  const next = checkpoints[Math.round(scrollProgress * (checkpoints.length - 1))];

  if (current === undefined) {
    current = target = next;
  } else if (next !== target) {
    from = current;
    target = next;
    startedAt = now;
  }

  if (current !== target) {
    const duration = target === .49 && from >= .38 && from < .49 ? 1050 : 900;
    const elapsed = clamp((now - startedAt) / duration);
    current = elapsed === 1 ? target : from + (target - from) * ease(0, 1, elapsed);
    if (elapsed < 1) queueUpdate();
  }
  render(current);
}

function queueUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}

function advanceOnWheel(event) {
  if (reducedMotion.matches || event.ctrlKey || event.shiftKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;

  const top = journey.getBoundingClientRect().top;
  if (top > 1 || top < -camera.distance - 1) return;

  const now = performance.now();
  const newGesture = now - lastWheelAt > 160;
  lastWheelAt = now;
  if (newGesture) wheelTotal = 0;

  const stepHeight = camera.distance / (checkpoints.length - 1);
  const currentStep = Math.round(-top / stepHeight);
  const lastStep = checkpoints.length - 1;
  // Let a new downward gesture carry the lake scene naturally into the guide.
  if (currentStep === lastStep && event.deltaY > 0 && wheelTotal !== null) return;

  event.preventDefault();
  if (wheelTotal === null) return;
  wheelTotal += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? camera.height : 1);
  if (Math.abs(wheelTotal) < 24) return;

  const direction = Math.sign(wheelTotal);
  wheelTotal = null;
  const step = currentStep + direction;
  if (step < 0) return;
  window.scrollTo(0, window.scrollY + top + step * stepHeight);
}

function refresh() {
  if (!reducedMotion.matches) measure();
  queueUpdate();
}

window.addEventListener("wheel", advanceOnWheel, { passive: false });
window.addEventListener("scroll", queueUpdate, { passive: true });
window.addEventListener("resize", refresh);
reducedMotion.addEventListener("change", refresh);
refresh();

