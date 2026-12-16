import { AppError } from '../../utils/AppError.js';

const parseJsonPayload = (rawText, providerName) => {
  const trimmed = String(rawText || '').trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    throw new AppError(
      `${providerName} returned an unexpected non-JSON response. Please retry.`,
      502,
      'AI_INVALID_RESPONSE'
    );
  }
};

const formatProviderHttpError = (providerName, status, errorText) => {
  if (status === 401 || status === 403) {
    return `${providerName} rejected the configured AI_API_KEY (${status}). Check backend/.env.`;
  }
  if (status === 429) {
    return `${providerName} rate limit or quota exceeded (429). Please wait a moment and retry.`;
  }
  if (status === 404) {
    return `${providerName} model was not found (404). Check AI_MODEL in backend/.env.`;
  }
  return `${providerName} provider failed (${status}): ${errorText.slice(0, 160) || 'Request error'}`;
};

const callOpenAiCompatible = async ({ apiKey, model, baseUrl, timeoutMs, systemPrompt, userPrompt }) => {
  const endpoint = `${(baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;
  const targetModel = model || 'gpt-4o-mini';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: targetModel,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new AppError(
      formatProviderHttpError('OpenAI', response.status, errorText),
      502,
      'AI_PROVIDER_ERROR'
    );
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  return parseJsonPayload(content, 'OpenAI');
};

const callGemini = async ({ apiKey, model, baseUrl, timeoutMs, systemPrompt, userPrompt }) => {
  const targetModel = model || 'gemini-2.5-flash';
  const root = (baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
  const endpoint = `${root}/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new AppError(
      formatProviderHttpError('Gemini', response.status, errorText),
      502,
      'AI_PROVIDER_ERROR'
    );
  }

  const payload = await response.json();
  const content = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  return parseJsonPayload(content, 'Gemini');
};

/**
 * Executes a structured JSON prompt against OpenAI or Gemini REST APIs.
 */
export const invokeExternalAiJson = async (aiConfig, { systemPrompt, userPrompt }) => {
  try {
    if (aiConfig.provider === 'gemini') {
      return await callGemini({ ...aiConfig, systemPrompt, userPrompt });
    }
    return await callOpenAiCompatible({ ...aiConfig, systemPrompt, userPrompt });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError('AI service timed out. Please try again.', 504, 'AI_TIMEOUT');
    }
    throw new AppError(`AI request failed: ${error.message}`, 502, 'AI_PROVIDER_ERROR');
  }
};
