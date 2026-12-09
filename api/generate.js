export const config = {
  maxDuration: 60
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt, codingMode } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    const API_KEY = process.env.GEMINI_API_KEY;
    if (!API_KEY) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in Vercel environment variables.'
      });
    }

    // ★ 最新モデルに変更
    const MODEL = 'gemini-3.6-flash';
    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: codingMode === true ? 16384 : 2048
      }
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API error:', response.status, errText);
      return res.status(response.status).json({
        error: `Gemini API error (${response.status})`,
        details: errText
      });
    }

    const data = await response.json();

    return res.status(200).json({
      candidates: data.candidates || [],
      text:
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        '（応答なし）'
    });

  } catch (error) {
    console.error('generate.js error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}
