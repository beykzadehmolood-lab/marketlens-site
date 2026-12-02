// MarketLens - the dashboard page (dashboard.html)
// It reads ONE file, data/facts.json, made by tools/export_facts.py.
// No server is needed: the numbers only have to be there.

var COLORS = { AAPL: "#e8c77a", MSFT: "#5fd3a5", GOOGL: "#7aa2ff", AMZN: "#ff9f5a", META: "#b48cff", NVDA: "#9be15d", TSLA: "#ff7a8a" };
var NAMES = { AAPL: "Apple", MSFT: "Microsoft", GOOGL: "Alphabet", AMZN: "Amazon", META: "Meta", NVDA: "Nvidia", TSLA: "Tesla" };
var YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];

var data = null;         // everything from facts.json
var tickers = [];        // the companies, in file order
var measures = [];       // every "tag|unit" pair, once
var chosenMeasure = "";
var chosenTickers = {};  // ticker -> true / false

var emptyBox = document.getElementById("empty");
var boardBox = document.getElementById("board");
var searchBox = document.getElementById("search");
var measureSelect = document.getElementById("measure");
var chipsBox = document.getElementById("company-chips");
var chartBox = document.getElementById("chart");
var tableBody = document.getElementById("table-body");

// ---------- 1) Load the file ----------
fetch("data/facts.json")
  .then(function (response) {
    if (!response.ok) { throw new Error("HTTP " + response.status + ": data/facts.json was not found"); }
    return response.json();
  })
  .then(function (json) {
    data = json;
    start();
  })
  .catch(function (error) {
    boardBox.hidden = true;
    emptyBox.hidden = false;
    document.getElementById("empty-reason").textContent = error.message;
  });

// ---------- 2) Build the controls once the numbers are here ----------
function start() {
  emptyBox.hidden = true;
  boardBox.hidden = false;

  tickers = data.companies.map(function (c) { return c.ticker; });

  // every measure once, A to Z
  var seen = {};
  data.facts.forEach(function (f) { seen[f.tag + "|" + f.unit] = true; });
  measures = Object.keys(seen).sort();
  chosenMeasure = pickStartMeasure();   // was: measures[0], the first one A to Z

  // one chip per company, all switched on
  tickers.forEach(function (t) {
    chosenTickers[t] = true;
    var chip = document.createElement("button");
    chip.className = "chip on";
    chip.innerHTML = '<span class="dot" style="background:' + colorOf(t) + '"></span>' + nameOf(t);
    chip.addEventListener("click", function () {
      chosenTickers[t] = !chosenTickers[t];
      chip.classList.toggle("on", chosenTickers[t]);
      draw();
    });
    chipsBox.appendChild(chip);
  });

  document.getElementById("data-info").textContent =
    data.facts.length.toLocaleString("en-US") + " figures · " + tickers.length + " companies · " +
    measures.length + " measures · exported " + (data.generated_at || "").slice(0, 10);

  fillMeasureList("");
  draw();
}

// The measure the page opens on.
// A to Z put "AccountsAndNotesReceivableNet" first, and only Tesla reports it.
// Better: open on net income (all 7 companies report it), or else on the
// measure that the most companies report.
var START_MEASURE = "NetIncomeLoss|USD";
function pickStartMeasure() {
  if (measures.indexOf(START_MEASURE) !== -1) { return START_MEASURE; }
  var companiesPerMeasure = {};
  data.facts.forEach(function (f) {
    var m = f.tag + "|" + f.unit;
    if (!companiesPerMeasure[m]) { companiesPerMeasure[m] = {}; }
    companiesPerMeasure[m][f.ticker] = true;
  });
  var best = measures[0], bestCount = 0;
  measures.forEach(function (m) {
    var count = Object.keys(companiesPerMeasure[m]).length;
    if (count > bestCount) { best = m; bestCount = count; }
  });
  return best;
}

// ---------- 3) The measure list (with search) ----------
function fillMeasureList(filter) {
  var words = filter.toLowerCase().replace(/\s+/g, "");
  var shown = measures.filter(function (m) { return m.toLowerCase().indexOf(words) !== -1; });
  measureSelect.innerHTML = "";
  shown.forEach(function (m) {
    var option = document.createElement("option");
    var parts = m.split("|");
    option.value = m;
    option.textContent = niceName(parts[0]) + "  (" + parts[1] + ")";
    measureSelect.appendChild(option);
  });
  if (shown.length === 0) {
    measureSelect.innerHTML = "<option>No measure matches</option>";
    return;
  }
  if (shown.indexOf(chosenMeasure) === -1) {
    chosenMeasure = shown[0];
    draw();
  }
  measureSelect.value = chosenMeasure;
}
searchBox.addEventListener("input", function () { fillMeasureList(searchBox.value); });
measureSelect.addEventListener("change", function () {
  chosenMeasure = measureSelect.value;
  draw();
});

// ---------- 4) Draw the chart and the table ----------
function draw() {
  if (!data || !chosenMeasure) { return; }
  var parts = chosenMeasure.split("|");
  var tag = parts[0];
  var unit = parts[1];
  document.getElementById("measure-title").textContent = niceName(tag);
  document.getElementById("measure-tag").textContent = tag + " · " + unit;

  // series = { "AAPL": { 2018: value, 2019: value, ... }, ... }
  var series = {};
  data.facts.forEach(function (f) {
    if (f.tag === tag && f.unit === unit && chosenTickers[f.ticker]) {
      if (!series[f.ticker]) { series[f.ticker] = {}; }
      series[f.ticker][f.year] = f.value;
    }
  });
  drawChart(series, unit);
  drawTable(series, unit);
}

function drawChart(series, unit) {
  var names = tickers.filter(function (t) { return series[t]; });
  if (names.length === 0) {
    chartBox.innerHTML = '<p class="no-data">None of the chosen companies reports this measure. Try another one.</p>';
    return;
  }

  // the size follows the screen, so the text never gets tiny
  var W = Math.max(chartBox.clientWidth, 320);
  var small = W < 600;
  var H = small ? 320 : 380;
  var L = 64, R = 16, T = 16, B = 36;
  if (small) { T = 16 + Math.ceil(names.length / 3) * 18 + 6; }  // room for the legend on top

  var values = [];
  names.forEach(function (t) {
    YEARS.forEach(function (yr) { if (series[t][yr] !== undefined) { values.push(series[t][yr]); } });
  });
  var ticks = niceTicks(Math.min(0, Math.min.apply(null, values)), Math.max(0, Math.max.apply(null, values)));
  var min = ticks[0];
  var max = ticks[ticks.length - 1];
  function x(year) { return L + (year - YEARS[0]) * (W - L - R) / (YEARS.length - 1); }
  function y(v) { return T + (max - v) * (H - T - B) / (max - min); }

  var svg = '<svg class="chart-svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">';

  // grid lines and numbers on the left
  ticks.forEach(function (t) {
    svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>';
    svg += '<text class="axis" text-anchor="end" x="' + (L - 10) + '" y="' + (y(t) + 4) + '">' + shortNumber(t, unit, 1) + "</text>";
  });
  // years at the bottom
  YEARS.forEach(function (yr) {
    var label = W < 600 ? "'" + String(yr).slice(2) : String(yr);
    svg += '<text class="axis" text-anchor="middle" x="' + x(yr) + '" y="' + (H - 10) + '">' + label + "</text>";
  });

  // one line + dots per company
  names.forEach(function (t) {
    var points = [];
    YEARS.forEach(function (yr) {
      if (series[t][yr] !== undefined) { points.push([x(yr), y(series[t][yr]), yr, series[t][yr]]); }
    });
    if (points.length > 1) {
      var d = points.map(function (p, i) { return (i === 0 ? "M" : "L") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
      svg += '<path class="line" d="' + d + '" stroke="' + colorOf(t) + '"/>';
    }
    points.forEach(function (p) {
      svg += '<circle class="dot" r="4.5" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" fill="' + colorOf(t) + '">' +
             "<title>" + nameOf(t) + " FY" + p[2] + ": " + shortNumber(p[3], unit, 2) + "</title></circle>";
    });
  });

  // legend: which color is which company
  if (small) {
    // phones: a small grid above the chart, 3 names per row
    var colWidth = (W - 20) / 3;
    names.forEach(function (t, i) {
      var lx = 10 + (i % 3) * colWidth, yy = 12 + Math.floor(i / 3) * 18;
      svg += '<line x1="' + lx + '" x2="' + (lx + 14) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + colorOf(t) + '" stroke-width="3" stroke-linecap="round"/>';
      svg += '<text class="legend-text" x="' + (lx + 19) + '" y="' + (yy + 4) + '">' + nameOf(t) + "</text>";
    });
  } else {
    // bigger screens: a box in the top-left corner
    var lx = L + 16, ly = T + 8;
    svg += '<rect class="legend-bg" rx="8" x="' + (lx - 10) + '" y="' + (ly - 4) + '" width="118" height="' + (names.length * 20 + 10) + '"/>';
    names.forEach(function (t, i) {
      var yy = ly + 10 + i * 20;
      svg += '<line x1="' + lx + '" x2="' + (lx + 18) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + colorOf(t) + '" stroke-width="3" stroke-linecap="round"/>';
      svg += '<text class="legend-text" x="' + (lx + 26) + '" y="' + (yy + 4) + '">' + nameOf(t) + "</text>";
    });
  }

  svg += "</svg>";
  chartBox.innerHTML = svg;
}

function drawTable(series, unit) {
  var rows = [];
  Object.keys(series).forEach(function (t) {
    var years = Object.keys(series[t]).map(Number).sort();
    var last = years[years.length - 1];
    var prev = years.length > 1 ? years[years.length - 2] : null;
    var change = null;
    if (prev !== null && series[t][prev] !== 0) {
      change = (series[t][last] - series[t][prev]) / Math.abs(series[t][prev]) * 100;
    }
    rows.push({ t: t, year: last, value: series[t][last], change: change, count: years.length });
  });
  rows.sort(function (a, b) { return b.value - a.value; });

  tableBody.innerHTML = rows.map(function (r) {
    var changeText = "–", changeClass = "num";
    if (r.change !== null) {
      changeText = (r.change >= 0 ? "+" : "") + r.change.toFixed(1) + "%";
      changeClass = "num " + (r.change >= 0 ? "up" : "down");
    }
    return "<tr>" +
      '<td><span class="swatch" style="background:' + colorOf(r.t) + '"></span>' + nameOf(r.t) + "<small>" + r.t + "</small></td>" +
      "<td>FY" + r.year + "</td>" +
      '<td class="num">' + shortNumber(r.value, unit, 2) + "</td>" +
      '<td class="' + changeClass + '">' + changeText + "</td>" +
      '<td class="num">' + r.count + " of 8</td>" +
      "</tr>";
  }).join("");
}

// ---------- 5) Small helpers ----------
function colorOf(t) { return COLORS[t] || "#e8c77a"; }
function nameOf(t) { return NAMES[t] || t; }

// "NetIncomeLoss" -> "Net Income Loss"
function niceName(tag) { return tag.replace(/([a-z])([A-Z])/g, "$1 $2"); }

// 130500000000 -> "$130.50B"
function shortNumber(v, unit, digits) {
  var a = Math.abs(v), text;
  if (a >= 1e12) { text = (v / 1e12).toFixed(digits) + "T"; }
  else if (a >= 1e9) { text = (v / 1e9).toFixed(digits) + "B"; }
  else if (a >= 1e6) { text = (v / 1e6).toFixed(digits) + "M"; }
  else if (a >= 1e3) { text = (v / 1e3).toFixed(digits) + "K"; }
  else { text = (Math.round(v * 100) / 100).toString(); }
  text = text.replace(/\.0+(?=[TBMK]?$)/, "");   // "800.0B" -> "800B"
  if (unit && unit.indexOf("USD") === 0) {
    text = (v < 0 ? "-$" : "$") + text.replace("-", "");
  }
  return text;
}

// round numbers for the left axis, for example 0, 50B, 100B, 150B
function niceTicks(min, max) {
  if (max === min) { max = min + 1; }
  var rough = (max - min) / 5;
  var step = Math.pow(10, Math.floor(Math.log10(rough)));
  var ratio = rough / step;
  if (ratio >= 7.5) { step *= 10; } else if (ratio >= 3.5) { step *= 5; } else if (ratio >= 1.5) { step *= 2; }
  var out = [];
  for (var v = Math.floor(min / step) * step; v <= Math.ceil(max / step) * step + step / 2; v += step) {
    out.push(Math.round(v / step) * step);
  }
  return out;
}

// redraw when the window gets wider or narrower (not on every small change)
var lastWidth = window.innerWidth;
window.addEventListener("resize", function () {
  if (Math.abs(window.innerWidth - lastWidth) > 30) {
    lastWidth = window.innerWidth;
    draw();
  }
});