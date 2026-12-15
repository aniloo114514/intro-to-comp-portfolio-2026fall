// 1% ORDER
// A study after Vera Molnár's (Dés)Ordres.
// Molnár added 1% disorder to order. This poster does the opposite:
// almost every square is in disorder, and only 1% stay in perfect order.
//
// Click or tap = new poster.   Press S = save a PNG.

// Each palette is: paper, ink, accent, base
// accent = only for the ordered squares, base = the see-through color squares under the lines
let palettes = [
  ['#eceae4', '#141414', '#1f3fd1', '#c9735f'], // plotter paper, black pen, blue pen, terracotta
  ['#f3f0e8', '#c4161c', '#141414', '#9fb8e6'], // red pen on pale blue
  ['#18181a', '#e9e6dd', '#ffcf33', '#4b3fa8'], // carbon paper, violet
  ['#1b3aa8', '#eef1fb', '#ff9aa8', '#3f6ff2'], // blueprint
  ['#f1cfc6', '#27236b', '#e8421c', '#f4dc6b'], // pink newsprint, yellow
  ['#1f4a3a', '#e8ead9', '#ff7a59', '#3d8f6a'], // chalkboard
  ['#f4d03a', '#151515', '#d6221e', '#fff7d6'], // yellow pages, white
  ['#d9d2ee', '#2a1a5e', '#e0452c', '#a391e6']  // lilac
];

// Colors for the bars behind "1% ORDER" (a new one is picked for each poster)
let barColors = ['#c9735f', '#3f6ff2', '#e8421c', '#3d8f6a', '#f4c430', '#ff9aa8', '#8b6fe8', '#ff7a33', '#62c7c9'];

// Poster shape: portrait, width : height = 2 : 3
let posterW = 2;
let posterH = 3;

let paper, ink, accent, base, barColor;
let cell, cols, rows;  // the grid
let footerTop;         // where the small footer starts
let chaos;             // how strong the disorder is (changes each poster)
let layers;            // how many squares are nested in one cell
let lineW;             // line thickness
let ordered = [];      // cells that stay in order
let block;             // where the "1% ORDER" text block sits

function setup() {
  let cnv = createCanvas(400, 600);
  cnv.style('display', 'block');
  cnv.style('margin', '0 auto'); // center the poster on the screen
  newPoster();
}


// If the window changes size (for example, going fullscreen), make a new poster that fits
function windowResized() {
  newPoster();
}

function mousePressed() {
  newPoster();
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('1-percent-order', 'png');
  }
}

function newPoster() {
  // 1. CANVAS SIZE: portrait, as big as fits in the window
  let fit = min(windowWidth / posterW, windowHeight / posterH);
  resizeCanvas(floor(posterW * fit), floor(posterH * fit), true);

  // 2. COLORS
  let p = random(palettes);
  paper = p[0];
  ink = p[1];
  accent = p[2];
  base = color(p[3]);
  base.setAlpha(150); // see-through, so overlaps get darker
  barColor = random(barColors);
  background(paper);

  // 3. GRID: full screen, edge to edge (the last row is cut by the bottom edge)
  footerTop = height * 0.9;
  cols = floor(random(7, 12));
  cell = width / cols;
  rows = ceil(height / cell);

  // 4. SETTINGS THAT CHANGE EACH POSTER
  chaos = random(0.5, 1);
  layers = floor(random(5, 10));
  lineW = max(0.7, cell * 0.014);
  noiseSeed(floor(random(100000)));

  // 5. PLACE THE TEXT BLOCK FIRST, THEN PICK THE ORDERED SQUARES (never under the text)
  placeBlock();
  pickOrderedCells();

  // 6. DRAW: color base, disorder, order, the text block, then the footer
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      drawBaseCell(c, r);
    }
  }
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if (!isOrdered(c, r)) {
        drawMessyCell(c, r);
      }
    }
  }
  for (let i = 0; i < ordered.length; i++) {
    drawOrderedCell(ordered[i].col, ordered[i].row);
  }
  drawTextBlock();
  drawFooter();
}

// ---------- WHERE THINGS GO ----------

// Choose a random size and place for the "1% ORDER" block.
function placeBlock() {
  let margin = width * 0.06;
  let w = width * random(0.5, 0.82);
  let slot = w / 7.5;                  // "1% ORDER" = 7 letters + a half-width space
  let rowH = slot * random(0.9, 1.3);  // how tall one row of letters is
  let gap = rowH * 0.12;               // space between rows
  let rowCount = 1;                    // the title is written once
  let h = rowCount * rowH + (rowCount - 1) * gap;
  let spill = rowH * random(0.35, 0.7); // how far the bars stick out above and below

  block = {
    x: random(margin, width - margin - w),
    y: random(margin + spill, footerTop - margin - spill - h),
    w: w,
    h: h,
    slot: slot,
    rowH: rowH,
    gap: gap,
    rowCount: rowCount,
    spill: spill
  };
}

// Choose 1% of the squares (at least one) to stay in order.
// They must be whole squares, above the footer, and not under the text block.
function pickOrderedCells() {
  ordered = [];
  let pad = cell * 0.3;
  let free = [];

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      let x = c * cell;
      let y = r * cell;
      let aboveFooter = y + cell <= footerTop;
      let underText =
        x + cell > block.x - pad && x < block.x + block.w + pad &&
        y + cell > block.y - block.spill - pad && y < block.y + block.h + block.spill + pad;
      if (aboveFooter && !underText) {
        free.push({ col: c, row: r });
      }
    }
  }

  let visible = cols * floor(footerTop / cell);
  let howMany = max(1, round(visible * 0.01));
  for (let i = 0; i < howMany && free.length > 0; i++) {
    let k = floor(random(free.length));
    ordered.push(free[k]);
    free.splice(k, 1);
  }
}

function isOrdered(c, r) {
  for (let i = 0; i < ordered.length; i++) {
    if (ordered[i].col === c && ordered[i].row === r) {
      return true;
    }
  }
  return false;
}

// ---------- THE SQUARES ----------

// The color base: one see-through square per cell, pushed a little out of place.
// Where two squares overlap the color gets deeper.
function drawBaseCell(c, r) {
  let shift = cell * 0.1 * chaos;
  push();
  translate(c * cell + cell / 2, r * cell + cell / 2);
  rectMode(CENTER);
  noStroke();
  fill(base);
  square(random(-shift, shift), random(-shift, shift), cell * random(0.92, 1.08));
  pop();
}

// A cell in disorder: nested squares, each one turned, bent, and sometimes missing.
// Most cells are normal. A few are a little denser, and a few are a little lighter.
function drawMessyCell(c, r) {
  // noise() makes some areas of the poster wilder than others
  let local = map(noise(c * 0.4, r * 0.4), 0, 1, 0.5, 1.3);
  let mess = cell * 0.18 * chaos * local;

  let count = layers;    // how many nested squares
  let weight = lineW;    // line thickness
  let pen = color(ink);  // line color
  let extraLines = 0;    // straight lines across the cell
  if (random() < 0.3) {
    extraLines = 1;      // about 1 in 3 normal cells gets one extra line
  }

  let pick = random();
  if (pick < 0.08) {
    // A LITTLE DENSER (about 8% of cells): a few more squares, slightly thicker line
    count = layers + floor(random(2, 5));
    weight = lineW * 1.4;
    extraLines = floor(random(1, 4)); // 1 to 3 extra lines
  } else if (pick < 0.16) {
    // A LITTLE LIGHTER (about 8% of cells): a few less squares, thinner and fainter line
    count = max(2, layers - floor(random(2, 4)));
    weight = lineW * 0.7;
    pen.setAlpha(140);
    extraLines = 0;
  }

  push();
  translate(c * cell + cell / 2, r * cell + cell / 2);
  noFill();
  stroke(pen);
  strokeWeight(weight);

  for (let i = 0; i < count; i++) {
    if (random() < 0.15) {
      continue; // leave this square out
    }
    let half = map(i, 0, count - 1, cell * 0.5, cell * 0.07);
    push();
    rotate(random(-0.4, 0.4) * chaos);
    quad(
      -half + random(-mess, mess), -half + random(-mess, mess),
       half + random(-mess, mess), -half + random(-mess, mess),
       half + random(-mess, mess),  half + random(-mess, mess),
      -half + random(-mess, mess),  half + random(-mess, mess)
    );
    pop();
  }

  // EXTRA LINES: a few straight lines that cut across the squares
  let reach = cell * 0.45;
  for (let i = 0; i < extraLines; i++) {
    line(random(-reach, reach), random(-reach, reach), random(-reach, reach), random(-reach, reach));
  }
  pop();
}

// A cell in order: clean space, perfect nested squares, accent color.
function drawOrderedCell(c, r) {
  push();
  translate(c * cell + cell / 2, r * cell + cell / 2);
  rectMode(CENTER);

  noStroke();
  fill(paper);
  square(0, 0, cell); // clear the mess that leaks in from the neighbors

  fill(base);
  square(0, 0, cell * 0.92); // one color square, exactly in place

  noFill();
  stroke(accent);
  strokeWeight(lineW * 1.6);
  for (let i = 0; i < layers; i++) {
    let side = map(i, 0, layers - 1, cell * 0.84, cell * 0.12);
    square(0, 0, side);
  }
  pop();
}

// ---------- THE "1% ORDER" BLOCK ----------

// Background after Molnár's overlapping bars: same width, different heights.
// Letters after La vie en M: fat letters that fill their space, some turned, in two tones.
function drawTextBlock() {
  let b = block;
  let barW = b.slot * random(0.45, 0.7);

  // BARS: from left to right, each one overlapping the one before
  let bars = [];
  let x = b.x - barW * 0.3;
  while (x < b.x + b.w - barW * 0.7) {
    bars.push({
      x: x,
      top: b.y - b.spill * random(0.15, 1),
      bottom: b.y + b.h + b.spill * random(0.15, 1)
    });
    x += barW * random(0.55, 0.85);
  }
  // one last bar so the right edge is always covered
  bars.push({
    x: b.x + b.w - barW * 0.7,
    top: b.y - b.spill * random(0.15, 1),
    bottom: b.y + b.h + b.spill * random(0.15, 1)
  });

  push();
  rectMode(CORNER);
  noStroke();

  // first in paper color, so the bars cut a clean shape out of the squares
  fill(paper);
  for (let i = 0; i < bars.length; i++) {
    rect(bars[i].x, bars[i].top, barW, bars[i].bottom - bars[i].top);
  }

  // then in color, see-through, so the overlaps get deeper
  let barFill = color(barColor);
  barFill.setAlpha(130);
  fill(barFill);
  for (let i = 0; i < bars.length; i++) {
    rect(bars[i].x, bars[i].top, barW, bars[i].bottom - bars[i].top);
  }

  // a second layer of shorter bars makes a deeper band through the middle
  for (let i = 0; i < bars.length; i++) {
    if (random() < 0.7) {
      let top = b.y + random(b.h * 0.45);
      let bottom = b.y + b.h - random(b.h * 0.45);
      rect(bars[i].x, top, barW, bottom - top);
    }
  }
  pop();

  // LETTERS: two tones, like the dark and light blue in La vie en M
  let tone1 = color(ink);
  let tone2 = lerpColor(color(ink), color(barColor), 0.45);
  let word = '1% ORDER';

  noStroke();
  textFont('Helvetica');
  textStyle(BOLD);

  for (let i = 0; i < b.rowCount; i++) {
    let letterX = b.x;
    let rowY = b.y + i * (b.rowH + b.gap);

    for (let j = 0; j < word.length; j++) {
      let ch = word.charAt(j);
      if (ch === ' ') {
        letterX += b.slot * 0.5;
        continue;
      }
      // most letters stand up; some turn 90, 180 or 270 degrees
      let turns = 0;
      if (random() < 0.35) {
        turns = floor(random(1, 4));
      }
      if (random() < 0.5) {
        fill(tone1);
      } else {
        fill(tone2);
      }
      push();
      translate(letterX + b.slot / 2, rowY + b.rowH / 2);
      drawFatLetter(ch, b.slot * 1.06, b.rowH, turns);
      pop();
      letterX += b.slot;
    }
  }
}

// Draw one letter stretched to fill a box that is w wide and h tall.
function drawFatLetter(ch, w, h, turns) {
  push();
  rotate(turns * HALF_PI);
  if (turns % 2 === 1) {
    // on its side: the box is now tall where it was wide
    let swap = w;
    w = h;
    h = swap;
  }
  textSize(100);
  let letterW = textWidth(ch);
  let letterH = 72; // height of a capital letter at size 100 (about)
  scale(w / letterW, h / letterH);
  textAlign(CENTER, BASELINE);
  text(ch, 0, letterH / 2);
  pop();
}

// ---------- THE FOOTER ----------

// The footer is one long barcode: "1% ORDER" written in binary (二进制).
// Each character becomes 8 digits, so the barcode has 8 groups of 8 digits.
// 1 = thick bar, 0 = thin bar, and the digits are printed under the bars.
function drawFooter() {
  let h = height - footerTop;
  let margin = width * 0.06;

  push();
  rectMode(CORNER);
  noStroke();
  fill(paper);
  rect(0, footerTop, width, h);
  pop();

  // the barcode in the top part of the footer
  drawBarcode('1% ORDER', margin, footerTop + h * 0.08, width - margin * 2, h * 0.64);

  // the credit: small, in the bottom right corner, the same on every poster
  noStroke();
  fill(ink);
  textFont('Courier New');
  textStyle(BOLD);
  textSize(h * 0.12);
  textAlign(RIGHT, BOTTOM);
  text('AFTER VERA MOLNÁR', width - margin, height - h * 0.1);
}

function drawBarcode(word, left, top, w, h) {
  // turn every character into 8 binary digits, for example "1" = 00110001
  let bits = '';
  for (let i = 0; i < word.length; i++) {
    let code = word.charCodeAt(i);              // the character's number
    bits += code.toString(2).padStart(8, '0');  // that number in binary, 8 digits long
  }

  let groups = word.length;                     // one group of 8 digits per character
  let slot = w / (bits.length + (groups - 1) * 0.8); // width for one digit (0.8 = gap between groups)
  let groupGap = slot * 0.8;
  let barH = h * 0.45;                          // height of the bars
  let size = min(slot / 0.65, h * 0.2);         // size of the digits
  let x = left;
  let y = top + (h - barH - size * 1.3) / 2;

  push();
  rectMode(CORNER);
  noStroke();
  fill(ink);
  textFont('Courier New');
  textStyle(NORMAL);
  textSize(size);
  textAlign(CENTER, TOP);

  for (let i = 0; i < bits.length; i++) {
    if (i > 0 && i % 8 === 0) {
      x += groupGap;
    }
    let bit = bits.charAt(i);
    if (bit === '1') {
      rect(x + slot * 0.15, y, slot * 0.7, barH); // thick bar
    } else {
      rect(x + slot * 0.4, y, slot * 0.2, barH);  // thin bar
    }
    text(bit, x + slot / 2, y + barH + size * 0.3);
    x += slot;
  }
  pop();
}
  