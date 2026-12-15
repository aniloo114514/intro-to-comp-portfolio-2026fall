// original reference: Rhythm of Food, the "year clock" by Moritz Stefaner + Google News Lab

let table;
let days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
let cols = ["sodium (mg)", "protein (g)", "fiber (g)", "calcium (mg)", "vit C (mg)"];
let names = ["sodium", "protein", "fiber", "calcium", "vit C"];
// 100% = daily value on the nutrition label
// ref: https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels
let dv = [2300, 50, 28, 1300, 90];
let colors = ["#7a2e3b", "#b8452f", "#e07b39", "#e8a93b", "#f0cd6e"];

// ref: https://p5js.org/tutorials/v2_transition/
// ref: https://thecodingtrain.com/tracks/p5js-2.0/p5js-2.0/async-await/
async function setup() {
  createCanvas(1000, 640);
  angleMode(DEGREES);
  // ref: why "," is needed in 2.0 https://discourse.processing.org/t/table-is-not-defined-p5-table/46735
  table = await loadTable("food_log.csv", ",", "header");
}

function draw() {
  background(255);

  //100%
  noFill();
  stroke(150);
  circle(300, 320, 320);

  // names
  noStroke();
  fill(120);
  textSize(14);
  for (let n = 0; n < 5; n++) {
    text(names[n], 890, 130 + n * 100);
  }

  let totals = [0, 0, 0, 0, 0]; // adding up through the day
  let j = 0;                    // food of the week
  let k = 0;                    // food of the day
  let lastDay = "";
  let most = [];                // the biggest one of each day
  let done = [];                // when each day is finished

  //https://p5js.org/reference/p5.Table/getNum/
  for (let i = 0; i < table.getRowCount(); i++) {
    let dayName = table.getString(i, "day");

   //indexOf https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/indexOf
    let d = days.indexOf(dayName);

    // new day
    if (dayName != lastDay) {
      totals = [0, 0, 0, 0, 0];
      k = 0;
      lastDay = dayName;
    }

    if (table.getString(i, "what I ate") != "nothing") {
      // angle inside this day's slice (top = monday)
      let a = d * 360 / 7 - 85 + k * 5;

      // 0 -> 1 when it is this food's turn to move
      // https://p5js.org/reference/p5/frameCount/
      // https://p5js.org/examples/Calculating-Values-Constrain/
      let move = constrain((frameCount - 60 - j * 12) / 60, 0, 1);
      let best = 0;

      for (let n = 0; n < 5; n++) {
        totals[n] = totals[n] + table.getNum(i, cols[n]);
        let percent = totals[n] / dv[n] * 100;

        // animation (dots leave the line charts and fly into the clock)
        let x1 = 590 + j * 7;
        let y1 = 130 + n * 100 - percent * 0.25;

        // polar coordinates, x = cos(angle) * r, y = sin(angle) * r
        // https://www.youtube.com/watch?v=N633bLi_YCw (Coding Train 9.20)
        // radial graph https://thecodingtrain.com/tracks/sound/sound/10-sound-visualization-radial-graph
        let r = min(60 + percent, 235);
        let x2 = 300 + r * cos(a);
        let y2 = 320 + r * sin(a);

        // https://p5js.org/reference/p5/lerp/
        // https://p5js.org/examples/Calculating-Values-Interpolate/
        // https://codepen.io/ma77os/pen/wQvYqb
        fill(colors[n]);
        rect(lerp(x1, x2, move), lerp(y1, y2, move), 7, 7);

        // remember the biggest % of the day (for the pizza)
        if (percent > best) {
          best = percent;
          most[d] = n;
        }
      }
      j = j + 1;
      k = k + 1;
      done[d] = 60 + j * 12 + 60;
    }
  }

  //"piE"
  // color = most nutrition consumed that day
  // ref: arc with PIE https://p5js.org/reference/p5/arc/
  // ref: slice of pie https://montana-media-arts.github.io/creative-coding-1/modules/week-4/arc-unit-circle
  stroke(255);
  for (let d = 0; d < 7; d++) {
    if (frameCount > done[d]) {
      fill(colors[most[d]]);
    } else {
      fill(235);
    }
    arc(300, 320, 100, 100, -90 + d * 360 / 7, -90 + (d + 1) * 360 / 7, PIE);
  }
}
