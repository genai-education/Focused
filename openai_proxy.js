// openai_proxy.js
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increase if you expect large images

const OPENAI_API_KEY = process.env.OPENAI_API_KEY; // Store your key in an environment variable

app.post('/api/describe-image', async (req, res) => {
  try {
    const { imageDataUrl } = req.body;
    if (!imageDataUrl) return res.status(400).json({ error: 'Missing imageDataUrl' });

    const prompt = `Please analyze this image and provide a detailed description including:
1. The overall setting/background (indoor/outdoor, dominant colors, lighting)
2. Any main objects or entities present
3. If a person is present, describe their appearance
4. The spatial layout of elements
5. Any notable details or characteristics
Format the response as a natural, flowing paragraph.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageDataUrl } }
            ]
          }
        ],
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ error: err });
    }

    const data = await response.json();
    res.json({ description: data.choices[0].message.content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`OpenAI proxy server running on port ${PORT}`)); 