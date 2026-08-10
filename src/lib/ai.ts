import { describeInsights, type InsightSummary } from '@/src/lib/insights';

/**
 * Claude-powered narration of the deterministic insight summary.
 *
 * The Anthropic API key must NOT ship in this app — anything bundled into the
 * APK is extractable, and a leaked key is spendable. So the app posts the
 * already-computed summary to the operator's own backend, which holds the key
 * and calls Claude server-side.
 *
 * Reference implementation for that endpoint (Node, `@anthropic-ai/sdk`):
 *
 * ```ts
 * app.post('/insights', async (req, res) => {
 *   const message = await client.messages.create({
 *     model: 'claude-opus-5',
 *     max_tokens: 1024,
 *     thinking: { type: 'adaptive' },
 *     system:
 *       'You are a financial assistant. Given a JSON summary of a user\'s khata ' +
 *       '(informal lending) ledger, write 2-4 short, specific insights. Use only ' +
 *       'the numbers provided; never invent figures. One sentence each, no preamble.',
 *     messages: [{ role: 'user', content: JSON.stringify(req.body) }],
 *   });
 *   const text = message.content.find((b) => b.type === 'text')?.text ?? '';
 *   res.json({ insights: text.split('\n').filter(Boolean) });
 * });
 * ```
 *
 * Until `EXPO_PUBLIC_INSIGHTS_API_URL` is set, this module returns the local
 * `describeInsights()` output and the feature works fully offline.
 */

const ENDPOINT = process.env.EXPO_PUBLIC_INSIGHTS_API_URL;
const TIMEOUT_MS = 8000;

export type InsightResult = {
  lines: string[];
  /** True when the text came from Claude rather than the local engine. */
  narrated: boolean;
};

export function localInsights(summary: InsightSummary): InsightResult {
  return { lines: describeInsights(summary), narrated: false };
}

/**
 * Never rejects and never blocks the UI on a bad network: any failure,
 * non-200, malformed body, or timeout falls back to the local narration.
 */
export async function getInsights(summary: InsightSummary): Promise<InsightResult> {
  if (!ENDPOINT) return localInsights(summary);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(summary),
      signal: controller.signal,
    });

    if (!response.ok) return localInsights(summary);

    const data = (await response.json()) as { insights?: unknown };
    const lines = Array.isArray(data.insights)
      ? data.insights.filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
      : [];

    return lines.length ? { lines, narrated: true } : localInsights(summary);
  } catch {
    return localInsights(summary);
  } finally {
    clearTimeout(timer);
  }
}
