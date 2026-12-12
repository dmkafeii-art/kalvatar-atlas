export async function gmResponse(request, user, env) {
  const reply = (body, status) => Response.json(body, {
    status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
  });
  if (!user?.userId || !env.DB) return reply({}, 403);
  try {
    const dm = await env.DB.prepare('SELECT user_id FROM campaign_dm WHERE slot=1').first();
    if (dm?.user_id !== user.userId) return reply({}, 403);
  } catch { return reply({}, 503); }
  if (request.method !== 'GET') return reply({}, 405);
  const lang = new URL(request.url).searchParams.get('lang');
  if (!['en', 'es'].includes(lang)) return reply({}, 400);
  try {
    const file = await env.BUCKET.get('gm-secrets.json');
    const data = await file.json();
    return reply(Object.fromEntries(Object.entries(data).map(([id, value]) => [id, value[lang]])), 200);
  } catch {
    return reply({}, 503);
  }
}
