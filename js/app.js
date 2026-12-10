import {
  TREATMENTS,
  PROMPT_IDEAS,
  getTreatment,
  createWorkingCanvas,
  applyTreatment
} from "./treatments.js";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MIN_DESCRIPTION_LENGTH = 3;
const AUTO_APPLY_CONFIDENCE = 0.75;
const SAMPLE_IMAGE = "assets/mountain-lake.jpg";
const JEV_MODEL = "typesafe-ai/jev";
const AUTO_NOTE = "Auto mode uses Jev to interpret the feeling. Choose a treatment manually to edit without a Jev connection.";
const AUTO_NOTE_LOCAL = "Auto mode needs Jev. Add AI_GATEWAY_API_KEY on the server to enable it, or choose a treatment manually to edit locally.";

const els = {
  header: document.getElementById("siteHeader"),
  enginePill: document.getElementById("enginePill"),
  engineLabel: document.getElementById("engineLabel"),
  footerEngine: document.getElementById("footerEngine"),
  engineNote: document.getElementById("engineNote"),
  engineDot: document.getElementById("engineDot"),
  autoOptionNote: document.getElementById("autoOptionNote"),
  workspace: document.getElementById("workspace"),
  emptyState: document.getElementById("emptyState"),
  compare: document.getElementById("compare"),
  beforeImage: document.getElementById("beforeImage"),
  afterCanvas: document.getElementById("afterCanvas"),
  afterLayer: document.getElementById("afterLayer"),
  compareRule: document.getElementById("compareRule"),
  compareRange: document.getElementById("compareRange"),
  processingOverlay: document.getElementById("processingOverlay"),
  processingTitle: document.getElementById("processingTitle"),
  processingSub: document.getElementById("processingSub"),
  dragOverlay: document.getElementById("dragOverlay"),
  uploadError: document.getElementById("uploadError"),
  dropHint: document.getElementById("dropHint"),
  chooseImageButton: document.getElementById("chooseImageButton"),
  sampleButton: document.getElementById("sampleButton"),
  fileInput: document.getElementById("fileInput"),
  stageStatus: document.getElementById("stageStatus"),
  imageMeta: document.getElementById("imageMeta"),
  treatmentReadout: document.getElementById("treatmentReadout"),
  treatmentSource: document.getElementById("treatmentSource"),
  resetButton: document.getElementById("resetButton"),
  anotherButton: document.getElementById("anotherButton"),
  downloadButton: document.getElementById("downloadButton"),
  consoleCode: document.getElementById("consoleCode"),
  feelingInput: document.getElementById("feelingInput"),
  charCount: document.getElementById("charCount"),
  feelingError: document.getElementById("feelingError"),
  fieldWrap: document.querySelector(".field-wrap"),
  surpriseButton: document.getElementById("surpriseButton"),
  treatmentOptions: document.getElementById("treatmentOptions"),
  decisionSuggestions: document.getElementById("decisionSuggestions"),
  decisionSuggestionsCopy: document.getElementById("decisionSuggestionsCopy"),
  decisionSuggestionOptions: document.getElementById("decisionSuggestionOptions"),
  treatmentSheet: document.getElementById("treatmentSheet"),
  interpretationNote: document.getElementById("interpretationNote"),
  transformButton: document.getElementById("transformButton"),
  transformLabel: document.getElementById("transformLabel"),
  transformSub: document.getElementById("transformSub"),
  transformError: document.getElementById("transformError"),
  transformErrorMessage: document.getElementById("transformErrorMessage"),
  retryButton: document.getElementById("retryButton"),
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toastMessage")
};

const state = {
  image: null,
  sourceCanvas: null,
  objectUrl: null,
  imageMeta: null,
  selectedTreatment: "auto",
  appliedTreatment: null,
  interpretation: null,
  awaitingSuggestion: false,
  isProcessing: false,
  isDragging: false,
  dragDepth: 0,
  engine: {
    checked: false,
    reachable: false,
    configured: false,
    model: null,
    healthCheckPromise: null,
    retryTimer: null
  },
  toastTimer: null,
  compareGeneration: 0
};

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

renderTreatmentMenu();
renderTreatmentSheet();
bindEvents();
updateCharacterCount();
applySelectionUI();
checkEngine();
hydrateHero();
hydrateTreatmentPreviews();
setupReveal();
setupHeader();
setupResize();

/* --------------------------------------------------------------------------
   Treatment UI
   -------------------------------------------------------------------------- */

function renderTreatmentMenu() {
  const fragment = document.createDocumentFragment();

  for (const treatment of TREATMENTS) {
    const button = document.createElement("button");
    button.className = "treatment-option";
    button.type = "button";
    button.dataset.treatment = treatment.id;
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <span class="option-index">${treatment.index}</span>
      <span class="option-body">
        <span class="option-name">${treatment.name}</span>
        <span class="option-note">${treatment.note}</span>
      </span>
      <span class="option-mark" aria-hidden="true"></span>
    `;
    fragment.append(button);
  }

  els.treatmentOptions.append(fragment);
}

function renderTreatmentSheet() {
  const fragment = document.createDocumentFragment();

  for (const treatment of TREATMENTS) {
    const button = document.createElement("button");
    button.className = "treatment-cell";
    button.type = "button";
    button.dataset.treatment = treatment.id;
    button.setAttribute("aria-label", `Select the ${treatment.name} treatment`);
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <span class="treatment-cell-media">
        <img class="treatment-cell-original" src="${SAMPLE_IMAGE}" alt="" loading="lazy" width="1600" height="1067">
        <canvas class="treatment-cell-canvas" data-render="${treatment.id}" aria-hidden="true"></canvas>
        <span class="treatment-cell-index">${treatment.index}</span>
        <span class="treatment-cell-hint">
          <span class="hint-idle">Hold to compare</span>
          <span class="hint-compare">Original</span>
        </span>
      </span>
      <span class="treatment-cell-meta">
        <span class="treatment-cell-name">${treatment.name}</span>
        <span class="treatment-cell-state" aria-hidden="true"></span>
      </span>
      <span class="treatment-cell-note">${treatment.note}</span>
    `;
    fragment.append(button);
  }

  els.treatmentSheet.append(fragment);
}

/* Render the hero frames and contact sheet with the real treatment engine so
   every preview is an actual Canvas grade, not a tinted overlay. */
async function hydrateHero() {
  const frames = [
    { image: SAMPLE_IMAGE, canvas: "heroAfterCanvas", treatment: "cinematic", max: 1400 },
    { image: "assets/street-rain.jpg", canvas: "heroStreetCanvas", treatment: "warm", max: 760 },
    { image: "assets/sunset-field.jpg", canvas: "heroSunsetCanvas", treatment: "dreamy", max: 760 },
    { image: "assets/architecture.jpg", canvas: "heroArchitectureCanvas", treatment: "moody", max: 760 }
  ];

  await Promise.all(frames.map(async (frame) => {
    const canvas = document.getElementById(frame.canvas);
    const treatment = getTreatment(frame.treatment);
    if (!canvas || !treatment) return;

    try {
      const image = await decodeImage(frame.image);
      const source = createWorkingCanvas(image, frame.max);
      applyTreatment(source, treatment, canvas);
      canvas.classList.add("is-ready");
    } catch {
      // The untouched photograph remains visible if a preview cannot render.
    }
  }));
}

async function hydrateTreatmentPreviews() {
  const canvases = Array.from(els.treatmentSheet.querySelectorAll(".treatment-cell-canvas"));
  if (canvases.length === 0) return;

  try {
    const image = await decodeImage(SAMPLE_IMAGE);
    const source = createWorkingCanvas(image, 720);

    for (const canvas of canvases) {
      const treatment = getTreatment(canvas.dataset.render);
      if (!treatment) continue;
      applyTreatment(source, treatment, canvas);
      canvas.closest(".treatment-cell")?.classList.add("is-rendered");
      await wait(0);
    }
  } catch {
    // The original photographs stay visible when preview rendering is unavailable.
  }
}

function selectTreatment(id, { scroll = false } = {}) {
  if (id !== "auto" && !getTreatment(id)) return;
  state.awaitingSuggestion = false;
  clearDecisionSuggestions();
  state.selectedTreatment = id;
  applySelectionUI();
  clearFeelingError();

  if (id === "auto") {
    setInterpretationNote(defaultAutoNote(), "default");
    if (state.appliedTreatment) {
      setInterpretationNote(`${state.appliedTreatment.name} remains applied until you transform again.`, "default");
    }
  } else {
    const treatment = getTreatment(id);
    setInterpretationNote(`Manual selection. ${treatment.description}`, "active");
  }

  updateTransformCopy();

  if (scroll) {
    const studio = document.getElementById("studio");
    studio.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!window.matchMedia("(max-width: 860px)").matches) {
      window.setTimeout(() => els.feelingInput.focus({ preventScroll: true }), 550);
    }
  }
}

function applySelectionUI() {
  const optionButtons = els.treatmentOptions.querySelectorAll("[data-treatment]");
  optionButtons.forEach((button) => {
    const selected = button.dataset.treatment === state.selectedTreatment;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  const sheetButtons = els.treatmentSheet.querySelectorAll("[data-treatment]");
  sheetButtons.forEach((button) => {
    const selected = button.dataset.treatment === state.selectedTreatment;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  if (els.autoOptionNote) {
    els.autoOptionNote.textContent = state.engine.configured ? "Jev chooses" : "Requires Jev";
  }
}

function updateTransformCopy() {
  if (state.selectedTreatment === "auto") {
    els.transformSub.textContent = state.awaitingSuggestion
      ? "Choose a suggestion or select a treatment"
      : state.engine.configured
      ? `${JEV_MODEL} via Vercel AI Gateway`
      : "Jev required — or choose manually";
  } else {
    const treatment = getTreatment(state.selectedTreatment);
    els.transformSub.textContent = `Develop the ${treatment.name.toLowerCase()} treatment`;
  }
}

function defaultAutoNote() {
  return state.engine.configured ? AUTO_NOTE : AUTO_NOTE_LOCAL;
}

/* --------------------------------------------------------------------------
   Engine status
   -------------------------------------------------------------------------- */

async function checkEngine() {
  if (state.engine.healthCheckPromise) return state.engine.healthCheckPromise;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);

  const check = (async () => {
    try {
      const response = await fetch("/api/health", {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal
      });
      if (!response.ok) throw new Error("Health check failed.");
      const data = await response.json();
      if (data?.ok !== true || !data?.jev) throw new Error("Health response was invalid.");
      state.engine.checked = true;
      state.engine.reachable = true;
      state.engine.configured = Boolean(data.jev.configured);
      state.engine.model = data.jev.model || null;
    } catch {
      state.engine.checked = true;
      state.engine.reachable = false;
      state.engine.configured = false;
    } finally {
      window.clearTimeout(timeout);
      state.engine.healthCheckPromise = null;
      updateEngineUI();
      if (!state.engine.reachable || !state.engine.configured) {
        window.clearTimeout(state.engine.retryTimer);
        state.engine.retryTimer = window.setTimeout(() => {
          state.engine.retryTimer = null;
          checkEngine();
        }, 8000);
      } else {
        window.clearTimeout(state.engine.retryTimer);
        state.engine.retryTimer = null;
      }
    }
  })();
  state.engine.healthCheckPromise = check;
  return check;
}

function updateEngineUI() {
  if (state.engine.configured) {
    els.enginePill.dataset.state = "jev";
    els.engineLabel.textContent = "Jev connected";
    els.enginePill.title = state.engine.model
      ? `Jev interpretation is configured (${state.engine.model}).`
      : "Jev interpretation is configured.";
    els.engineNote.textContent = `${JEV_MODEL} ready via AI Gateway`;
    els.engineNote.dataset.state = "jev";
    els.engineDot.dataset.state = "jev";
    els.footerEngine.textContent = "Jev engine ready";
  } else {
    els.enginePill.dataset.state = state.engine.reachable ? "local" : "error";
    els.engineLabel.textContent = state.engine.reachable ? "Local treatments" : "Server offline";
    els.enginePill.title = state.engine.reachable
      ? "Jev is not configured. Auto mode is unavailable; manual treatments still work."
      : "The local ESSENCE server is not reachable.";
    els.engineNote.textContent = state.engine.reachable
      ? "Jev not configured — manual treatments available"
      : "Start python3 server.py for Jev and local editing";
    els.engineNote.dataset.state = state.engine.reachable ? "local" : "error";
    els.engineDot.dataset.state = state.engine.reachable ? "local" : "error";
    els.footerEngine.textContent = "Local edition";
  }

  applySelectionUI();
  updateTransformCopy();
  if (state.selectedTreatment === "auto" && !state.appliedTreatment) {
    setInterpretationNote(defaultAutoNote(), "default");
  }
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

function bindEvents() {
  window.addEventListener("online", checkEngine);
  window.addEventListener("focus", checkEngine);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkEngine();
  });

  els.chooseImageButton.addEventListener("click", openFilePicker);
  els.dropHint.addEventListener("click", openFilePicker);
  els.sampleButton.addEventListener("click", loadSample);

  els.fileInput.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) handleFile(file);
    event.target.value = "";
  });

  els.workspace.addEventListener("dragenter", handleDragEnter);
  els.workspace.addEventListener("dragover", handleDragOver);
  els.workspace.addEventListener("dragleave", handleDragLeave);
  els.workspace.addEventListener("drop", handleDrop);

  window.addEventListener("dragover", preventWindowDrop);
  window.addEventListener("drop", preventWindowDrop);

  els.treatmentOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-treatment]");
    if (!button || state.isProcessing) return;
    selectTreatment(button.dataset.treatment);
  });

  let sheetHoldStartedAt = 0;

  els.treatmentSheet.addEventListener("click", (event) => {
    const button = event.target.closest("[data-treatment]");
    if (!button || state.isProcessing) return;
    if (sheetHoldStartedAt && performance.now() - sheetHoldStartedAt > 320) {
      sheetHoldStartedAt = 0;
      return;
    }
    sheetHoldStartedAt = 0;
    selectTreatment(button.dataset.treatment, { scroll: true });
  });

  const clearSheetCompare = () => {
    els.treatmentSheet.querySelectorAll(".treatment-cell.is-comparing").forEach((cell) => {
      cell.classList.remove("is-comparing");
    });
  };

  els.treatmentSheet.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const cell = event.target.closest(".treatment-cell");
    if (!cell) return;
    sheetHoldStartedAt = performance.now();
    cell.classList.add("is-comparing");
  });

  window.addEventListener("pointerup", clearSheetCompare);
  window.addEventListener("pointercancel", clearSheetCompare);
  window.addEventListener("blur", clearSheetCompare);

  els.feelingInput.addEventListener("input", () => {
    updateCharacterCount();
    clearFeelingError();
    state.awaitingSuggestion = false;
    clearDecisionSuggestions();
    updateTransformCopy();
  });

  els.feelingInput.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      transformPhoto();
    }
  });

  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      setFeeling(button.dataset.prompt);
    });
  });

  els.surpriseButton.addEventListener("click", () => {
    const current = els.feelingInput.value.trim();
    const choices = PROMPT_IDEAS.filter((idea) => idea !== current);
    const next = choices[Math.floor(Math.random() * choices.length)] || PROMPT_IDEAS[0];
    setFeeling(next);
    els.feelingInput.focus();
  });

  els.transformButton.addEventListener("click", transformPhoto);
  els.retryButton.addEventListener("click", () => {
    hideTransformError();
    transformPhoto();
  });
  els.resetButton.addEventListener("click", resetStudio);
  els.anotherButton.addEventListener("click", tryAnotherFeeling);
  els.downloadButton.addEventListener("click", downloadResult);
  els.compareRange.addEventListener("input", () => {
    setComparePosition(Number(els.compareRange.value), false);
  });
  els.compareRange.addEventListener("pointerdown", () => {
    els.compare.classList.add("is-dragging");
  });
  window.addEventListener("pointerup", () => {
    els.compare.classList.remove("is-dragging");
  });
  window.addEventListener("pointercancel", () => {
    els.compare.classList.remove("is-dragging");
  });

  window.addEventListener("resize", () => fitCompare());
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => fitCompare());
    observer.observe(els.workspace);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.toast.hidden) hideToast();
  });
}

function openFilePicker() {
  els.fileInput.click();
}

function setFeeling(value) {
  els.feelingInput.value = value;
  state.awaitingSuggestion = false;
  clearDecisionSuggestions();
  updateTransformCopy();
  updateCharacterCount();
  clearFeelingError();
  els.feelingInput.focus();
}

/* --------------------------------------------------------------------------
   File loading and drag/drop
   -------------------------------------------------------------------------- */

function handleDragEnter(event) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  state.dragDepth += 1;
  setDragging(true);
}

function handleDragOver(event) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  setDragging(true);
}

function handleDragLeave(event) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  state.dragDepth = Math.max(0, state.dragDepth - 1);
  if (state.dragDepth === 0) setDragging(false);
}

function handleDrop(event) {
  if (!hasFiles(event)) return;
  event.preventDefault();
  state.dragDepth = 0;
  setDragging(false);
  const file = event.dataTransfer?.files?.[0];
  if (file) handleFile(file);
}

function preventWindowDrop(event) {
  if (!event.target.closest?.("#workspace") && hasFiles(event)) {
    event.preventDefault();
  }
}

function hasFiles(event) {
  return Array.from(event.dataTransfer?.types || []).includes("Files");
}

function setDragging(isDragging) {
  state.isDragging = isDragging;
  els.workspace.classList.toggle("is-dragging", isDragging);
}

function handleFile(file) {
  clearUploadError();

  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|avif|gif)$/i.test(file.name)) {
    showUploadError("That file is not an image. Choose a JPG, PNG, WEBP or AVIF.");
    showToast("That file is not a supported photograph.", "error");
    return;
  }

  if (file.size > MAX_FILE_BYTES) {
    showUploadError("That photograph is larger than 20 MB. Choose a smaller file.");
    showToast("Photograph exceeds the 20 MB limit.", "error");
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  loadImage(objectUrl, {
    name: file.name,
    size: file.size,
    objectUrl
  });
}

async function loadImage(src, meta) {
  if (state.isProcessing) return;
  els.workspace.setAttribute("aria-busy", "true");

  try {
    const image = await decodeImage(src);
    if (image.naturalWidth < 32 || image.naturalHeight < 32) {
      throw new Error("That image is too small to develop.");
    }

    const oldObjectUrl = state.objectUrl;
    state.image = image;
    state.sourceCanvas = createWorkingCanvas(image, 2200);
    state.objectUrl = meta.objectUrl || null;
    state.imageMeta = meta;
    state.appliedTreatment = null;
    state.interpretation = null;
    state.awaitingSuggestion = false;
    clearDecisionSuggestions();
    state.compareGeneration += 1;

    els.beforeImage.src = src;
    els.beforeImage.alt = meta.name ? `Original photograph: ${meta.name}` : "Original photograph";
    els.afterCanvas.width = 0;
    els.afterCanvas.height = 0;

    showPhotoOnly();
    fitCompare();
    els.emptyState.hidden = true;
    els.compare.hidden = false;
    els.stageStatus.textContent = "Ready";
    els.imageMeta.textContent = imageMetaLabel(meta, image);
    els.treatmentReadout.textContent = "Awaiting a feeling";
    els.treatmentSource.textContent = "";
    els.consoleCode.textContent = "ES-02";
    els.resetButton.disabled = false;
    els.downloadButton.disabled = true;
    els.anotherButton.disabled = true;

    if (oldObjectUrl && oldObjectUrl !== meta.objectUrl) {
      URL.revokeObjectURL(oldObjectUrl);
    }

    if (state.selectedTreatment !== "auto") {
      setInterpretationNote(`Manual selection ready. ${getTreatment(state.selectedTreatment).description}`, "active");
    } else {
      setInterpretationNote(defaultAutoNote(), "default");
    }

    window.requestAnimationFrame(() => {
      fitCompare();
      els.feelingInput.focus({ preventScroll: true });
    });

    showToast("Photograph loaded. Now describe how it should feel.");
  } catch (error) {
    if (meta.objectUrl) URL.revokeObjectURL(meta.objectUrl);
    const message = error?.message || "That photograph could not be opened.";
    showUploadError(`${message} Try a JPG, PNG, WEBP or AVIF.`);
    showToast(message, "error");
    els.stageStatus.textContent = state.image ? "Ready" : "Empty";
  } finally {
    els.workspace.setAttribute("aria-busy", "false");
  }
}

function decodeImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That photograph could not be opened."));
    image.src = src;
  });
}

function loadSample() {
  clearUploadError();
  loadImage(SAMPLE_IMAGE, {
    name: "Study-01.jpg",
    size: 0,
    objectUrl: null,
    isSample: true
  });
}

function showPhotoOnly() {
  state.compareGeneration += 1;
  els.afterLayer.hidden = true;
  els.compareRule.hidden = true;
  els.compareRange.hidden = true;
  setComparePosition(50, false);
  els.compare.classList.remove("has-result", "is-revealing");
}

function showComparison() {
  state.compareGeneration += 1;
  const generation = state.compareGeneration;
  els.afterLayer.hidden = false;
  els.compareRule.hidden = false;
  els.compareRange.hidden = false;
  els.compare.classList.add("has-result", "is-revealing");
  setComparePosition(100, false);

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (generation !== state.compareGeneration) return;
      setComparePosition(50, true);
      window.setTimeout(() => {
        els.compare.classList.remove("is-revealing");
      }, 950);
    });
  });
}

function setComparePosition(value, announce = true) {
  const next = Math.max(0, Math.min(100, Number(value) || 0));
  els.compare.style.setProperty("--compare", `${next}%`);
  els.compareRange.value = String(next);
  if (announce) {
    const editedVisible = Math.round(100 - next);
    els.compareRange.setAttribute("aria-valuetext", `${editedVisible}% of the edited photograph visible`);
  }
}

function fitCompare() {
  if (!state.sourceCanvas || els.compare.hidden) return;

  const workspaceRect = els.workspace.getBoundingClientRect();
  const isMobile = window.matchMedia("(max-width: 620px)").matches;
  const inset = isMobile ? 0 : 32;
  const maxWidth = Math.max(180, workspaceRect.width - inset);
  const maxHeight = Math.max(220, Math.min(window.innerHeight * (isMobile ? 0.63 : 0.68), 780) - inset);
  const ratio = state.sourceCanvas.width / state.sourceCanvas.height;

  let width = maxWidth;
  let height = width / ratio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }

  els.compare.style.width = `${Math.max(1, Math.floor(width))}px`;
  els.compare.style.height = `${Math.max(1, Math.floor(height))}px`;
}

function revealStageIfNeeded() {
  if (!window.matchMedia("(max-width: 860px)").matches) return;

  const rect = els.workspace.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    els.workspace.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function imageMetaLabel(meta, image) {
  const name = meta.name || "Untitled";
  const dimensions = `${image.naturalWidth} × ${image.naturalHeight}`;
  if (meta.isSample) return `${name.toUpperCase()} / ${dimensions} / SAMPLE`;
  const size = meta.size ? ` / ${formatBytes(meta.size)}` : "";
  return `${name.toUpperCase()} / ${dimensions}${size}`;
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* --------------------------------------------------------------------------
   Transformation
   -------------------------------------------------------------------------- */

async function transformPhoto() {
  if (state.isProcessing) return;
  clearFeelingError();
  clearUploadError();
  hideTransformError();

  if (!state.image || !state.sourceCanvas) {
    showUploadError("Add a photograph before transforming.");
    showToast("Add a photograph first.", "error");
    els.workspace.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const description = els.feelingInput.value.trim();
  if (description.length < MIN_DESCRIPTION_LENGTH) {
    showFeelingError("Describe the feeling in a few words before transforming.");
    els.feelingInput.focus();
    return;
  }

  const manualTreatment = state.selectedTreatment === "auto" ? null : getTreatment(state.selectedTreatment);

  if (!manualTreatment && state.awaitingSuggestion) {
    showToast("Choose one of Jev's suggestions or select a treatment before applying.");
    return;
  }

  if (!manualTreatment && !state.engine.configured) {
    await checkEngine();
  }

  if (!manualTreatment && !state.engine.configured) {
    const error = createTransformError(
      "Jev is not configured. Add AI_GATEWAY_API_KEY to .env and restart the local server, or choose a treatment manually.",
      "JEV_NOT_CONFIGURED",
      false
    );
    handleTransformError(error);
    return;
  }

  const startedAt = performance.now();

  setProcessing(true, {
    title: manualTreatment
      ? `Preparing ${manualTreatment.name}`
      : "Jev is reading the feeling",
    sub: manualTreatment
      ? "Mixing the manual grade"
      : `${JEV_MODEL} via Vercel AI Gateway`
  });
  els.stageStatus.textContent = "Processing";
  els.consoleCode.textContent = "ES-03";

  try {
    let interpretation;
    if (manualTreatment) {
      interpretation = {
        treatmentId: manualTreatment.id,
        rationale: `Manual selection. ${manualTreatment.description}`,
        source: "manual",
        confidence: null
      };
      await wait(380);
    } else {
      interpretation = await requestJevInterpretation(description);
    }

    const decisionConfidence = getDecisionConfidence(interpretation);
    if (interpretation.source === "jev" && (
      decisionConfidence === null || decisionConfidence < AUTO_APPLY_CONFIDENCE
    )) {
      const suggestions = rankDecisionSuggestions(interpretation.probabilities);
      if (suggestions.length < 2) {
        throw createTransformError(
          "Jev returned too few probabilities to show two suggestions. No edits were applied.",
          "JEV_INVALID_RESPONSE",
          true
        );
      }
      state.interpretation = interpretation;
      state.awaitingSuggestion = true;
      renderDecisionSuggestions(suggestions, decisionConfidence);
      setInterpretationNote(
        "Jev is not yet confident enough to apply a grade. Choose one of its top two suggestions, or correct it manually.",
        "active"
      );
      updateTransformCopy();
      els.stageStatus.textContent = state.appliedTreatment ? "Developed" : "Choose a grade";
      els.consoleCode.textContent = "ES-03";
      showToast("Jev is unsure. Choose a suggested grade; no treatment was applied.");
      return;
    }

    state.awaitingSuggestion = false;
    clearDecisionSuggestions();
    const treatment = getTreatment(interpretation.treatmentId);
    if (!treatment) {
      throw createTransformError(
        "Jev returned a treatment that is not available. No edits were applied.",
        "JEV_INVALID_RESPONSE",
        true
      );
    }

    setProcessingCopy("Mixing the grade", `${treatment.name} / light, colour, fade and grain`);
    await wait(180);

    applyTreatment(state.sourceCanvas, treatment, els.afterCanvas);
    const elapsed = performance.now() - startedAt;
    if (elapsed < 720) await wait(720 - elapsed);

    state.interpretation = interpretation;
    state.appliedTreatment = treatment;
    showComparison();
    updateResultUI(treatment, interpretation);
    clearFeelingError();
    hideTransformError();
    els.stageStatus.textContent = "Developed";
    els.consoleCode.textContent = "ES-04";
    els.resetButton.disabled = false;
    els.anotherButton.disabled = false;
    els.downloadButton.disabled = false;

    revealStageIfNeeded();
    showToast(`${treatment.name} applied. Drag the frame to compare.`);
  } catch (error) {
    console.error("ESSENCE transform failed:", error);
    handleTransformError(error);
  } finally {
    setProcessing(false);
  }
}

async function requestJevInterpretation(description) {
  let response;
  try {
    response = await fetch("/api/interpret", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ description })
    });
  } catch {
    await checkEngine();
    throw createTransformError(
      "Could not reach the local interpretation server. Confirm server.py is running, then retry.",
      "JEV_NETWORK_ERROR",
      true
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw createTransformError(
      "The interpretation server returned an unreadable response. No edits were applied.",
      "JEV_INVALID_RESPONSE",
      true
    );
  }

  if (!response.ok) {
    throw createTransformError(
      payload?.message || "Jev could not interpret that feeling. No edits were applied.",
      payload?.error || "JEV_UPSTREAM_ERROR",
      payload?.retryable !== false
    );
  }

  const treatment = getTreatment(payload?.treatment);
  if (!treatment) {
    throw createTransformError(
      "Jev returned a treatment outside the predefined set. No edits were applied.",
      "JEV_INVALID_RESPONSE",
      true
    );
  }

  const confidence = payload?.confidence;
  if (confidence !== null && confidence !== undefined) {
    if (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
      throw createTransformError(
        "Jev returned an invalid confidence value. No edits were applied.",
        "JEV_INVALID_RESPONSE",
        true
      );
    }
  }

  const probabilities = payload?.probabilities;
  if (probabilities !== undefined && (
    probabilities === null ||
    typeof probabilities !== "object" ||
    Array.isArray(probabilities) ||
    Object.entries(probabilities).some(([id, probability]) =>
      !getTreatment(id) ||
      typeof probability !== "number" ||
      !Number.isFinite(probability) ||
      probability < 0 ||
      probability > 1
    )
  )) {
    throw createTransformError(
      "Jev returned an invalid probability distribution. No edits were applied.",
      "JEV_INVALID_RESPONSE",
      true
    );
  }

  const selectedProbability = payload?.selectedProbability;
  if (selectedProbability !== null && selectedProbability !== undefined && (
    typeof selectedProbability !== "number" ||
    !Number.isFinite(selectedProbability) ||
    selectedProbability < 0 ||
    selectedProbability > 1
  )) {
    throw createTransformError(
      "Jev returned an invalid selected probability. No edits were applied.",
      "JEV_INVALID_RESPONSE",
      true
    );
  }

  return {
    treatmentId: treatment.id,
    source: "jev",
    confidence: typeof confidence === "number" ? confidence : null,
    selectedProbability: typeof selectedProbability === "number"
      ? selectedProbability
      : null,
    probabilities: probabilities || null,
    model: typeof payload?.model === "string" ? payload.model : JEV_MODEL,
    generationId: typeof payload?.generationId === "string" ? payload.generationId : null
  };
}

function getDecisionConfidence(interpretation) {
  if (typeof interpretation.confidence === "number") return interpretation.confidence;
  if (typeof interpretation.selectedProbability === "number") return interpretation.selectedProbability;
  return null;
}

function rankDecisionSuggestions(probabilities) {
  if (!probabilities) return [];
  return Object.entries(probabilities)
    .filter(([id, probability]) => getTreatment(id) && typeof probability === "number")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([id, probability]) => ({ treatment: getTreatment(id), probability }));
}

function renderDecisionSuggestions(suggestions, confidence) {
  els.decisionSuggestionOptions.replaceChildren();
  els.decisionSuggestionsCopy.textContent = typeof confidence === "number"
    ? `Below 75% confidence (${Math.round(confidence * 100)}%). Choose a likely grade to continue.`
    : "Confidence unavailable. Choose one of Jev's most likely grades to continue.";

  for (const { treatment, probability } of suggestions) {
    const button = document.createElement("button");
    button.className = "decision-suggestion";
    button.type = "button";
    button.innerHTML = `
      <span class="decision-suggestion-name">${treatment.name}</span>
      <span class="decision-suggestion-probability">${Math.round(probability * 100)}%</span>
    `;
    button.setAttribute("aria-label", `Select ${treatment.name}, Jev probability ${Math.round(probability * 100)} percent`);
    button.addEventListener("click", () => {
      selectTreatment(treatment.id);
      setInterpretationNote(
        `${treatment.name} selected from Jev's suggestions. Transform to apply it, or choose any treatment to correct the recommendation.`,
        "active"
      );
      showToast(`${treatment.name} selected. Transform to apply without another Jev request.`);
    });
    els.decisionSuggestionOptions.append(button);
  }
  els.decisionSuggestions.hidden = false;
}

function clearDecisionSuggestions() {
  els.decisionSuggestions.hidden = true;
  els.decisionSuggestionsCopy.textContent = "";
  els.decisionSuggestionOptions.replaceChildren();
}

function updateResultUI(treatment, interpretation) {
  const sourceLabel = interpretation.source === "jev" ? "Read by Jev" : "Manual selection";
  els.treatmentReadout.textContent = `${treatment.index} / ${treatment.name}`;
  els.treatmentSource.textContent = sourceLabel;

  if (interpretation.source === "jev") {
    const confidence = typeof interpretation.confidence === "number"
      ? ` · ${Math.round(interpretation.confidence * 100)}% confidence`
      : "";
    setInterpretationNote(
      `Jev selected ${treatment.name} from the seven treatments${confidence}. ${treatment.description}`,
      "active"
    );
  } else {
    setInterpretationNote(`Manual treatment. ${treatment.description}`, "active");
  }

  applySelectionUI();
}

function setProcessing(isProcessing, copy = {}) {
  state.isProcessing = isProcessing;
  els.workspace.classList.toggle("is-busy", isProcessing);
  els.workspace.setAttribute("aria-busy", String(isProcessing));
  els.transformButton.disabled = isProcessing;
  els.retryButton.disabled = isProcessing;
  els.feelingInput.disabled = isProcessing;
  els.surpriseButton.disabled = isProcessing;
  els.resetButton.disabled = isProcessing || !state.image;
  els.anotherButton.disabled = isProcessing || !state.appliedTreatment;
  els.downloadButton.disabled = isProcessing || !state.appliedTreatment;
  els.transformLabel.textContent = isProcessing ? "Developing" : "Transform";

  if (isProcessing) {
    if (copy.title) els.processingTitle.textContent = copy.title;
    if (copy.sub) els.processingSub.textContent = copy.sub;
    els.processingOverlay.hidden = false;
  } else {
    els.processingOverlay.hidden = true;
  }
}

function setProcessingCopy(title, sub) {
  els.processingTitle.textContent = title;
  els.processingSub.textContent = sub;
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/* --------------------------------------------------------------------------
   Result actions
   -------------------------------------------------------------------------- */

async function downloadResult() {
  if (!state.appliedTreatment || !els.afterCanvas.width) {
    showToast("Apply a treatment before downloading.", "error");
    return;
  }

  try {
    const blob = await new Promise((resolve, reject) => {
      els.afterCanvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("The edited photograph could not be exported."));
      }, "image/jpeg", 0.94);
    });

    const url = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `essence-${state.appliedTreatment.id}-${date}.jpg`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Edited photograph downloaded.");
  } catch (error) {
    showToast(error?.message || "The download could not be prepared.", "error");
  }
}

function tryAnotherFeeling() {
  if (state.isProcessing || !state.image) return;

  state.appliedTreatment = null;
  state.interpretation = null;
  state.awaitingSuggestion = false;
  showPhotoOnly();
  els.afterCanvas.width = 0;
  els.afterCanvas.height = 0;
  els.treatmentReadout.textContent = "Awaiting a new feeling";
  els.treatmentSource.textContent = "";
  els.stageStatus.textContent = "Ready";
  els.consoleCode.textContent = "ES-02";
  els.downloadButton.disabled = true;
  els.anotherButton.disabled = true;
  els.feelingInput.value = "";
  updateCharacterCount();
  hideTransformError();
  selectTreatment("auto");
  els.feelingInput.focus();
  showToast("The photograph is ready for another feeling.");
}

function resetStudio() {
  if (state.isProcessing) return;

  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);

  state.image = null;
  state.sourceCanvas = null;
  state.objectUrl = null;
  state.imageMeta = null;
  state.appliedTreatment = null;
  state.interpretation = null;
  state.awaitingSuggestion = false;
  state.selectedTreatment = "auto";
  state.compareGeneration += 1;

  els.beforeImage.removeAttribute("src");
  els.afterCanvas.width = 0;
  els.afterCanvas.height = 0;
  els.fileInput.value = "";
  els.compare.hidden = true;
  els.emptyState.hidden = false;
  els.stageStatus.textContent = "Empty";
  els.imageMeta.textContent = "No image";
  els.treatmentReadout.textContent = "None applied";
  els.treatmentSource.textContent = "";
  els.consoleCode.textContent = "ES-01";
  els.downloadButton.disabled = true;
  els.anotherButton.disabled = true;
  els.resetButton.disabled = true;
  els.feelingInput.value = "";
  clearDecisionSuggestions();
  updateCharacterCount();
  clearFeelingError();
  clearUploadError();
  hideTransformError();
  applySelectionUI();
  setInterpretationNote(defaultAutoNote(), "default");
  updateTransformCopy();
  showToast("Studio reset.");
}

/* --------------------------------------------------------------------------
   Form and feedback states
   -------------------------------------------------------------------------- */

function updateCharacterCount() {
  els.charCount.textContent = `${els.feelingInput.value.length} / 240`;
}

function showFeelingError(message) {
  els.feelingError.textContent = message;
  els.feelingError.hidden = false;
  els.fieldWrap.classList.add("is-invalid");
  els.feelingInput.setAttribute("aria-invalid", "true");
}

function clearFeelingError() {
  els.feelingError.hidden = true;
  els.feelingError.textContent = "";
  els.fieldWrap.classList.remove("is-invalid");
  els.feelingInput.removeAttribute("aria-invalid");
}

function showUploadError(message) {
  els.uploadError.textContent = message;
  els.uploadError.hidden = false;
}

function clearUploadError() {
  els.uploadError.hidden = true;
  els.uploadError.textContent = "";
}

function createTransformError(message, code, retryable) {
  const error = new Error(message);
  error.code = code;
  error.retryable = retryable;
  return error;
}

function handleTransformError(error) {
  const message = typeof error?.message === "string" && error.message.trim()
    ? error.message
    : "The treatment could not be applied. No edits were made.";
  const retryable = error?.retryable !== false;

  els.stageStatus.textContent = state.appliedTreatment ? "Developed" : "Ready";
  els.consoleCode.textContent = state.appliedTreatment ? "ES-04" : "ES-02";
  setInterpretationNote(message, "error");
  showTransformError(message, retryable);
  showToast(message, "error");
}

function showTransformError(message, retryable = true) {
  els.transformErrorMessage.textContent = message;
  els.retryButton.hidden = !retryable;
  els.retryButton.disabled = false;
  els.transformError.hidden = false;
}

function hideTransformError() {
  els.transformError.hidden = true;
  els.transformErrorMessage.textContent = "";
  els.retryButton.hidden = false;
  els.retryButton.disabled = false;
}

function setInterpretationNote(message, tone = "default") {
  els.interpretationNote.classList.toggle("is-active", tone === "active");
  els.interpretationNote.classList.toggle("is-error", tone === "error");
  const paragraph = els.interpretationNote.querySelector("p");
  if (paragraph) paragraph.textContent = message;
}

function showToast(message, tone = "default") {
  window.clearTimeout(state.toastTimer);
  els.toastMessage.textContent = message;
  els.toast.dataset.tone = tone;
  els.toast.hidden = false;
  state.toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 4600);
}

function hideToast() {
  window.clearTimeout(state.toastTimer);
  els.toast.hidden = true;
}

/* --------------------------------------------------------------------------
   Page chrome
   -------------------------------------------------------------------------- */

function setupHeader() {
  const update = () => {
    els.header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function setupReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -8% 0px"
  });

  items.forEach((item) => observer.observe(item));
}

function setupResize() {
  let frame = 0;
  window.addEventListener("resize", () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      fitCompare();
      frame = 0;
    });
  });
}
