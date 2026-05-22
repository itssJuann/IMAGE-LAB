const MAX_SIZE = 192;
const canvases = {
  original: document.querySelector("#originalCanvas"),
  corrupt: document.querySelector("#corruptCanvas"),
  corrected: document.querySelector("#correctedCanvas"),
};

const ctx = Object.fromEntries(
  Object.entries(canvases).map(([key, canvas]) => [key, canvas.getContext("2d", { willReadFrequently: true })])
);

const els = {
  imageInput: document.querySelector("#imageInput"),
  sampleBtn: document.querySelector("#sampleBtn"),
  runBtn: document.querySelector("#runBtn"),
  resetBtn: document.querySelector("#resetBtn"),
  noiseMode: document.querySelector("#noiseMode"),
  noiseRate: document.querySelector("#noiseRate"),
  burstSize: document.querySelector("#burstSize"),
  noiseOutput: document.querySelector("#noiseOutput"),
  burstOutput: document.querySelector("#burstOutput"),
  state: document.querySelector("#systemState"),
  detail: document.querySelector("#systemDetail"),
  originalSize: document.querySelector("#originalSize"),
  rawBadge: document.querySelector("#rawBadge"),
  correctedBadge: document.querySelector("#correctedBadge"),
  bitsMetric: document.querySelector("#bitsMetric"),
  flipsMetric: document.querySelector("#flipsMetric"),
  fixedMetric: document.querySelector("#fixedMetric"),
  residualMetric: document.querySelector("#residualMetric"),
  analysisText: document.querySelector("#analysisText"),
};

let sourceImageData = null;
let sourceMeta = { width: MAX_SIZE, height: MAX_SIZE };

function encodeNibble(nibble) {
  const d1 = (nibble >> 3) & 1;
  const d2 = (nibble >> 2) & 1;
  const d3 = (nibble >> 1) & 1;
  const d4 = nibble & 1;
  const p1 = d1 ^ d2 ^ d4;
  const p2 = d1 ^ d3 ^ d4;
  const p3 = d2 ^ d3 ^ d4;
  return [p1, p2, d1, p3, d2, d3, d4];
}

function decodeCodeword(bits, shouldCorrect) {
  const syndrome =
    (bits[0] ^ bits[2] ^ bits[4] ^ bits[6]) +
    ((bits[1] ^ bits[2] ^ bits[5] ^ bits[6]) << 1) +
    ((bits[3] ^ bits[4] ^ bits[5] ^ bits[6]) << 2);
  const corrected = bits.slice();
  let fixed = 0;

  if (shouldCorrect && syndrome >= 1 && syndrome <= 7) {
    corrected[syndrome - 1] ^= 1;
    fixed = 1;
  }

  const nibble = (corrected[2] << 3) | (corrected[4] << 2) | (corrected[5] << 1) | corrected[6];
  return { nibble, fixed, syndrome };
}

function byteToCodewords(byte) {
  return [encodeNibble(byte >> 4), encodeNibble(byte & 0x0f)];
}

function maybeFlip(bit, probability) {
  return Math.random() < probability ? bit ^ 1 : bit;
}

function applyNoise(codewords, rate, mode, burstSize) {
  const noisy = new Array(codewords.length);
  let flips = 0;
  let burstCountdown = 0;

  for (let i = 0; i < codewords.length; i += 1) {
    noisy[i] = codewords[i].slice();
    for (let b = 0; b < 7; b += 1) {
      let probability = rate;
      if (mode === "burst" || mode === "mixed") {
        if (burstCountdown <= 0 && Math.random() < rate / 4) {
          burstCountdown = Math.floor(2 + Math.random() * burstSize);
        }
        if (burstCountdown > 0) {
          probability = mode === "mixed" ? Math.min(0.5, rate * 3.5) : 0.38;
          burstCountdown -= 1;
        }
      }

      const next = maybeFlip(noisy[i][b], probability);
      if (next !== noisy[i][b]) flips += 1;
      noisy[i][b] = next;
    }
  }

  return { noisy, flips };
}

function reconstructBytes(noisyCodewords, shouldCorrect) {
  const bytes = new Uint8ClampedArray(noisyCodewords.length / 2);
  let corrected = 0;
  let detected = 0;

  for (let i = 0; i < noisyCodewords.length; i += 2) {
    const high = decodeCodeword(noisyCodewords[i], shouldCorrect);
    const low = decodeCodeword(noisyCodewords[i + 1], shouldCorrect);
    bytes[i / 2] = (high.nibble << 4) | low.nibble;
    corrected += high.fixed + low.fixed;
    detected += Number(high.syndrome !== 0) + Number(low.syndrome !== 0);
  }

  return { bytes, corrected, detected };
}

function buildCodewords(bytes) {
  const codewords = [];
  for (const byte of bytes) {
    codewords.push(...byteToCodewords(byte));
  }
  return codewords;
}

function countDifferentBytes(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) diff += 1;
  }
  return diff;
}

function drawImageData(canvasKey, imageData) {
  const canvas = canvases[canvasKey];
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  ctx[canvasKey].putImageData(imageData, 0, 0);
}

function makeImageData(bytes, width, height) {
  return new ImageData(bytes, width, height);
}

function setStatus(title, detail) {
  els.state.textContent = title;
  els.detail.textContent = detail;
}

function setEmptyMetrics() {
  els.bitsMetric.textContent = "-";
  els.flipsMetric.textContent = "-";
  els.fixedMetric.textContent = "-";
  els.residualMetric.textContent = "-";
}

function updateSliderLabels() {
  els.noiseOutput.value = `${Number(els.noiseRate.value).toFixed(1)}%`;
  els.burstOutput.value = els.burstSize.value;
}

function loadImageToCanvas(img) {
  const scale = Math.min(MAX_SIZE / img.width, MAX_SIZE / img.height, 1);
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  for (const canvas of Object.values(canvases)) {
    canvas.width = width;
    canvas.height = height;
  }

  ctx.original.clearRect(0, 0, width, height);
  ctx.original.drawImage(img, 0, 0, width, height);
  sourceImageData = ctx.original.getImageData(0, 0, width, height);
  sourceMeta = { width, height };
  drawImageData("corrupt", sourceImageData);
  drawImageData("corrected", sourceImageData);
  els.originalSize.textContent = `${width} x ${height}`;
  setEmptyMetrics();
  setStatus("Imagen cargada", "Ajusta el canal y ejecuta la transmisión.");
}

function createSampleImage() {
  const canvas = document.createElement("canvas");
  canvas.width = MAX_SIZE;
  canvas.height = MAX_SIZE;
  const c = canvas.getContext("2d");

  const gradient = c.createLinearGradient(0, 0, MAX_SIZE, MAX_SIZE);
  gradient.addColorStop(0, "#2bd4a8");
  gradient.addColorStop(0.48, "#78a8ff");
  gradient.addColorStop(1, "#ffcc66");
  c.fillStyle = gradient;
  c.fillRect(0, 0, MAX_SIZE, MAX_SIZE);

  c.fillStyle = "rgba(16,17,20,0.82)";
  c.fillRect(18, 24, 156, 144);
  c.strokeStyle = "rgba(255,255,255,0.22)";
  c.lineWidth = 2;
  c.strokeRect(18, 24, 156, 144);

  c.fillStyle = "#f4f5f7";
  c.font = "700 34px Segoe UI, sans-serif";
  c.fillText("IMG", 55, 76);
  c.font = "600 13px Segoe UI, sans-serif";
  c.fillText("Hamming(7,4)", 47, 103);

  for (let y = 126; y < 154; y += 10) {
    for (let x = 38; x < 154; x += 14) {
      c.fillStyle = Math.random() > 0.5 ? "#2bd4a8" : "#ffcc66";
      c.fillRect(x, y, 7, 7);
    }
  }

  const img = new Image();
  img.onload = () => loadImageToCanvas(img);
  img.src = canvas.toDataURL("image/png");
}

function transmit() {
  if (!sourceImageData) {
    createSampleImage();
    setTimeout(transmit, 60);
    return;
  }

  const rate = Number(els.noiseRate.value) / 100;
  const mode = els.noiseMode.value;
  const burstSize = Number(els.burstSize.value);
  const originalBytes = sourceImageData.data;
  const codewords = buildCodewords(originalBytes);
  const { noisy, flips } = applyNoise(codewords, rate, mode, burstSize);
  const raw = reconstructBytes(noisy, false);
  const repaired = reconstructBytes(noisy, true);
  const residualBytes = countDifferentBytes(originalBytes, repaired.bytes);
  const rawBytes = countDifferentBytes(originalBytes, raw.bytes);

  drawImageData("corrupt", makeImageData(raw.bytes, sourceMeta.width, sourceMeta.height));
  drawImageData("corrected", makeImageData(repaired.bytes, sourceMeta.width, sourceMeta.height));

  const transmittedBits = codewords.length * 7;
  const residualRate = residualBytes / originalBytes.length;
  const rawRate = rawBytes / originalBytes.length;
  const fixedPercent = flips === 0 ? 100 : Math.min(100, (repaired.corrected / flips) * 100);

  els.bitsMetric.textContent = transmittedBits.toLocaleString("es-CO");
  els.flipsMetric.textContent = flips.toLocaleString("es-CO");
  els.fixedMetric.textContent = `${repaired.corrected.toLocaleString("es-CO")} (${fixedPercent.toFixed(1)}%)`;
  els.residualMetric.textContent = `${(residualRate * 100).toFixed(2)}%`;
  els.rawBadge.textContent = `${(rawRate * 100).toFixed(2)}% daño`;
  els.correctedBadge.textContent = `${(residualRate * 100).toFixed(2)}% residual`;

  const modeLabel = {
    random: "ruido aleatorio",
    burst: "ráfagas de error",
    mixed: "ruido mixto",
  }[mode];

  els.analysisText.textContent =
    `Se transmitieron ${transmittedBits.toLocaleString("es-CO")} bits codificados con ${modeLabel}. ` +
    `El canal alteró ${flips.toLocaleString("es-CO")} bits. Sin corrección, la imagen queda con ` +
    `${(rawRate * 100).toFixed(2)}% de bytes cambiados; aplicando el síndrome de Hamming, el error residual baja a ` +
    `${(residualRate * 100).toFixed(2)}%.`;

  setStatus("Transmisión completada", "Compara la imagen recibida con la reconstruida.");
}

function resetExperiment() {
  if (!sourceImageData) {
    createSampleImage();
    return;
  }
  drawImageData("corrupt", sourceImageData);
  drawImageData("corrected", sourceImageData);
  els.rawBadge.textContent = "Canal";
  els.correctedBadge.textContent = "Hamming";
  setEmptyMetrics();
  setStatus("Experimento restablecido", "La imagen vuelve al estado original.");
}

els.imageInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (!file) return;

  const img = new Image();
  img.onload = () => loadImageToCanvas(img);
  img.onerror = () => setStatus("No se pudo cargar", "Intenta con otra imagen.");
  img.src = URL.createObjectURL(file);
});

els.sampleBtn.addEventListener("click", createSampleImage);
els.runBtn.addEventListener("click", transmit);
els.resetBtn.addEventListener("click", resetExperiment);
els.noiseRate.addEventListener("input", updateSliderLabels);
els.burstSize.addEventListener("input", updateSliderLabels);

updateSliderLabels();
createSampleImage();

const params = new URLSearchParams(window.location.search);
if (params.get("auto") === "1") {
  if (params.has("mode")) els.noiseMode.value = params.get("mode");
  if (params.has("noise")) els.noiseRate.value = params.get("noise");
  if (params.has("burst")) els.burstSize.value = params.get("burst");
  updateSliderLabels();
  setTimeout(transmit, 120);
}
