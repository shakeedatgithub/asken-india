exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  try {
    const { prompt, images = [], json } = JSON.parse(event.body || '{}');
    if (typeof prompt !== 'string' || prompt.length > 3000 || images.length > 1) return { statusCode: 400, body: 'bad request' };
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const parts = [{ text: prompt }, ...images.map(d => ({ inline_data: { mime_type: 'image/jpeg', data: d } }))];
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: json ? { responseMimeType: 'application/json' } : {} })
    });
    const d = await r.json();
    const text = (d.candidates && d.candidates[0] && d.candidates[0].content.parts || []).map(p => p.text || '').join('');
    if (!text) return { statusCode: 502, body: 'empty' };
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) };
  } catch (e) { return { statusCode: 500, body: 'error' }; }
};
