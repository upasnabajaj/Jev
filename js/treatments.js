/* ESSENCE treatments
   All image work happens in the browser. Jev only ever chooses a treatment id;
   it never receives the photograph. */

export const TREATMENTS = [
  {
    id: "nostalgic",
    index: "01",
    name: "Nostalgic",
    note: "Warm, faded, remembered",
    description: "Sun-bleached warmth and lowered contrast, like a memory held slightly too long.",
    cues: ["nostalgia", "nostalgic", "memory", "memories", "remember", "childhood", "summer", "late summer", "old film", "faded", "keepsake", "past", "golden hour", "home"],
    params: {
      brightness: 1.045,
      contrast: 0.92,
      saturation: 0.86,
      warmth: 0.4,
      tint: [8, 3, -7],
      fade: 0.13,
      grain: 0.11,
      vignette: 0.16,
      glow: 0.09,
      shadowTone: [10, 4, -10],
      highlightTone: [18, 10, -4],
      splitTone: 0.17,
      seed: 7
    }
  },
  {
    id: "dreamy",
    index: "02",
    name: "Dreamy",
    note: "Soft, airy, half-awake",
    description: "A soft-focus wash of light, cool blue haze and a gentle lift through the shadows.",
    cues: ["dream", "dreamy", "ethereal", "hazy", "airy", "pastel", "romantic", "delicate", "blush", "soft focus", "sleep", "angelic", "cloud", "float", "whisper"],
    params: {
      brightness: 1.09,
      contrast: 0.89,
      saturation: 0.8,
      warmth: 0.02,
      tint: [2, 1, 18],
      fade: 0.14,
      grain: 0.07,
      vignette: 0.04,
      glow: 0.28,
      shadowTone: [0, 6, 18],
      highlightTone: [16, 7, 10],
      splitTone: 0.3,
      seed: 12
    }
  },
  {
    id: "cinematic",
    index: "03",
    name: "Cinematic",
    note: "Deep, directional, filmic",
    description: "Teal shadow, warm highlight and weighty contrast — a frame pulled from a film.",
    cues: ["cinema", "cinematic", "film still", "anamorphic", "widescreen", "dramatic", "noir", "night", "teal", "turquoise", "hotel bar", "film grain", "nightclub", "mystery", "scene", "movie"],
    params: {
      brightness: 0.955,
      contrast: 1.15,
      saturation: 0.88,
      warmth: 0.06,
      tint: [0, 0, 4],
      fade: 0.025,
      grain: 0.09,
      vignette: 0.29,
      glow: 0.055,
      shadowTone: [-6, 6, 17],
      highlightTone: [22, 10, -8],
      splitTone: 0.3,
      seed: 21
    }
  },
  {
    id: "warm",
    index: "04",
    name: "Warm",
    note: "Amber, sunlit, alive",
    description: "A generous hit of amber light, cleaner contrast and colour that feels close to skin.",
    cues: ["warm", "warmth", "sun", "sunny", "sunlit", "golden", "amber", "cozy", "cosy", "honey", "sunset", "glow", "glowing", "summer light", "peach", "terracotta"],
    params: {
      brightness: 1.055,
      contrast: 1.02,
      saturation: 1.08,
      warmth: 0.44,
      tint: [10, 1, -8],
      fade: 0.035,
      grain: 0.055,
      vignette: 0.12,
      glow: 0.11,
      shadowTone: [10, 3, -8],
      highlightTone: [20, 8, -6],
      splitTone: 0.18,
      seed: 31
    }
  },
  {
    id: "moody",
    index: "05",
    name: "Moody",
    note: "Low, blue, unresolved",
    description: "Measured exposure, cool shadows and a little distance — the feeling after the rain.",
    cues: ["moody", "dark", "brooding", "melancholy", "melancholic", "shadow", "shadows", "storm", "rain", "midnight", "blue", "somber", "sullen", "quiet night", "overcast", "lonely", "sad"],
    params: {
      brightness: 0.82,
      contrast: 1.2,
      saturation: 0.77,
      warmth: -0.12,
      tint: [-4, 0, 10],
      fade: 0.035,
      grain: 0.13,
      vignette: 0.35,
      glow: 0.025,
      shadowTone: [0, 4, 15],
      highlightTone: [8, 2, -4],
      splitTone: 0.28,
      seed: 41
    }
  },
  {
    id: "vintage",
    index: "06",
    name: "Vintage",
    note: "Sepia, dusty, analog",
    description: "A dusty analog grade with softened colour, lifted blacks and a fine layer of grain.",
    cues: ["vintage", "retro", "sepia", "analog", "analogue", "70s", "seventies", "kodachrome", "archive", "archival", "old", "antique", "dusty", "polaroid", "super 8", "vhs"],
    params: {
      brightness: 1.025,
      contrast: 0.86,
      saturation: 0.58,
      warmth: 0.34,
      tint: [21, 8, -16],
      fade: 0.27,
      grain: 0.32,
      vignette: 0.26,
      glow: 0.045,
      shadowTone: [12, 6, -10],
      highlightTone: [20, 12, -6],
      splitTone: 0.2,
      seed: 53
    }
  },
  {
    id: "soft",
    index: "07",
    name: "Soft",
    note: "Gentle, open, unhurried",
    description: "Low contrast and diffused highlight — a photograph spoken at a lower volume.",
    cues: ["soft", "gentle", "quiet", "tender", "calm", "minimal", "muted", "light", "unhurried", "peaceful", "serene", "subtle", "delicate", "still", "bare", "linen"],
    params: {
      brightness: 1.045,
      contrast: 0.9,
      saturation: 0.94,
      warmth: 0.18,
      tint: [3, 4, 0],
      fade: 0.07,
      grain: 0.04,
      vignette: 0.05,
      glow: 0.11,
      shadowTone: [2, 5, 10],
      highlightTone: [9, 5, 2],
      splitTone: 0.18,
      seed: 67
    }
  }
];

export const PROMPT_IDEAS = [
  "The last hour of summer — warm, golden and slightly out of focus.",
  "A quiet morning after rain, blue and unhurried.",
  "Like an old film still: distant, faded and a little romantic.",
  "A slow dance in a dim room, amber light and soft grain.",
  "Midnight in a city that never quite sleeps.",
  "Sun on linen, bare feet, nothing to prove.",
  "A memory that is more feeling than fact.",
  "Cool, weightless and almost out of reach."
];

const treatmentById = new Map(TREATMENTS.map((treatment) => [treatment.id, treatment]));

export function getTreatment(id) {
  return treatmentById.get(id) || null;
}

export function getTreatmentIndex(id) {
  const index = TREATMENTS.findIndex((treatment) => treatment.id === id);
  return index === -1 ? 0 : index;
}

/* A deterministic local reading used when Jev is not configured. It only ever
   returns one of the seven treatment ids above. */
export function inferTreatment(description) {
  const text = ` ${description.toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim()} `;
  const scores = TREATMENTS.map((treatment) => {
    let score = 0;
    for (const cue of treatment.cues) {
      if (cue.includes(" ")) {
        if (text.includes(` ${cue} `)) score += 2.4;
      } else {
        const matches = text.match(new RegExp(`(?:^|\\s)${escapeRegExp(cue)}(?:s|ed|ing)?(?:\\s|$)`, "g"));
        if (matches) score += matches.length;
      }
    }
    return { treatment, score };
  });

  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0].score > 0 ? scores[0].treatment : getTreatment("cinematic");
  const confidence = scores[0].score >= 2.4 ? "clear" : scores[0].score > 0 ? "gentle" : "instinctive";
  const rationale = confidence === "instinctive"
    ? "No single cue stood out, so the local map reached for a cinematic middle ground."
    : `Your words carry ${cueSummary(winner, text)} — the local map reads that as ${winner.name.toLowerCase()}.`;

  return {
    treatmentId: winner.id,
    confidence,
    rationale,
    source: "local"
  };
}

function cueSummary(treatment, text) {
  const found = treatment.cues.filter((cue) => text.includes(cue)).slice(0, 2);
  if (found.length === 0) return treatment.note.toLowerCase();
  if (found.length === 1) return `“${found[0]}”`;
  return `“${found[0]}” and “${found[1]}”`;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* --------------------------------------------------------------------------
   Canvas rendering
   -------------------------------------------------------------------------- */

export function createWorkingCanvas(image, maxDimension = 2200) {
  const ratio = Math.min(1, maxDimension / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  const width = Math.max(1, Math.round((image.naturalWidth || image.width) * ratio));
  const height = Math.max(1, Math.round((image.naturalHeight || image.height) * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#031716";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

export function applyTreatment(sourceCanvas, treatment, targetCanvas) {
  if (!sourceCanvas || !treatment) {
    throw new Error("A source image and treatment are required.");
  }

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const params = treatment.params;

  targetCanvas.width = width;
  targetCanvas.height = height;

  const context = targetCanvas.getContext("2d", { willReadFrequently: true });
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#031716";
  context.fillRect(0, 0, width, height);
  context.drawImage(sourceCanvas, 0, 0);

  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
  const tintR = params.tint[0] / 255;
  const tintG = params.tint[1] / 255;
  const tintB = params.tint[2] / 255;
  const shadowR = params.shadowTone[0] / 255;
  const shadowG = params.shadowTone[1] / 255;
  const shadowB = params.shadowTone[2] / 255;
  const highR = params.highlightTone[0] / 255;
  const highG = params.highlightTone[1] / 255;
  const highB = params.highlightTone[2] / 255;
  const fade = params.fade;
  const warmth = params.warmth;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    // Exposure and colour temperature.
    r *= params.brightness * (1 + warmth * 0.145);
    g *= params.brightness * (1 + warmth * 0.02);
    b *= params.brightness * (1 - warmth * 0.135);

    // Fine channel tint.
    r += tintR;
    g += tintG;
    b += tintB;

    // Contrast around middle grey.
    r = (r - 0.5) * params.contrast + 0.5;
    g = (g - 0.5) * params.contrast + 0.5;
    b = (b - 0.5) * params.contrast + 0.5;

    // Saturation around perceptual luma.
    const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
    r = luma + (r - luma) * params.saturation;
    g = luma + (g - luma) * params.saturation;
    b = luma + (b - luma) * params.saturation;

    // Split-toning: cool the shadows, warm the highlights.
    const clampedLuma = luma < 0 ? 0 : luma > 1 ? 1 : luma;
    const shadowWeight = (1 - clampedLuma) * (1 - clampedLuma) * params.splitTone;
    const highlightWeight = clampedLuma * clampedLuma * params.splitTone;
    r += shadowR * shadowWeight + highR * highlightWeight;
    g += shadowG * shadowWeight + highG * highlightWeight;
    b += shadowB * shadowWeight + highB * highlightWeight;

    // Fade / lifted blacks.
    if (fade > 0) {
      r = r * (1 - fade * 0.38) + fade * 0.12;
      g = g * (1 - fade * 0.38) + fade * 0.12;
      b = b * (1 - fade * 0.38) + fade * 0.12;
    }

    data[i] = clampByte(r * 255);
    data[i + 1] = clampByte(g * 255);
    data[i + 2] = clampByte(b * 255);
  }

  context.putImageData(imageData, 0, 0);

  // Diffusion / halation. Browser-supported canvas filters keep this soft
  // without a second full-resolution image library.
  if (params.glow > 0.01) {
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = width;
    glowCanvas.height = height;
    const glowContext = glowCanvas.getContext("2d");
    if ("filter" in glowContext) {
      const blur = Math.max(3, Math.round(Math.min(width, height) * 0.009));
      glowContext.filter = `blur(${blur}px)`;
      glowContext.drawImage(targetCanvas, 0, 0);
      context.save();
      context.globalCompositeOperation = "screen";
      context.globalAlpha = params.glow;
      context.drawImage(glowCanvas, 0, 0);
      context.restore();
    }
  }

  // Vignette and grain are added after the glow so the texture never gets
  // blurred into the highlights.
  if (params.vignette > 0.01 || params.grain > 0.01) {
    const finished = context.getImageData(0, 0, width, height);
    const pixels = finished.data;
    const halfWidth = Math.max(1, width - 1);
    const halfHeight = Math.max(1, height - 1);
    const grainAmount = params.grain * 34;
    const vignetteAmount = params.vignette * 0.58;
    const seed = params.seed || 1;

    for (let y = 0; y < height; y++) {
      const ny = (y / halfHeight - 0.5) * 2;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const nx = (x / halfWidth - 0.5) * 2;
        const distance = Math.sqrt(nx * nx * 0.82 + ny * ny * 0.82);
        const falloff = smoothstep(0.34, 1.08, distance);
        const vignette = 1 - falloff * vignetteAmount;

        let r = pixels[i] * vignette;
        let g = pixels[i + 1] * vignette;
        let b = pixels[i + 2] * vignette;

        if (grainAmount > 0) {
          const noise = signedNoise(x, y, seed);
          const luma = (pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722) / 255;
          const texture = noise * grainAmount * (0.66 + (1 - luma) * 0.5);
          r += texture;
          g += texture;
          b += texture;
        }

        pixels[i] = clampByte(r);
        pixels[i + 1] = clampByte(g);
        pixels[i + 2] = clampByte(b);
      }
    }

    context.putImageData(finished, 0, 0);
  }

  return targetCanvas;
}

function smoothstep(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function clampByte(value) {
  return value < 0 ? 0 : value > 255 ? 255 : value | 0;
}

function signedNoise(x, y, seed) {
  let hash = Math.imul(x + seed * 719, 374761393) + Math.imul(y + seed * 283, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;
  return ((hash >>> 0) / 4294967295) * 2 - 1;
}
