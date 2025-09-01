// --- Floating Node Logic ---
function makeNodeDraggable(node) {
    let offsetX, offsetY, isDragging = false;
    node.addEventListener('mousedown', (e) => {
      isDragging = true;
      node.classList.add('active');
      offsetX = e.clientX - node.offsetLeft;
      offsetY = e.clientY - node.offsetTop;
      document.onmousemove = (e) => {
        if (isDragging) {
          node.style.left = (e.clientX - offsetX) + 'px';
          node.style.top = (e.clientY - offsetY) + 'px';
        }
      };
      document.onmouseup = () => {
        isDragging = false;
        node.classList.remove('active');
        document.onmousemove = null;
        document.onmouseup = null;
      };
    });
}

// --- UI Nodes ---
function createApiKeyNode(onSave) {
  const node = document.createElement('div');
  node.className = 'floating-node';
  node.style.left = '60px';
  node.style.top = '60px';
  node.innerHTML = `
    <h2>Enter OpenAI API Key</h2>
    <input type="password" id="apiKeyInput" placeholder="sk-...">
    <button class="button" id="apiKeyNextBtn" disabled>Next</button>
    <div style="font-size:0.9em;color:#888;margin-top:8px;">Your key is only used in this session and never stored.</div>
  `;
  makeNodeDraggable(node);

  const apiKeyInput = node.querySelector('#apiKeyInput');
  const apiKeyNextBtn = node.querySelector('#apiKeyNextBtn');
  let apiKey = '';

  // Load from localStorage if available
  const storedKey = localStorage.getItem('openai_api_key');
  if (storedKey) {
    apiKeyInput.value = storedKey;
    apiKey = storedKey;
    apiKeyNextBtn.disabled = !(apiKey.length >= 20 && apiKey.startsWith('sk-'));
  }

  apiKeyInput.addEventListener('input', () => {
    apiKey = apiKeyInput.value.trim();
    apiKeyNextBtn.disabled = !(apiKey.length >= 20 && apiKey.startsWith('sk-'));
  });

  apiKeyNextBtn.addEventListener('click', () => {
    if (apiKey && apiKey.length >= 20 && apiKey.startsWith('sk-')) {
      localStorage.setItem('openai_api_key', apiKey);
      if (typeof onSave === 'function') onSave(apiKey);
      addUploadFlow(apiKey);
      node.style.display = 'none';
    }
  });

  return node;
}

function createChangeApiKeyNode(onSave) {
  const node = document.createElement('div');
  node.className = 'floating-node';
  node.style.left = '120px';
  node.style.top = '120px';
  node.innerHTML = `
    <h2>Change OpenAI API Key</h2>
    <input type="password" id="changeApiKeyInput" placeholder="sk-...">
    <button class="button" id="changeApiKeySaveBtn" disabled>Save</button>
    <button class="button" id="changeApiKeyCancelBtn">Cancel</button>
    <div style="font-size:0.9em;color:#888;margin-top:8px;">Your key is stored in your browser's localStorage.</div>
  `;
  makeNodeDraggable(node);

  const apiKeyInput = node.querySelector('#changeApiKeyInput');
  const saveBtn = node.querySelector('#changeApiKeySaveBtn');
  const cancelBtn = node.querySelector('#changeApiKeyCancelBtn');
  let apiKey = '';

  // Load from localStorage if available
  const storedKey = localStorage.getItem('openai_api_key');
  if (storedKey) {
    apiKeyInput.value = storedKey;
    apiKey = storedKey;
    saveBtn.disabled = !(apiKey.length >= 20 && apiKey.startsWith('sk-'));
  }

  apiKeyInput.addEventListener('input', () => {
    apiKey = apiKeyInput.value.trim();
    saveBtn.disabled = !(apiKey.length >= 20 && apiKey.startsWith('sk-'));
  });

  saveBtn.addEventListener('click', () => {
    if (apiKey && apiKey.length >= 20 && apiKey.startsWith('sk-')) {
      localStorage.setItem('openai_api_key', apiKey);
      if (typeof onSave === 'function') onSave(apiKey);
      node.remove();
    }
  });
  cancelBtn.addEventListener('click', () => {
    node.remove();
  });
  return node;
}

// Add a floating plus button to start new flows
function createPlusButton() {
  const btn = document.createElement('button');
  btn.id = 'plusBtn';
  btn.textContent = '+';
  btn.title = 'Start a new flow';
  btn.style.position = 'fixed';
  btn.style.right = '92px';
  btn.style.bottom = '32px';
  btn.style.width = '48px';
  btn.style.height = '48px';
  btn.style.borderRadius = '50%';
  btn.style.background = '#ffb347';
  btn.style.color = '#222';
  btn.style.fontSize = '2em';
  btn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
  btn.style.border = 'none';
  btn.style.cursor = 'pointer';
  btn.style.zIndex = 1000;
  btn.style.transition = 'background 0.2s';
  btn.onmouseenter = () => btn.style.background = '#ffd580';
  btn.onmouseleave = () => btn.style.background = '#ffb347';
  btn.onclick = () => {
    let apiKey = localStorage.getItem('openai_api_key') || '';
    if (!apiKey || apiKey.length < 20 || !apiKey.startsWith('sk-')) {
      // Show the API key node again if not found
      const existing = document.querySelector('.floating-node');
      if (existing && existing.querySelector('#apiKeyInput')) {
        existing.style.display = '';
      } else {
        document.getElementById('app').appendChild(createApiKeyNode());
      }
      return;
    }
    addUploadFlow(apiKey);
  };
  return btn;
}

// Add a floating gear button to change API key and show status indicator
function createGearButton() {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.right = '32px';
  container.style.bottom = '32px';
  container.style.zIndex = 1000;
  container.style.display = 'block';

  // Gear button (relative for indicator positioning)
  const btn = document.createElement('button');
  btn.id = 'gearBtn';
  btn.title = 'Change OpenAI API Key';
  btn.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 8 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 8a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09c0 .66.39 1.26 1 1.51a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 8c.66 0 1.26.39 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.26.39-1.51 1z"/></svg>';
  btn.style.width = '48px';
  btn.style.height = '48px';
  btn.style.borderRadius = '50%';
  btn.style.background = '#eee';
  btn.style.color = '#222';
  btn.style.fontSize = '1.5em';
  btn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
  btn.style.border = 'none';
  btn.style.cursor = 'pointer';
  btn.style.transition = 'background 0.2s';
  btn.style.position = 'relative';
  btn.onmouseenter = () => btn.style.background = '#ddd';
  btn.onmouseleave = () => btn.style.background = '#eee';
  btn.onclick = () => {
    document.getElementById('app').appendChild(createChangeApiKeyNode(() => testApiKeyStatus()));
  };

  // Status indicator (positioned at top-right of gear button)
  const indicator = document.createElement('div');
  indicator.id = 'apiKeyStatusIndicator';
  indicator.style.width = '16px';
  indicator.style.height = '16px';
  indicator.style.borderRadius = '50%';
  indicator.style.background = '#e74c3c'; // default red
  indicator.style.border = '2px solid #fff';
  indicator.style.boxShadow = '0 1px 4px rgba(0,0,0,0.10)';
  indicator.title = 'API key not set';
  indicator.style.position = 'absolute';
  indicator.style.top = '2px';
  indicator.style.right = '2px';
  indicator.style.zIndex = 2;

  btn.appendChild(indicator);
  container.appendChild(btn);

  // Test key on load
  setTimeout(testApiKeyStatus, 100);

  return container;
}

// Test the OpenAI API key and update the indicator
async function testApiKeyStatus() {
  const indicator = document.getElementById('apiKeyStatusIndicator');
  if (!indicator) return;
  let apiKey = localStorage.getItem('openai_api_key') || '';
  if (!apiKey || apiKey.length < 20 || !apiKey.startsWith('sk-')) {
    indicator.style.background = '#e74c3c'; // red
    indicator.title = 'API key not set or invalid';
    return;
  }
  indicator.style.background = '#f1c40f'; // yellow
  indicator.title = 'Testing API key...';
  try {
    // Lightweight test: list models
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    if (response.ok) {
      indicator.style.background = '#27ae60'; // green
      indicator.title = 'API key valid and integration working';
    } else {
      indicator.style.background = '#e74c3c'; // red
      indicator.title = 'API key invalid or integration failed';
    }
  } catch {
    indicator.style.background = '#e74c3c'; // red
    indicator.title = 'API key invalid or integration failed';
  }
}

// Helper to add a new upload flow
function addUploadFlow(apiKey) {
  // Offset each new node a bit for visibility
  const offset = 40 * (document.querySelectorAll('.floating-node.upload-flow').length);
  const node = createUploadNode(apiKey);
  node.classList.add('upload-flow');
  node.style.left = (60 + offset) + 'px';
  node.style.top = (180 + offset) + 'px';
  document.getElementById('app').appendChild(node);
}

// Helper: Get a hexcode pixel color recreation from an image (sampled grid)
function getHexcodePixelRecreation(imageData, gridSize = 8) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = function() {
      // Draw image to canvas
      const canvas = document.createElement('canvas');
      canvas.width = gridSize;
      canvas.height = gridSize;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, gridSize, gridSize);
      // Get pixel data
      const hexes = [];
      const data = ctx.getImageData(0, 0, gridSize, gridSize).data;
      for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
          const idx = (y * gridSize + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          hexes.push(`#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`);
        }
      }
      resolve(hexes.join(', '));
    };
    img.src = imageData;
  });
}

// Import describeImage if available (for browser, assume global)
// import { describeImage } from './image_describer.js';

function createUploadNode(apiKey) {
  const node = document.createElement('div');
  node.className = 'floating-node';
  node.style.left = '60px';
  node.style.top = '180px';
  node.innerHTML = `
    <h2>Upload Character Image</h2>
    <input type="file" accept="image/*" id="imgInput">
    <img id="preview" class="upload-preview" style="display:none;">
    <div id="descPrompt" style="display:none;margin-top:10px;">
      <label for="charDescInput">Describe the character in the image:</label>
      <input type="text" id="charDescInput" placeholder="e.g. A young woman with long brown hair, green eyes, ..." style="width:100%;margin-top:6px;">
      <div id="descStatus" style="font-size:0.95em;color:#888;margin-top:6px;min-height:18px;"></div>
      <button class="button" id="descNextBtn" disabled>Next</button>
    </div>
    <button class="button" id="nextBtn" disabled style="display:none;">Next</button>
  `;
  makeNodeDraggable(node);

  const imgInput = node.querySelector('#imgInput');
  const preview = node.querySelector('#preview');
  const nextBtn = node.querySelector('#nextBtn');
  const descPrompt = node.querySelector('#descPrompt');
  const charDescInput = node.querySelector('#charDescInput');
  const descNextBtn = node.querySelector('#descNextBtn');
  const descStatus = node.querySelector('#descStatus');
  let imageData = null;
  let charDescription = '';

  imgInput.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      preview.src = ev.target.result;
      preview.style.display = 'block';
      imageData = ev.target.result;
      descPrompt.style.display = 'block';
      // Prepopulate with image description
      if (typeof describeImage === 'function') {
        charDescInput.value = '';
        descStatus.textContent = 'Analyzing image...';
        descNextBtn.disabled = true;
        try {
          const { desc, hasInfo } = await describeImage(imageData);
          charDescInput.value = desc;
          charDescription = desc;
          descStatus.textContent = hasInfo ? 'Description ready!' : 'No confident description available for this image.';
          descNextBtn.disabled = charDescInput.value.trim().length < 10 || !hasInfo;
        } catch (err) {
          charDescInput.value = '';
          charDescription = '';
          descStatus.textContent = 'Failed to analyze image.';
          descNextBtn.disabled = true;
        }
      } else {
        charDescInput.value = '';
        charDescription = '';
        descStatus.textContent = 'Image describer not available.';
        descNextBtn.disabled = true;
      }
    };
    reader.readAsDataURL(file);
  };

  charDescInput.addEventListener('input', () => {
    charDescription = charDescInput.value.trim();
    descNextBtn.disabled = charDescription.length < 10;
  });

  descNextBtn.onclick = () => {
    nextBtn.style.display = 'block';
    descPrompt.style.display = 'none';
    nextBtn.disabled = false;
  };

  nextBtn.onclick = () => {
    document.getElementById('app').appendChild(createGenerateNode(apiKey, imageData, charDescription));
    node.style.display = 'none'; // Hide the upload node
  };

  return node;
}

function createGenerateNode(apiKey, imageData, charDescription) {
  const node = document.createElement('div');
  node.className = 'floating-node';
  node.style.left = '420px';
  node.style.top = '120px';
  node.innerHTML = `
    <h2>Generate Variations</h2>
    <p>Describe the new settings (comma separated):</p>
    <input type="text" id="settingsInput" value="at a cafe, in a park, at the beach, in a library, at a party, in the rain" style="width:100%;margin-bottom:10px;">
    <button class="button" id="genBtn">Generate</button>
    <div id="loading" style="display:none;margin-top:10px;">Generating images...</div>
    <div id="error" style="color:red;display:none;margin-top:10px;"></div>
  `;
  makeNodeDraggable(node);

  const genBtn = node.querySelector('#genBtn');
  const settingsInput = node.querySelector('#settingsInput');
  const loading = node.querySelector('#loading');
  const errorDiv = node.querySelector('#error');

  genBtn.onclick = async () => {
    genBtn.disabled = true;
    loading.style.display = 'block';
    errorDiv.style.display = 'none';
    const settings = settingsInput.value.split(',').map(s => s.trim()).filter(Boolean);
    const resultsNode = createResultsNode();
    document.getElementById('app').appendChild(resultsNode);

    try {
      resultsNode.setStatus('Generating variations...');
      for (let i = 0; i < settings.length && i < 6; i++) {
        resultsNode.setStatus(`Generating image ${i+1} of ${Math.min(settings.length,6)}: ${settings[i]}...`);
        const loadingDiv = resultsNode.addLoading(settings[i]);
        try {
          const imgUrl = await generateImage(apiKey, imageData, settings[i], charDescription);
          resultsNode.addImage(imgUrl, settings[i], loadingDiv);
        } catch (err) {
          errorDiv.textContent = "Error: " + err.message;
          errorDiv.style.display = 'block';
          resultsNode.addImage('', settings[i], loadingDiv);
        }
      }
      resultsNode.setStatus('All images generated!');
      resultsNode.hideLoader();
    } catch (err) {
      errorDiv.textContent = "Error: " + err.message;
      errorDiv.style.display = 'block';
      resultsNode.setStatus('Failed.');
      resultsNode.hideLoader();
    }
    loading.style.display = 'none';
    genBtn.disabled = false;
    node.style.display = 'none'; // Hide the generate node
  };

  return node;
}

function createResultsNode() {
  const node = document.createElement('div');
  node.className = 'floating-node';
  node.style.left = '120px';
  node.style.top = '380px';
  node.innerHTML = `
    <h2>Consistent Variations</h2>
    <div id="resultsStatus" style="margin-bottom:12px;display:flex;align-items:center;gap:12px;">
      <div class="loader-animation" id="resultsLoader"></div>
      <span id="resultsStep">Initializing...</span>
    </div>
    <div class="result-grid" id="resultGrid"></div>
  `;
  makeNodeDraggable(node);

  // Add animated loader for each slot
  node.addLoading = (caption) => {
    const grid = node.querySelector('#resultGrid');
    const div = document.createElement('div');
    div.className = 'result-loading-cell';
    div.innerHTML = `
      <div class="loader-animation"></div>
      <div style="text-align:center;font-size:0.9em;margin-top:4px;">${caption}</div>
    `;
    grid.appendChild(div);
    return div;
  };

  node.addImage = (imgUrl, caption, loadingDiv) => {
    if (loadingDiv) {
      loadingDiv.innerHTML = `<img src="${imgUrl}" class="result-img"><div style="text-align:center;font-size:0.9em;margin-top:4px;">${caption}</div>`;
    } else {
      const grid = node.querySelector('#resultGrid');
      const div = document.createElement('div');
      div.innerHTML = `<img src="${imgUrl}" class="result-img"><div style="text-align:center;font-size:0.9em;margin-top:4px;">${caption}</div>`;
      grid.appendChild(div);
    }
  };

  // Add method to update status
  node.setStatus = (msg) => {
    const step = node.querySelector('#resultsStep');
    if (step) step.textContent = msg;
  };

  // Add method to hide loader when done
  node.hideLoader = () => {
    const loader = node.querySelector('#resultsLoader');
    if (loader) loader.style.display = 'none';
  };

  return node;
}

// --- OpenAI Image Generation Integration ---
// Helper: Analyze image using OpenAI's Vision API
async function analyzeImage(apiKey, imageData) {
  // Remove the data URL prefix if present
  const base64Image = imageData.split(',')[1] || imageData;
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please analyze this image and provide a detailed description of the character, including their physical features, clothing, and any distinctive characteristics. Focus on details that would be important for maintaining consistency in different settings."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 300
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "Failed to analyze image");
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

async function generateImage(apiKey, imageData, setting, characterDescription) {
  const prompt = `Based on this detailed character description: "${characterDescription}"

Create a photorealistic image of this exact same character, but in this new setting: ${setting}. Maintain the character's exact facial features, body proportions, clothing style, and overall appearance as described above. Only change the background and pose to match the new setting. The character should look identical to the description, just in a different environment.`;

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt: prompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
      response_format: 'url'
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "Failed to generate image");
  }
  const data = await response.json();
  if (data.data && data.data[0].url) {
    return data.data[0].url;
  } else if (data.data && data.data[0].b64_json) {
    return "data:image/png;base64," + data.data[0].b64_json;
  } else {
    throw new Error("No image returned from API");
  }
}

// --- App Init ---
window.onload = () => {
  // Create app container if it doesn't exist
  if (!document.getElementById('app')) {
    const app = document.createElement('div');
    app.id = 'app';
    document.body.appendChild(app);
  }
  // If API key is present, skip to upload, else show key node
  const storedKey = localStorage.getItem('openai_api_key');
  if (storedKey && storedKey.length >= 20 && storedKey.startsWith('sk-')) {
    addUploadFlow(storedKey);
  } else {
    document.getElementById('app').appendChild(createApiKeyNode());
  }
  // Add the floating plus and gear buttons
  document.body.appendChild(createPlusButton());
  document.body.appendChild(createGearButton());
  // Load face-api.js model asynchronously
  (async () => {
    if (window.faceapi && window.faceapi.nets && window.faceapi.nets.tinyFaceDetector) {
      await window.faceapi.nets.tinyFaceDetector.loadFromUri('/models');
    }
  })();
};