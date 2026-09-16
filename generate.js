module.exports = async function handler(req, res) {
  // セキュリティヘッダーの設定
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { prompt } = req.body || {};
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return res.status(200).json({
      candidates: [{
        content: {
          parts: [{ text: '【要約】\nAPIキーがVercelに設定されていません。\n\n【本文】\nVercelのEnvironment Variablesで GEMINI_API_KEY を登録してください。' }]
        }
      }]
    });
  }

  // 入力文字列の簡易検証
  if (typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Invalid input format' });
  }

  const models = [
    'gemini-3.6-flash',
    'gemini-3.5-flash'
  ];

  let lastErrorDetail = '';

  for (const modelName of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt || 'Hello' }] }]
        })
      });

      const contentType = response.headers.get('content-type') || '';
      
      if (!contentType.includes('application/json')) {
        const textError = await response.text();
        lastErrorDetail = `[${modelName}] Status: ${response.status} - ${textError}`;
        continue;
      }

      const data = await response.json();

      if (response.ok && data.candidates && data.candidates.length > 0) {
        return res.status(200).json(data);
      }

      lastErrorDetail = `[${modelName}] Status: ${response.status} - ${JSON.stringify(data)}`;

    } catch (error) {
      lastErrorDetail = `[${modelName}] Exception: ${error.message}`;
    }
  }

  return res.status(200).json({
    candidates: [{
      content: {
        parts: [{ text: `【要約】\n指定されたモデル（3.6-flash / 3.5-flash）で制限またはエラーが発生しました。\n\n【本文】\n${lastErrorDetail}` }]
      }
    }]
  });
};
