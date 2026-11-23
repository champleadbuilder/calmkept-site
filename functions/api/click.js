/**
 * /api/click — Pages Function, buy-button click counter.
 * N1123-U-MEASURE (agenda item 3, Ruling 40 item 4). Called by the sendBeacon in
 * functions/shop/_middleware.js's clickCounterScript, one POST per buy-button click.
 * Needs a KV namespace bound as BUY_CLICKS in the Pages project settings — without
 * it this still returns 204 and simply counts nothing (fails open, never blocks the
 * outbound store link).
 */
export async function onRequestPost(context) {
  const { request, env } = context;
  let slug = 'unknown';
  let store = 'unknown';
  let from = '';
  try {
    const body = await request.text();
    const params = new URLSearchParams(body);
    slug = (params.get('slug') || 'unknown').slice(0, 80);
    store = (params.get('store') || 'unknown').slice(0, 20);
    from = (params.get('from') || '').slice(0, 80);
  } catch (e) {
    // malformed body — count nothing, still answer 204
  }

  if (env.BUY_CLICKS) {
    const day = new Date().toISOString().slice(0, 10);
    const key = `click:${day}:${slug}:${store}${from ? ':' + from : ''}`;
    context.waitUntil(
      (async () => {
        const current = parseInt((await env.BUY_CLICKS.get(key)) || '0', 10);
        await env.BUY_CLICKS.put(key, String(current + 1));
      })()
    );
  }

  return new Response(null, { status: 204 });
}
