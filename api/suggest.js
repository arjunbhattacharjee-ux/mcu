// Longhand AI message suggestions — Vercel serverless function.
// The Llama API key stays server-side; it is never sent to the browser.
//
// Configure in Vercel → Project → Settings → Environment Variables:
//   LLAMA_API_KEY      (required) your API key
//   LLAMA_API_BASE_URL (required) OpenAI-compatible base URL of your provider,
//                      e.g. https://api.groq.com/openai/v1
//                           https://api.together.xyz/v1
//                           https://openrouter.ai/api/v1
//   LLAMA_MODEL        (optional) model id, e.g. llama-3.3-70b-versatile
//
// Until those are set this returns 501 and the webapp shows starter suggestions.

const LENGTHS = {
  short: '2 to 3 short lines, under 45 words',
  medium: '4 to 6 lines, 55 to 90 words',
  long: '7 to 9 lines, 100 to 140 words',
};

function clean(v, max) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const key = process.env.LLAMA_API_KEY;
  const base = (process.env.LLAMA_API_BASE_URL || '').replace(/\/+$/, '');
  const model = process.env.LLAMA_MODEL || 'llama-3.3-70b-versatile';
  if (!key || !base) {
    return res.status(501).json({ error: 'ai_not_configured' });
  }

  const body = req.body || {};
  const occasion = clean(body.occasion, 60) || 'greeting card';
  const recipient = clean(body.recipient, 40);
  const sender = clean(body.sender, 40);
  const tone = clean(body.tone, 30) || 'warm';
  const keywords = clean(body.keywords, 160);
  const length = LENGTHS[body.length] ? body.length : 'medium';

  const prompt = [
    `Write 3 different greeting-card messages in English for this occasion: ${occasion}.`,
    recipient ? `The card is for: ${recipient}.` : '',
    sender ? `It will be signed by: ${sender} (do not add the signature yourself).` : '',
    `Tone: ${tone}. Length of each message: ${LENGTHS[length]}.`,
    keywords ? `Naturally mention: ${keywords}.` : '',
    'Write like a real person writing by hand: warm, specific, no clichés stacked on clichés,',
    'no placeholders like [Name], no emojis, no greeting line like "Dear ..." (the app adds that),',
    'and no sign-off line. Each message may use line breaks.',
    'Reply with ONLY a JSON array of 3 strings, e.g. ["message one", "message two", "message three"].',
  ].filter(Boolean).join('\n');

  let upstream;
  try {
    upstream = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.85,
        max_tokens: 700,
        messages: [
          { role: 'system', content: 'You write short, heartfelt greeting-card messages. You always reply with a JSON array of strings only.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
  } catch (e) {
    return res.status(502).json({ error: 'ai_unreachable' });
  }
  if (!upstream.ok) {
    return res.status(502).json({ error: 'ai_error', status: upstream.status });
  }

  const data = await upstream.json().catch(() => null);
  const text = data?.choices?.[0]?.message?.content || '';
  let suggestions = [];
  try {
    const match = text.match(/\[[\s\S]*\]/);
    const parsed = JSON.parse(match ? match[0] : text);
    if (Array.isArray(parsed)) {
      suggestions = parsed.filter(s => typeof s === 'string' && s.trim())
        .map(s => s.trim().slice(0, 900)).slice(0, 3);
    }
  } catch (e) { /* fall through */ }
  if (!suggestions.length && text.trim()) {
    suggestions = [text.trim().slice(0, 900)];
  }
  if (!suggestions.length) {
    return res.status(502).json({ error: 'ai_empty' });
  }
  return res.status(200).json({ suggestions });
}
