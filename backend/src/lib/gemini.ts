import { GoogleGenAI } from '@google/genai';

const VALID_STYLES = [
  'minimalist',
  'casual',
  'streetwear',
  'formal',
  'smart-casual',
  'traditional',
  'vintage',
  'luxury',
];

const VALID_CATEGORIES = [
  'womenswear',
  'menswear',
  'traditional',
  'streetwear',
  'accessories',
  'footwear',
  'kidswear',
];

const VALID_COLORS = ['Black', 'White', 'Beige', 'Gray', 'Blue', 'Brown', 'Pastels', 'Olive', 'Burgundy', 'Navy'];

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}

export function extractJsonText(raw: string | undefined): string {
  if (!raw) return '{}';
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export async function generateGeminiJson<T>(systemInstruction: string, prompt: string): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  let lastError: unknown;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      });
      const text = response.text;
      if (!text) throw new Error(`Empty response from ${model}`);
      return JSON.parse(extractJsonText(text)) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Gemini API call failed.');
}

export function fallbackParsePreferences(query: string) {
  const q = query.toLowerCase();
  const categories = VALID_CATEGORIES.filter(
    (c) =>
      q.includes(c) ||
      (c === 'womenswear' && (q.includes('women') || q.includes('blazer') || q.includes('dress') || q.includes('saree') || q.includes('sweater') || q.includes('cardigan'))) ||
      (c === 'menswear' && (q.includes('men') || q.includes('shirt') || q.includes('trouser') || q.includes('panjabi') || q.includes('sweater') || q.includes('knit'))) ||
      (c === 'traditional' && (q.includes('jamdani') || q.includes('kurta') || q.includes('heritage') || q.includes('muslin') || q.includes('panjabi'))) ||
      (c === 'streetwear' && (q.includes('hoodie') || q.includes('oversized') || q.includes('jeans') || q.includes('denim') || q.includes('cargo') || q.includes('sweatshirt'))) ||
      (c === 'footwear' && (q.includes('shoe') || q.includes('loafer') || q.includes('sneaker') || q.includes('boot') || q.includes('sandal'))) ||
      (c === 'accessories' && (q.includes('bag') || q.includes('tote') || q.includes('belt') || q.includes('wallet') || q.includes('scarf'))) ||
      (c === 'kidswear' && (q.includes('kid') || q.includes('child') || q.includes('junior') || q.includes('toddler')))
  );
  const styles = VALID_STYLES.filter(
    (s) =>
      q.includes(s) ||
      (s === 'smart-casual' && (q.includes('university') || q.includes('presentation') || q.includes('campus') || q.includes('office'))) ||
      (s === 'minimalist' && (q.includes('neutral') || q.includes('clean') || q.includes('minimal')))
  );
  const colors = VALID_COLORS.filter(
    (c) =>
      q.includes(c.toLowerCase()) ||
      (c === 'Beige' && (q.includes('neutral') || q.includes('cream') || q.includes('ivory') || q.includes('taupe') || q.includes('oatmeal')))
  );

  const budgetMatch =
    q.match(/(?:under|below|max|within|budget|less than|upto|up to|৳|bdt|tk)\s*৳?\s*([\d,]+)/i) ||
    q.match(/([\d,]+)\s*(?:taka|tk|bdt)/i);
  const maxBudget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : undefined;

  const stopWords = new Set(['the', 'and', 'for', 'with', 'under', 'below', 'looking', 'outfit', 'need', 'find', 'show', 'give', 'taka', 'bdt', 'want', 'some', 'from', 'that', 'this', 'please', 'can', 'you']);
  const keywords = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 3 && !stopWords.has(w))
    .slice(0, 10);

  return {
    categories,
    styles,
    colors,
    maxBudget: Number.isFinite(maxBudget) && (maxBudget ?? 0) > 0 ? maxBudget : undefined,
    keywords,
    summary:
      [
        ...styles,
        ...categories,
        ...colors.map((c) => c.toLowerCase()),
        maxBudget ? `under ৳${maxBudget.toLocaleString('en-US')}` : '',
      ]
        .filter(Boolean)
        .join(' · ') || 'general marketplace discovery',
  };
}

export { VALID_CATEGORIES, VALID_COLORS, VALID_STYLES };
