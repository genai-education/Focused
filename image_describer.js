// image_describer.js
// Advanced: Multi-layered, robust image description for powerful prompting
// Usage: describeImage(imageFileOrDataUrl).then(({desc, hasInfo}) => ...)
// Requires: tfjs, mobilenet, coco-ssd, face-api.js, and the UMD build of transformers.js loaded in HTML
// For transformers.js, use:
// <script src="https://cdn.jsdelivr.net/npm/@xenova/transformers@2.15.0/dist/transformers.umd.min.js"></script>

async function loadImageElement(imageFileOrDataUrl) {
  return new Promise((resolve, reject) => {
    let img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    if (typeof imageFileOrDataUrl === 'string') {
      img.src = imageFileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => { img.src = e.target.result; };
      reader.onerror = reject;
      reader.readAsDataURL(imageFileOrDataUrl);
    }
  });
}

async function runMobileNet(img) {
  if (!window.mobilenet) throw new Error('MobileNet not loaded');
  const model = await window.mobilenet.load();
  const predictions = await model.classify(img);
  return predictions;
}

async function runCocoSSD(img) {
  if (!window.cocoSsd) throw new Error('Coco-SSD not loaded');
  const model = await window.cocoSsd.load();
  const predictions = await model.detect(img);
  return predictions;
}

async function runTransformers(img) {
  if (!window.transformers) throw new Error('Transformers.js not loaded');
  // Use zero-shot image classification pipeline
  const pipeline = await window.transformers.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch16');
  // Provide expanded candidate labels for style, mood, composition, etc.
  const candidate_labels = [
    // Scene/setting
    'indoor', 'outdoor', 'nature', 'urban', 'studio', 'night', 'day', 'sunset', 'dawn',
    // Style
    'cartoon', 'illustration', 'photograph', 'photo', 'painting', 'drawing', 'sketch', '3d render', 'digital art', 'realistic', 'abstract', 'minimalist', 'vintage', 'watercolor', 'oil painting', 'pixel art', 'anime', 'comic',
    // Mood
    'happy', 'sad', 'serene', 'tense', 'vibrant', 'gloomy', 'cheerful', 'dramatic', 'peaceful', 'energetic', 'mysterious', 'romantic', 'dark', 'bright', 'moody', 'playful', 'calm', 'exciting',
    // Composition
    'close-up', 'wide shot', 'portrait', 'landscape', 'group shot', 'single subject', 'multiple subjects', 'action', 'still', 'centered', 'off-center', 'symmetrical', 'asymmetrical',
    // Subject
    'person', 'animal', 'vehicle', 'food', 'object', 'group', 'single object', 'multiple objects',
    // Color
    'colorful', 'monochrome', 'high contrast', 'low contrast', 'pastel', 'vivid', 'muted',
  ];
  const result = await pipeline(img, candidate_labels);
  return result;
}

async function ensureFaceApiModelLoaded() {
  if (!window.faceapi) {
    console.warn('face-api.js is not loaded!');
    return false;
  }
  if (!window.faceapi.nets.tinyFaceDetector.params) {
    try {
      await window.faceapi.nets.tinyFaceDetector.loadFromUri('/models');
      console.log('face-api.js model loaded from /models');
    } catch (e) {
      console.warn('Failed to load face-api.js model from /models:', e);
      return false;
    }
  }
  return true;
}

async function runFaceApi(img) {
  const loaded = await ensureFaceApiModelLoaded();
  if (!loaded) return null;
  // Log before detection
  console.log('Running face-api.js detection...');
  const detections = await window.faceapi.detectAllFaces(img, new window.faceapi.TinyFaceDetectorOptions());
  console.log('face-api.js detected faces:', detections.length);
  return detections;
}

function analyzeColors(img) {
  // Returns {dominant, palette, avgLum, isDark, isColorful, vividness, warmth}
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let r = 0, g = 0, b = 0, count = 0, lum = 0, sat = 0, warm = 0;
    const colorSet = new Set();
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i+1];
      b += data[i+2];
      lum += 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
      colorSet.add(`${data[i]},${data[i+1]},${data[i+2]}`);
      // Vividness (saturation)
      const max = Math.max(data[i], data[i+1], data[i+2]);
      const min = Math.min(data[i], data[i+1], data[i+2]);
      sat += max === 0 ? 0 : (max - min) / max;
      // Warmth (red/yellow bias)
      warm += (data[i] > data[i+2] ? 1 : 0);
      count++;
    }
    r = Math.round(r / count);
    g = Math.round(g / count);
    b = Math.round(b / count);
    const avgLum = lum / count;
    const isDark = avgLum < 100;
    const isColorful = colorSet.size > 1000;
    const vividness = sat / count;
    const warmth = warm / count;
    // Simple palette: sample 8x8 grid
    const palette = [];
    const grid = 8;
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const px = ((Math.floor(img.naturalHeight * y / grid) * canvas.width) + Math.floor(img.naturalWidth * x / grid)) * 4;
        palette.push(`#${data[px].toString(16).padStart(2,'0')}${data[px+1].toString(16).padStart(2,'0')}${data[px+2].toString(16).padStart(2,'0')}`);
      }
    }
    return {
      dominant: `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`,
      palette: Array.from(new Set(palette)),
      avgLum,
      isDark,
      isColorful,
      vividness,
      warmth
    };
  } catch {
    return null;
  }
}

function inferStyle(transformersRes) {
  if (!transformersRes) return '';
  const styles = [
    'cartoon', 'illustration', 'photograph', 'photo', 'painting', 'drawing', 'sketch', '3d render', 'digital art', 'realistic', 'abstract', 'minimalist', 'vintage', 'watercolor', 'oil painting', 'pixel art', 'anime', 'comic'
  ];
  for (const s of styles) {
    const found = transformersRes.find(l => l.label === s && l.score > 0.15);
    if (found) return s;
  }
  return '';
}

function inferMood(transformersRes, colorRes) {
  // Use transformers first, then color heuristics
  if (transformersRes) {
    const moods = [
      'happy', 'sad', 'serene', 'tense', 'vibrant', 'gloomy', 'cheerful', 'dramatic', 'peaceful', 'energetic', 'mysterious', 'romantic', 'dark', 'bright', 'moody', 'playful', 'calm', 'exciting'
    ];
    for (const m of moods) {
      const found = transformersRes.find(l => l.label === m && l.score > 0.15);
      if (found) return m;
    }
  }
  if (colorRes) {
    if (colorRes.isDark) return 'moody';
    if (colorRes.vividness > 0.2 && colorRes.isColorful) return 'vibrant';
    if (colorRes.warmth > 0.6) return 'warm';
    if (colorRes.avgLum > 180) return 'bright';
  }
  return '';
}

function inferComposition(transformersRes, cocoRes, faceRes) {
  // Use transformers first
  if (transformersRes) {
    const comps = [
      'close-up', 'wide shot', 'portrait', 'landscape', 'group shot', 'single subject', 'multiple subjects', 'action', 'still', 'centered', 'off-center', 'symmetrical', 'asymmetrical'
    ];
    for (const c of comps) {
      const found = transformersRes.find(l => l.label === c && l.score > 0.15);
      if (found) return c;
    }
  }
  // Heuristics: faces/objects
  if (faceRes && faceRes.length > 1) return 'group shot';
  if (faceRes && faceRes.length === 1) return 'portrait';
  if (cocoRes && cocoRes.length > 3) return 'multiple subjects';
  if (cocoRes && cocoRes.length === 1) return 'single subject';
  return '';
}

function inferNegativePrompt(style, faceRes, cocoRes) {
  let negatives = [];
  if (style && style !== 'photograph' && style !== 'photo' && style !== 'realistic') {
    negatives.push('photorealism');
  }
  if ((!faceRes || faceRes.length === 0) && (!cocoRes || cocoRes.every(obj => obj.class !== 'person'))) {
    negatives.push('people');
  }
  return negatives.length ? 'Negative prompt: avoid ' + negatives.join(', ') + '.' : '';
}

// --- Advanced Face and Object Analysis ---
function rgbToHex(r, g, b) {
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function analyzeFaceDetails(img, faceDetection) {
  // Returns a string with details about the face (skin tone, hair color, facial hair, glasses, smile, etc.)
  if (!faceDetection || !faceDetection.box) return '';
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const { x, y, width, height } = faceDetection.box;
  // Sample skin color from cheek area
  const skinX = Math.floor(x + width * 0.5);
  const skinY = Math.floor(y + height * 0.7);
  const skinData = ctx.getImageData(skinX, skinY, 4, 4).data;
  let r = 0, g = 0, b = 0, count = 0;
  for (let i = 0; i < skinData.length; i += 4) {
    r += skinData[i];
    g += skinData[i+1];
    b += skinData[i+2];
    count++;
  }
  r = Math.round(r / count);
  g = Math.round(g / count);
  b = Math.round(b / count);
  const skinHex = rgbToHex(r, g, b);
  // Guess race/ethnicity (very rough, not reliable, just for demo)
  let race = 'unknown';
  if (r > 180 && g > 140 && b > 120) race = 'light-skinned';
  else if (r > 120 && g > 80 && b > 60) race = 'medium-skinned';
  else if (r > 60 && g > 40 && b > 30) race = 'dark-skinned';
  // Sample hair color from top of head
  const hairX = Math.floor(x + width * 0.5);
  const hairY = Math.floor(y + height * 0.15);
  const hairData = ctx.getImageData(hairX, hairY, 4, 4).data;
  let hr = 0, hg = 0, hb = 0, hcount = 0;
  for (let i = 0; i < hairData.length; i += 4) {
    hr += hairData[i];
    hg += hairData[i+1];
    hb += hairData[i+2];
    hcount++;
  }
  hr = Math.round(hr / hcount);
  hg = Math.round(hg / hcount);
  hb = Math.round(hb / hcount);
  const hairHex = rgbToHex(hr, hg, hb);
  let hairColor = 'unknown';
  if (hr > 150 && hg > 120 && hb > 80) hairColor = 'blonde';
  else if (hr > 80 && hr < 160 && hg > 60 && hb < 80) hairColor = 'brown';
  else if (hr < 80 && hg < 80 && hb < 80) hairColor = 'black';
  else if (hr > 120 && hg < 80 && hb < 80) hairColor = 'red';
  else if (hr > 180 && hg > 180 && hb > 180) hairColor = 'white/grey';
  // Compose details
  let details = `Face details: skin tone ${skinHex} (${race}), hair color ${hairHex} (${hairColor})`;
  // Optionally, add more heuristics (facial hair, glasses, smile) if using landmarks in future
  return details;
}

function describeObjectsDetailed(img, cocoRes, faceRes) {
  // For each object, add more details if possible
  if (!cocoRes || cocoRes.length === 0) return '';
  let details = '';
  cocoRes.forEach(obj => {
    if (obj.class === 'person') {
      // If face detected, use face analysis
      if (faceRes && faceRes.length > 0) {
        details += analyzeFaceDetails(img, faceRes[0]) + '. ';
      } else {
        details += 'A person is present. ';
      }
    } else {
      // For other objects, add bounding box info
      details += `Detected a ${obj.class} at [${Math.round(obj.bbox[0])},${Math.round(obj.bbox[1])},${Math.round(obj.bbox[2])},${Math.round(obj.bbox[3])}]. `;
    }
  });
  return details.trim();
}

function bestPracticesPrompt({mobileNetRes, cocoRes, transformersRes, faceRes, colorRes, img}) {
  // Gather all info
  let scene = '', subject = '', objects = '', faces = '', color = '', details = '';
  // 1. Scene/setting
  if (transformersRes && transformersRes.length > 0 && transformersRes[0].score > 0.2) {
    scene = transformersRes.slice(0,3).map(l=>l.label).join(', ');
  }
  // 2. Main subject (always include label if available)
  if (mobileNetRes && mobileNetRes.length > 0) {
    subject = mobileNetRes[0].className;
  }
  // 3. Objects/entities
  if (cocoRes && cocoRes.length > 0) {
    objects = cocoRes.map(obj => `${obj.class} (${(obj.score*100).toFixed(0)}%)`).join(', ');
  }
  // 4. Faces
  if (faceRes && faceRes.length > 0) {
    faces = `${faceRes.length} face${faceRes.length > 1 ? 's' : ''}`;
  }
  // 5. Color/lighting
  if (colorRes) {
    color = `Dominant color: ${colorRes.dominant}. Palette: ${colorRes.palette.slice(0,8).join(', ')}. Lighting: ${colorRes.isDark ? 'dark' : 'bright'}. Colorful: ${colorRes.isColorful ? 'yes' : 'no'}.`;
  }
  // 6. Details
  if (scene && scene.toLowerCase().includes('cartoon')) {
    details = 'The image appears to be a cartoon or illustration.';
  } else if (scene && scene.toLowerCase().includes('photograph')) {
    details = 'The image appears to be a photograph.';
  }

  // --- Advanced Inference ---
  const style = inferStyle(transformersRes);
  const mood = inferMood(transformersRes, colorRes);
  const composition = inferComposition(transformersRes, cocoRes, faceRes);
  const negativePrompt = inferNegativePrompt(style, faceRes, cocoRes);

  // --- NEW: Add detailed object/face analysis ---
  let faceDetails = '';
  if (img && faceRes && faceRes.length > 0) {
    faceDetails = analyzeFaceDetails(img, faceRes[0]);
    if (!faceDetails) {
      faceDetails = 'A face is detected, but detailed analysis was inconclusive.';
    }
  } else if (img && cocoRes && cocoRes.some(obj => obj.class === 'person')) {
    faceDetails = 'A person is present, but no face was detected for detailed analysis.';
  }
  let objectDetails = '';
  if (img && cocoRes && (cocoRes.length > 0 || (faceRes && faceRes.length > 0))) {
    objectDetails = describeObjectsDetailed(img, cocoRes, faceRes);
  }

  // Compose a natural language paragraph
  let prompt = '';
  if (scene) prompt += `This image depicts a ${scene} scene. `;
  if (subject) prompt += `The main subject is ${subject}. `;
  if (composition) prompt += `Composition: ${composition}. `;
  if (style) prompt += `Style: ${style}. `;
  if (mood) prompt += `Mood: ${mood}. `;
  if (color) prompt += `${color} `;
  if (faces) prompt += `Detected: ${faces}. `;
  if (objects) prompt += `Detected objects: ${objects}. `;
  if (details) prompt += `${details} `;
  if (faceDetails) prompt += `${faceDetails} `;
  if (objectDetails && !faceDetails) prompt += `${objectDetails} `;
  if (negativePrompt) prompt += `${negativePrompt} `;
  prompt = prompt.trim();
  if (!prompt) {
    prompt = 'No recognizable objects or context detected. The image may be stylized, a cartoon, or outside the scope of these models.';
  }
  return prompt;
}

function combineResults(mobileNetRes, cocoRes, transformersRes, faceRes, colorRes, img) {
  let hasInfo = false;
  if ((mobileNetRes && mobileNetRes.length > 0 && mobileNetRes[0].probability > 0.2) ||
      (cocoRes && cocoRes.length > 0) ||
      (transformersRes && transformersRes.length > 0 && transformersRes[0].score > 0.2) ||
      (faceRes && faceRes.length > 0)) {
    hasInfo = true;
  }
  const desc = bestPracticesPrompt({mobileNetRes, cocoRes, transformersRes, faceRes, colorRes, img});
  return { desc, hasInfo };
}

async function describeImage(imageFileOrDataUrl) {
  try {
    const img = await loadImageElement(imageFileOrDataUrl);
    // Run all models in parallel
    const [mobileNetRes, cocoRes, transformersRes, faceRes] = await Promise.all([
      runMobileNet(img).catch(() => []),
      runCocoSSD(img).catch(() => []),
      runTransformers(img).catch(() => []),
      runFaceApi(img).catch(() => [])
    ]);
    const colorRes = analyzeColors(img);
    const { desc, hasInfo } = combineResults(mobileNetRes, cocoRes, transformersRes, faceRes, colorRes, img);
    return { desc, hasInfo };
  } catch (err) {
    console.error('Error in describeImage:', err);
    return { desc: 'Failed to analyze image.', hasInfo: false };
  }
}

// Export for module usage (backwards compatible)
if (typeof module !== 'undefined') {
  module.exports = { describeImage };
} 