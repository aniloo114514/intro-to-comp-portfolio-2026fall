// SETTINGS
const ML_PER_BITE = 30;
const FULL_AT = 50;
const BURST_AT = 4000 / ML_PER_BITE;
const BLACKOUT_MS = 5000;
const HUNGRY_BELOW = 4;
const DIGEST_EVERY = 450;
const MAX_LAG = 1500;
const SLOW_FPS = 8;
const STARVE_AFTER = 3000;
const STARVE_EVERY = 500;
let menu = {}, particles = [], waiting = [];
let loaded = false, loadError = false;
let score = 0, eaten = 0, lastDigest = 0, hungrySince = null;
let lastPenalty = 0, freezeUntil = 0, lastFood = null;
let gentle = false;
const UI_FONT = 'Arial';
let lastFeedAt = -1000, meterLevel = 0, blackoutUntil = 0;
let blackoutArmed = true;
const ink = '#f5f5f7', red = '#ff6965', yellow = '#ffd36b';
const colors = ['#ef9c93','#efd787','#c8a38b','#e2abc3','#efdfb5','#dba77f',
  '#c7abe4','#e6ae8d','#b6d9cf','#e9c18b','#e4a18b','#d8bd9a','#c2d9e4',
  '#bfd5a6','#b7cae3','#e6b196','#dac390','#b1d4c5','#eda6c0','#c3d5ab',
  '#d2b2df','#efba8b','#a6d8bd','#d8b29b','#e2cd94','#e3b08b'];
// SETUP
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(window.devicePixelRatio || 1);
  textFont('Courier New');
  textStyle(BOLD);
  describe('Type to feed an ASCII stomach. Eating too quickly causes lag. Pause to digest.');
  createElement('style', 'html,body{margin:0;padding:0;overflow:hidden;background:#000000}canvas{display:block}');
  gentle = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadStrings('foods.txt', lines => {
    parseFoods(lines);
    loaded = Object.keys(menu).length > 0;
    loadError = !loaded;
    lastDigest = millis();
  }, () => { loadError = true; });
}
// PARSER
function parseFoods(lines) {
  let item = null;
  for (let line of lines) {
    if (line.startsWith('@food')) {
      let parts = line.split('|').map(part => part.trim());
      if (parts.length < 5) { item = null; continue; }
      item = { letter: parts[1], name: parts[2], author: parts[3], url: parts[4], lines: [] };
      menu[item.letter] = item;
    } else if (item) item.lines.push(line);
  }
  for (let item of Object.values(menu)) {
    while (item.lines.length && !item.lines[item.lines.length - 1].trim()) item.lines.pop();
    if (!item.lines.length) item.lines = [item.letter];
  }
}
// INPUT
function keyTyped(event) {
  if (event && (event.ctrlKey || event.metaKey || event.altKey)) return;
  if (document.activeElement && /BUTTON|A|INPUT/.test(document.activeElement.tagName)) return;
  if (loaded) feed(key);
  return false;
}
function feed(character) {
  if (!loaded) return;
  let letter = character.toUpperCase();
  let index = letter.charCodeAt(0) - 65;
  if (index < 0 || index > 25 || letter.length !== 1) {
    letter = String.fromCharCode(65 + floor(random(26)));
  }
  let item = menu[letter] || { letter, name: 'LETTER', author: 'No artwork', url: '', lines: [letter] };
  waiting.push({ item, due: millis() + currentLag() });
  score++;
  eaten++;
  lastFeedAt = millis();
}
function currentLag() { return particles.length >= FULL_AT ? MAX_LAG : 0; }
function bodyState() { return particles.length < HUNGRY_BELOW ? 'HUNGRY' : particles.length >= FULL_AT ? 'FULL' : 'EATING'; }
// LOOP
function draw() {
  const now = millis();
  if (!loaded) {
    background('#000000'); fill(ink); noStroke(); textAlign(CENTER, CENTER); textSize(16);
    text(loadError ? 'FOODS.TXT NOT FOUND OR EMPTY\nAdd foods.txt beside sketch.js, then restart.' : 'LOADING FOODS...', width/2, height/2);
    return;
  }
  let state = bodyState();
  frameRate(state === 'FULL' ? SLOW_FPS : 60);
  if (state !== 'FULL') freezeUntil = 0;
  let overloaded = particles.length >= BURST_AT || now < blackoutUntil;
  if (!overloaded && now < freezeUntil) return;
  if (!overloaded && state === 'FULL' && !gentle && random() < 0.05) {
    freezeUntil = now + random(200, 700);
    return;
  }
  release(now);
  digest(now);
  if (blackoutUntil === 0 && particles.length < BURST_AT) blackoutArmed = true;
  if (particles.length >= BURST_AT && blackoutArmed && blackoutUntil === 0) {
    blackoutUntil = now + BLACKOUT_MS;
    blackoutArmed = false;
  }
  if (blackoutUntil > 0 && now >= blackoutUntil) blackoutUntil = 0;
  if (now < blackoutUntil) {
    frameRate(60);
    background('#000000');
    for (let particle of particles) particle.run(false);
    particles = particles.filter(particle => !particle.isDead());
    updateHunger(now, bodyState());
    return;
  }
  drawBackground();
  drawStatus();
  for (let i = particles.length - 1; i >= 0; i--) {
    let particle = particles[i];
    particle.run();
    if (particle.isDead()) {
      particles.splice(i, 1);
    }
  }
  state = bodyState();
  updateHunger(now, state);
  drawHUD(now, state);
}
// QUEUE
function release(now) {
  while (waiting.length && (particles.length < FULL_AT || waiting[0].due <= now)) {
    let next = waiting.shift();
    particles.push(new Particle(random(width * 0.12, width * 0.88), -120, next.item));
    lastFood = next.item;
  }
}
// DIGESTION
function digest(now) {
  if (now - lastDigest >= DIGEST_EVERY) {
    let oldest = particles.find(food => !food.digesting);
    if (oldest) oldest.digesting = true;
    lastDigest = now;
  }
}
function updateHunger(now, state) {
  if (state !== 'HUNGRY') { hungrySince = null; return; }
  if (hungrySince === null) { hungrySince = now; lastPenalty = now + STARVE_AFTER; }
  if (score > 0 && now - hungrySince >= STARVE_AFTER && now - lastPenalty >= STARVE_EVERY) {
    let points = floor((now - lastPenalty) / STARVE_EVERY);
    score = max(0, score - points);
    lastPenalty += points * STARVE_EVERY;
  }
}
// PARTICLE
class Particle {
  constructor(x, y, item) {
    this.position = createVector(x, y);
    this.acceleration = createVector(0, 0);
    this.velocity = createVector(random(-0.4, 0.4), random(0, 1));
    this.lifespan = 255;
    this.item = item;
    this.digesting = false;
    this.landed = false;
    this.floorRatio = random(0.65, 0.9);
    this.tint = colors[item.letter.charCodeAt(0) - 65] || ink;
  }

  run(visible = true) {
    let gravity = createVector(0, 0.3);
    this.applyForce(gravity);
    this.update();
    if (visible) this.show();
  }

  applyForce(force) {
    this.acceleration.add(force);
  }

  update() {
    this.velocity.add(this.acceleration);
    this.position.add(this.velocity);
    this.acceleration.mult(0);
    let floorY = min(height - 110, height * this.floorRatio);
    if (this.position.y >= floorY) {
      this.position.y = floorY;
      this.velocity.mult(0);
      this.landed = true;
    }
    this.position.x = constrain(this.position.x, 35, width - 35);
    if (this.digesting) this.lifespan -= 255 / 24;
  }

  show() {
    let lines = this.item.lines.map(line => line.replace(/\bjgs\b/g, '   '));
    let margin = min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
    if (Number.isFinite(margin)) lines = lines.map(line => line.slice(margin).trimEnd());
    let longest = max(...lines.map(line => line.length), 8);
    let target = min(240, width * 0.56, height * 0.32);
    let size = max(1, floor(min(25, target / max(longest * 0.61, lines.length * 1.15))));
    let leading = round(size * 1.15);
    let w = longest * size * 0.61, h = lines.length * leading;
    let x = constrain(this.position.x, w / 2 + 12, width - w / 2 - 12);
    let y = min(this.position.y, height - h / 2 - 16);
    push();
    drawingContext.globalAlpha = max(0, this.lifespan) / 255;
    noStroke(); fill(this.tint); textFont('Courier New'); textStyle(BOLD);
    textAlign(LEFT, TOP); textSize(size); textLeading(leading);
    text(lines.join('\n'), round(x - w / 2), round(y - h / 2));
    pop();
  }

  isDead() {
    return this.lifespan < 0;
  }
}

// BACKGROUND
function drawBackground() {
  background('#000000');
}
// STATUS
function visualStage() {
  if (particles.length < HUNGRY_BELOW) return 'STARVING';
  if (particles.length * ML_PER_BITE >= 3000) return 'TOO MUCH';
  if (particles.length >= FULL_AT) return 'FULL';
  if (particles.length * ML_PER_BITE < 600) return 'HUNGRY';
  return 'EATING';
}
function drawStatus() {
  push();
  let now = millis(), word = visualStage();
  let x = width * 0.5, y = height * 0.49;
  textFont(UI_FONT); textStyle(BOLDITALIC); textSize(100);
  let label = word === 'TOO MUCH' ? 'TOO\nMUCH' : word;
  let widest = max(...label.split('\n').map(line => textWidth(line)));
  let size = min(height * (word === 'TOO MUCH' ? 0.49 : 0.72), width * (word === 'FULL' ? 1.08 : 0.98) / widest * 100);
  let opacity = 44, tint = ink;
  if (word === 'STARVING') {
    tint = red; opacity = 58;
    if (!gentle) {
      x += sin(now * 0.083) * 6 + sin(now * 0.137) * 3;
      y += cos(now * 0.097) * 3;
    }
  } else if (word === 'HUNGRY') {
    tint = '#efa49a'; opacity = 50;
    if (!gentle) y -= pow(max(0, sin(now / 210)), 2) * 15;
  } else if (word === 'EATING') {
    opacity = 40;
    if (!gentle) y += sin(now / 1100) * 6;
  } else if (word === 'FULL') {
    tint = yellow; opacity = 64; size *= 1.12;
    y += height * 0.025;
    if (!gentle) x += sin(floor(now / 450) * 2) * 4;
  } else {
    tint = '#ffad7c'; size *= 1.26; opacity = 70;
    if (!gentle) {
      let tick = floor(now / 200);
      x += sin(tick * 4.7) * 16;
      y += cos(tick * 3.1) * 6;
      opacity = floor(now / 500) % 2 === 0 ? 70 : 22;
    }
  }
  textFont(UI_FONT);
  textStyle(BOLDITALIC);
  textAlign(CENTER, CENTER); textSize(round(size)); textLeading(round(size * 0.86));
  let c = color(tint); c.setAlpha(opacity); fill(c); noStroke();
  text(label, round(x), round(y));

  pop();
}
// HUD
function drawHUD(now, state) {
  push();
  textFont(UI_FONT); textStyle(BOLD); noStroke();
  let top = max(28, height * 0.055);
  let pulse = gentle ? 0 : max(0, 1 - (now - lastFeedAt) / 280);
  textAlign(CENTER, TOP); textSize(11); fill('#a1a1a6');
  text('SCORE', width / 2, top);
  push(); translate(round(width / 2), round(top + 19 - pulse * 2));
  fill(ink); textSize(width < 600 ? 27 : 34); text(String(score), 0, 0); pop();
  textAlign(RIGHT, TOP); textSize(14); textStyle(NORMAL);
  let lagColor = color(state === 'FULL' ? yellow : '#b0b0b5');
  if (particles.length * ML_PER_BITE >= 3500 && !gentle) {
    lagColor.setAlpha(70 + 185 * (0.5 + 0.5 * cos(now * TWO_PI / 1000)));
  }
  fill(lagColor);
  text(round(currentLag()) + ' ms', width - max(28, width * 0.045), top + 4);
  let quiet = min(1, max(0, (now - lastFeedAt - 600) / 1000));
  let hint = color(ink); hint.setAlpha(eaten === 0 ? 235 : 150 + quiet * 65);
  fill(hint); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(width < 600 ? 16 : 18);
  text('TYPE TO FEED', width / 2, height * 0.5);
  drawMeter(now, state);
  pop();
}

// METER
function drawMeter(now, state) {
  let target = min(1, particles.length / BURST_AT);
  meterLevel = lerp(meterLevel, target, gentle ? 1 : 1 - Math.exp(-min(deltaTime, 200) / 180));
  let w = width < 600 ? 8 : 10, h = min(260, height * 0.36);
  let x = max(26, width * 0.045), y = (height - h) / 2;
  push(); noStroke(); fill('#252527'); rect(x, y, w, h, w / 2);
  if (meterLevel > 0.002) {
    let fillH = max(w, h * meterLevel);
    fill(state === 'FULL' ? yellow : ink);
    rect(x, y + h - fillH, w, fillH, w / 2);
  }
  let fullY = y + h * (1 - FULL_AT / BURST_AT);
  fill('#000000'); rect(x - 1, fullY - 1, w + 2, 2);
  textFont(UI_FONT); textStyle(NORMAL); textAlign(LEFT, CENTER); textSize(11);
  fill('#b0b0b5'); text('1500', x + w + 9, fullY);
  textAlign(LEFT, TOP); textSize(13); fill(ink);
  text(particles.length * ML_PER_BITE + ' ml', x - 1, y + h + 16);
  fill('#a1a1a6'); textSize(11); text('/ 4000', x - 1, y + h + 33);
  pop();
}

function resetSystem() {
  particles = []; waiting = []; score = 0; eaten = 0; lastFood = null;
  hungrySince = null; freezeUntil = 0; lastDigest = millis();
  lastFeedAt = -1000; meterLevel = 0; blackoutUntil = 0; blackoutArmed = true;
}
// RESIZE
function windowResized() {
  pixelDensity(window.devicePixelRatio || 1);
  resizeCanvas(windowWidth, windowHeight);
}
