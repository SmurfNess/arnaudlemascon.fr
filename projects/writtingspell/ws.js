/* ---------------------- BINAIRE ---------------------- */
const binaryCodes = [
  "0000000000000", "0000000000001", "0000000000011", "0000000000101",  "0000000000111", "0000000001001", "0000000001011", "0000000001101",
  "0000000001111", "0000000010001", "0000000010011", "0000000010101",  "0000000010111", "0000000011001", "0000000011011", "0000000011101",
  "0000000011111", "0000000100001", "0000000100011", "0000000100101",  "0000000100111", "0000000101001", "0000000101011", "0000000101101",
  "0000000101111", "0000000110001", "0000000110011", "0000000110101",  "0000000110111", "0000000111001", "0000000111011", "0000000111101",
  "0000000111111", "0000001000001", "0000001000011", "0000001000101",  "0000001000111", "0000001001001", "0000001001011", "0000001001101",
  "0000001001111", "0000001010001", "0000001010011", "0000001010101",  "0000001010111", "0000001011001", "0000001011011", "0000001011101",
  "0000001011111", "0000001100001", "0000001100011", "0000001100101",  "0000001100111", "0000001101001", "0000001101011", "0000001101101",
  "0000001101111", "0000001110001", "0000001110011", "0000001110101",  "0000001110111", "0000001111001", "0000001111011", "0000001111101",
  "0000001111111", "0000010000001", "0000010000011", "0000010000101",  "0000010000111", "0000010001001", "0000010001011", "0000010001101",
  "0000010001111", "0000010010001", "0000010010011", "0000010010101",  "0000010010111", "0000010011001", "0000010011011", "0000010011101",
  "0000010011111", "0000010100001", "0000010100011", "0000010100101",  "0000010100111", "0000010101001", "0000010101011", "0000010101101",
  "0000010101111", "0000010110001", "0000010110011", "0000010110101",  "0000010110111", "0000010111001", "0000010111011", "0000010111101",
  "0000010111111", "0000011000001", "0000011000011", "0000011000101"

];

/* ---------------------- CONSTANTES INIT ---------------------- */
const levelValues = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const formsValues = [
  "None", "Misc", "pyramide", "cone", "cube", "cylinder", "line", "radius", "sphere",
  "illusion", "self", "target", "group", "contact", "Invocation", "emanation", "attack",
  "weapon", "projectile", "god", "wall", "disk", "square", "vision", "world", "portal", "assailant"
];
const damageTypeValues = [
  "None", "Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic",
  "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder",
  "FireBludgeoning", "Variable", "ColdNecrotique", "BludgeoningRadiant"
];
const reachValues = [
  "Blank", "1 mile", "10 feet", "100 feet", "120 feet", "150 feet", "30 feet", "300 feet",
  "5 feet", "500 feet", "500 miles", "60 feet", "90 feet", "Self", "Sight", "Special",
  "Touch", "Unlimited", "15 feet"
];
const durationValues = [
  "Instantaneous", "1 hour", "1 minute", "1 round", "10 days", "10 minutes", "24 hours",
  "30 days", "7 days", "8 hours", "Special", "Until dispelled", "Up to 1 hour",
  "Up to 1 minute", "Up to 1 round", "Up to 10 minutes", "Up to 2 hours",
  "Up to 24 hours", "Up to 8 hours", "Up to 6 round"
];
const ritualValues = ["non-ritual", "ritual"];
const slider7Values = ["Abjuration","Invocation","Divination","Enchantement","Évocation","Illusion","Nécromancie","Transmutation"];
const slider8Values = ["Non-Concentré","Concentré"];
const slider9Values = [3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40];
const slider10Values = [];

const constantsMap = {
  level: levelValues,
  forms: formsValues,
  damageType: damageTypeValues,
  reach: reachValues,
  duration: durationValues,
  ritual: ritualValues,
  slider7: slider7Values,
  slider8: slider8Values,
  slider9: slider9Values,
  slider10: slider10Values
};

const defaultConstants = JSON.parse(JSON.stringify(constantsMap));

/* noms visibles (modifiable, non persistant) */
const sliderNames = {
  level: "Level",
  forms: "Forms",
  damageType: "Damage Type",
  reach: "Reach",
  duration: "Duration",
  ritual: "Ritual",
  slider7: "School",
  slider8: "Concentration",
  slider9: "Longueur du nom",
  slider10: "Slider 10"
};

/* palette */
const sliderColors = {
  level: "#9B30FF",
  forms: "#6A5CFF",
  damageType: "#3A7BFF",
  reach: "#0094FF",
  duration: "#00B7C6",
  ritual: "#00D68F",
  slider7: "#00E65C",
  slider8: "#4CE600",
  slider9: "#8BE600",
  slider10: "#C4E600"
};

let forceBlack = false;

/* ---------------------- SVG / POINTS ---------------------- */
const svg = document.getElementById("kGraph");
const cx = 250, cy = 250, baseR = 180;
let points = [];
let draggingIndex = null;

/* offsets */
const sliderOffsets = {
  level: 1,
  forms: 2,
  damageType: 3,
  reach: 4,
  duration: 5,
  ritual: 6,
  slider7: 7,
  slider8: 8,
  slider9: 9,
  slider10: 10
};

function clearSVG() {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
}

function regenerateCircle(count) {
  points = [];
  clearSVG();

  const bg = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  bg.setAttribute("cx", cx);
  bg.setAttribute("cy", cy);
  bg.setAttribute("r", baseR);
  bg.setAttribute("fill", "none");
  bg.setAttribute("stroke", "#bbb");
  bg.setAttribute("stroke-dasharray", "4 4");
  svg.appendChild(bg);

  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i / count) - Math.PI / 2;
    const x = cx + baseR * Math.cos(angle);
    const y = cy + baseR * Math.sin(angle);
    const id = (i + 1).toString();

    points.push({ id, x, y });

    const pt = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    pt.setAttribute("cx", x);
    pt.setAttribute("cy", y);

    pt.setAttribute("r", 8);
    pt.setAttribute("stroke", "#000000");
    pt.setAttribute("stroke-width", "1.5");
    pt.setAttribute("fill", "rgba(0,255,255,0.01)");
    pt.setAttribute("id", id);
    pt.style.cursor = "pointer";
    svg.appendChild(pt);


    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x);
    label.setAttribute("y", y - 12);
    label.setAttribute("font-size", "12");
    label.setAttribute("text-anchor", "middle");
    label.textContent = id;
    label.setAttribute("id", "label-" + id);
    svg.appendChild(label);

    // drag start
    pt.addEventListener("mousedown", (e) => {
      draggingIndex = i;
      e.preventDefault();
    });
  }

  redrawAllSliderConnections();
  updatePointsTable();
}

svg.addEventListener("mousemove", (e) => {
  if (draggingIndex === null) return;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());

  const p = points[draggingIndex];
  p.x = svgP.x; p.y = svgP.y;

  const circle = document.getElementById(p.id);
  if (circle) { circle.setAttribute("cx", p.x); circle.setAttribute("cy", p.y); }
  const label = document.getElementById("label-" + p.id);
  if (label) { label.setAttribute("x", p.x); label.setAttribute("y", p.y - 12); }

  updateAllConnections();
});

document.addEventListener("mouseup", () => { draggingIndex = null; });

function updateAllConnections() {
  for (const id in sliderOffsets) {
    connectSliderPoints(id, sliderOffsets[id]);
  }
  updatePointsTable();
}



/* ---------------------- CONNEXIONS ---------------------- */
function connectSliderPoints(sliderId, offset) {
  const binarySpan = document.getElementById(sliderId + "Binary");
  if (!binarySpan) return;

  const invertBox = document.querySelector(`.invert-flag[data-slider="${sliderId}"]`);
  const shouldInvert = invertBox && invertBox.checked;

  const binary = binarySpan.textContent.trim();
  let bits = binary;

  if (shouldInvert) {
    bits = bits.split("").reverse().join("");
  }

  const old = svg.querySelectorAll(".line-" + sliderId);
  old.forEach(n => n.remove());

  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === "1") {

      const source = i + 1;
      const target = ((source - 1 + offset) % points.length) + 1;

      const a = points[source - 1];
      const b = points[target - 1];
      if (!a || !b) continue;

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;

      const cx = mx + (Math.random() * 40 - 20);
      const cy = my + (Math.random() * 20 - 10);

      const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;

      // tracé principal
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", forceBlack ? "black" : sliderColors[sliderId]);
      path.setAttribute("stroke-width", "3");
      path.setAttribute("class", "line-" + sliderId);
      svg.appendChild(path);

      // ---------------------------
      // ARTEFACT ICI (selon version)
      // ---------------------------
      // DOUBLE CERCLE (HALO)
      if (shouldInvert) {
        const r1 = 3;
        const r2 = 0;

        const c1 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c1.setAttribute("cx", mx);
        c1.setAttribute("cy", my);
        c1.setAttribute("r", r1);
        c1.setAttribute("fill", "none");
        c1.setAttribute("stroke", forceBlack ? "black" : sliderColors[sliderId]);
        c1.setAttribute("stroke-width", "2");
        c1.setAttribute("class", "line-" + sliderId);
        svg.appendChild(c1);

        const c2 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c2.setAttribute("cx", mx);
        c2.setAttribute("cy", my);
        c2.setAttribute("r", r2);
        c2.setAttribute("fill", "none");
        c2.setAttribute("stroke", forceBlack ? "black" : sliderColors[sliderId]);
        c2.setAttribute("stroke-width", "1.5");
        c2.setAttribute("class", "line-" + sliderId);
        svg.appendChild(c2);
      }
      // HACHURE PERPENDICULAIRE
      if (shouldInvert) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        const ux = -dy / len;
        const uy = dx / len;

        const size = 8;

        const x1 = mx + ux * size;
        const y1 = my + uy * size;
        const x2 = mx - ux * size;
        const y2 = my - uy * size;

        const hatch = document.createElementNS("http://www.w3.org/2000/svg", "line");
        hatch.setAttribute("x1", x1);
        hatch.setAttribute("y1", y1);
        hatch.setAttribute("x2", x2);
        hatch.setAttribute("y2", y2);
        hatch.setAttribute("stroke", forceBlack ? "black" : sliderColors[sliderId]);
        hatch.setAttribute("stroke-width", "2");
        hatch.setAttribute("class", "line-" + sliderId);
        svg.appendChild(hatch);
      }

    }
  }
}



function redrawAllSliderConnections() {
  for (const id in sliderOffsets) {
    connectSliderPoints(id, sliderOffsets[id]);
  }
}

/* ---------------------- SLIDERS BIND ---------------------- */
function bindSlider(idSlider, idSpan, valuesArray) {
  const slider = document.getElementById(idSlider);
  const span = document.getElementById(idSpan);
  const indexSpan = document.getElementById(idSlider + "Index");
  const binarySpan = document.getElementById(idSlider + "Binary");

  function update() {
    const index = Number(slider.value);
    span.textContent = valuesArray[index] ?? "";
    if (indexSpan) indexSpan.textContent = index;
    if (binarySpan) binarySpan.textContent = binaryCodes[index] ?? "";

    if (sliderOffsets[idSlider]) connectSliderPoints(idSlider, sliderOffsets[idSlider]);
  }

  slider.addEventListener("input", update);
  update();
}

bindSlider("level", "levelValue", levelValues);
bindSlider("forms", "formsValue", formsValues);
bindSlider("damageType", "damageTypeValue", damageTypeValues);
bindSlider("reach", "reachValue", reachValues);
bindSlider("duration", "durationValue", durationValues);
bindSlider("ritual", "ritualValue", ritualValues);
bindSlider("slider7", "slider7Value", slider7Values);
bindSlider("slider8", "slider8Value", slider8Values);
bindSlider("slider9", "slider9Value", slider9Values);
bindSlider("slider10", "slider10Value", slider10Values);

/* ---------------------- MODE NB / COULEURS ---------------------- */
document.getElementById("bwMode").onclick = () => {
  forceBlack = true;
  document.querySelectorAll("line[data-source]").forEach(l => l.setAttribute("stroke", "black"));
};
document.getElementById("colorMode").onclick = () => {
  forceBlack = false;
  for (const id in sliderColors) {
    const lines = svg.querySelectorAll(".line-" + id);
    lines.forEach(l => l.setAttribute("stroke", sliderColors[id]));
  }
};

/* ---------------------- ÉDITEUR DES CONSTANTES (textarea auto-resize) ---------------------- */
function autoResizeTextarea(el) {
  el.style.height = "auto";
  el.style.height = (el.scrollHeight) + "px";
}

function buildConstantsTable() {
  const tbody = document.getElementById("constantsTableBody");
  tbody.innerHTML = "";

  for (const key in constantsMap) {
    const tr = document.createElement("tr");

    // Nom (editable)
    const tdName = document.createElement("td");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = sliderNames[key] || key;
    nameInput.id = "constName-" + key;
    tdName.appendChild(nameInput);
    tr.appendChild(tdName);

    // Valeurs (textarea)
    const tdInput = document.createElement("td");
    const textarea = document.createElement("textarea");
    textarea.value = constantsMap[key].join(", ");
    textarea.id = "constInput-" + key;
    textarea.rows = 2;
    textarea.addEventListener("input", () => autoResizeTextarea(textarea));
    // initial resize
    setTimeout(() => autoResizeTextarea(textarea), 0);
    tdInput.appendChild(textarea);
    tr.appendChild(tdInput);

    // Count
    const tdCount = document.createElement("td");
    tdCount.id = "constCount-" + key;
    tdCount.textContent = constantsMap[key].length;
    tr.appendChild(tdCount);

    // Actions
    const tdActions = document.createElement("td");
    tdActions.className = "actions";

    const applyBtn = document.createElement("button");
    applyBtn.textContent = "Appliquer";
    applyBtn.onclick = () => applyConstantChange(key);
    tdActions.appendChild(applyBtn);

    const resetBtn = document.createElement("button");
    resetBtn.textContent = "Reset";
    resetBtn.onclick = () => resetConstant(key);
    tdActions.appendChild(resetBtn);

    tr.appendChild(tdActions);
    tbody.appendChild(tr);
  }
}

/* Appliquer : renommer + mettre à jour valeurs + compteur + slider + rebuild */
function applyConstantChange(key) {
  // 1) rename (visible only)
  const nameEl = document.getElementById("constName-" + key);
  if (nameEl) {
    const newName = nameEl.value.trim();
    if (newName.length > 0) {
      sliderNames[key] = newName;
      const label = document.getElementById("label-" + key);
      if (label) {
        const numMatch = label.textContent.match(/^(\d+)\s*:/);
        const num = numMatch ? numMatch[1] : "";
        label.textContent = num ? (num + " : " + newName) : newName;
      }
    }
  }

  // 2) values
  const inputEl = document.getElementById("constInput-" + key);
  const raw = inputEl ? inputEl.value : "";
  const values = raw.split(",").map(v => v.trim()).filter(v => v.length > 0);

  constantsMap[key].length = 0;
  constantsMap[key].push(...values);

  // 3) counter
  const countEl = document.getElementById("constCount-" + key);
  if (countEl) countEl.textContent = values.length;

  // 4) update slider
  updateSliderFromConstants(key);

  // 5) rebuild points (recreate perfect circle)
  updatePointsTable();
  rebuildPoints();

}

function resetConstant(key) {
  constantsMap[key].length = 0;
  constantsMap[key].push(...defaultConstants[key]);

  const inputEl = document.getElementById("constInput-" + key);
  if (inputEl) inputEl.value = constantsMap[key].join(", ");

  const nameEl = document.getElementById("constName-" + key);
  autoAdjustPoints();

  if (nameEl) nameEl.value = sliderNames[key] || nameEl.value;

  const countEl = document.getElementById("constCount-" + key);
  if (countEl) countEl.textContent = constantsMap[key].length;

  updateSliderFromConstants(key);
  rebuildPoints();
  updatePointsTable();

}

function updateSliderFromConstants(key) {
  const slider = document.getElementById(key);
  const arr = constantsMap[key] || [];
  if (!slider) return;
  slider.max = Math.max(arr.length - 1, 0);
  if (Number(slider.value) > slider.max) slider.value = 0;

  const span = document.getElementById(key + "Value");
  if (span) span.textContent = arr[slider.value] ?? "";

  const indexSpan = document.getElementById(key + "Index");
  if (indexSpan) indexSpan.textContent = slider.value;

  const binarySpan = document.getElementById(key + "Binary");
  if (binarySpan) binarySpan.textContent = binaryCodes[slider.value] ?? "";

  slider.dispatchEvent(new Event("input"));
}

function rebuildPoints() {
  const nonEmpty = Object.values(constantsMap).filter(arr => arr.length > 0).length;
  const newCount = 2 * nonEmpty + 1;
  regenerateCircle(newCount);
}

function updatePointsTable() {
  const tbody = document.getElementById("pointsTableBody");
  tbody.innerHTML = "";

  points.forEach(p => {
    const tr = document.createElement("tr");

    const tdId = document.createElement("td");
    tdId.textContent = p.id;
    tr.appendChild(tdId);

    const tdX = document.createElement("td");
    tdX.textContent = p.x.toFixed(2);
    tr.appendChild(tdX);

    const tdY = document.createElement("td");
    tdY.textContent = p.y.toFixed(2);
    tr.appendChild(tdY);

    tbody.appendChild(tr);
  });
}

document.getElementById("exportConfig").onclick = () => {
  const data = {
    sliderNames: sliderNames,
    constants: constantsMap,
    points: points
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "configuration.json";
  a.click();

  URL.revokeObjectURL(url);
};

document.getElementById("importButton").onclick = () => {
  document.getElementById("importConfig").click();
};

document.getElementById("importConfig").onchange = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const data = JSON.parse(e.target.result);

    // 1) Restaurer les noms
    Object.assign(sliderNames, data.sliderNames);
    for (const key in sliderNames) {
      const label = document.getElementById("label-" + key);
      if (label) {
        const numMatch = label.textContent.match(/^(\d+)\s*:/);
        const num = numMatch ? numMatch[1] : "";
        label.textContent = num + " : " + sliderNames[key];
      }
    }

    // 2) Restaurer les constantes
    for (const key in data.constants) {
      constantsMap[key].length = 0;
      constantsMap[key].push(...data.constants[key]);
      updateSliderFromConstants(key);
    }

    // 3) Restaurer les points
    points.length = 0;
    points.push(...data.points);

    buildConstantsTable();

    // 4) Redessiner le graphe
    clearSVG();
    for (const p of points) {
      const pt = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      pt.setAttribute("cx", p.x);
      pt.setAttribute("cy", p.y);
      pt.setAttribute("r", 6);
      pt.setAttribute("fill", "#0074D900");
      pt.setAttribute("id", p.id);
      svg.appendChild(pt);

      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", p.x);
      label.setAttribute("y", p.y - 12);
      label.setAttribute("font-size", "12");
      label.setAttribute("text-anchor", "middle");
      label.textContent = p.id;
      label.setAttribute("id", "label-" + p.id);
      svg.appendChild(label);

      pt.addEventListener("mousedown", () => draggingIndex = Number(p.id) - 1);
    }

    redrawAllSliderConnections();
    updatePointsTable();
  };

  reader.readAsText(file);
};

function autoAdjustPoints() {
  let active = 0;

  for (const id in sliderOffsets) {
    const input = document.getElementById(id + "Values");
    if (!input) continue;

    const raw = input.value.trim();
    if (raw.length > 0) {
      active++;
    }
  }

  const newCount = 2 * active + 1;

  if (newCount !== points.length) {
    regenerateCircle(newCount);
  }
}


/* ---------------------- INIT ---------------------- */
buildConstantsTable();
rebuildPoints();

/* ensure labels reflect sliderNames (in case user changed sliderNames before build) */
for (const key in sliderNames) {
  const label = document.getElementById("label-" + key);
  if (label) {
    const numMatch = label.textContent.match(/^(\d+)\s*:/);
    const num = numMatch ? numMatch[1] : "";
    label.textContent = num ? (num + " : " + sliderNames[key]) : sliderNames[key];
  }
}

