// mediawave-mail (D306): the one Worker that may put a letter in the studio's inbox.
//
// Why it exists: a Pages Function cannot hold a mail binding, and the other way in (the REST API) needs an API token
// kept as a secret and renewed. This Worker holds the binding instead. It has no address on the internet
// (workers_dev and preview_urls are off in wrangler.jsonc): only the site's own /api/lead can call it, through a
// service binding. Cloudflare itself lets this binding send to one address and to no other, so even a bug here cannot
// mail a stranger.
//
//   GET  { success }: the binding is there
//   POST { subject, text, html }: one letter. The sender and the recipient are never read from the request.
const MAX = { subject: 120, text: 2000, html: 6000 }

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })
const field = (v, max) => (typeof v === 'string' && v.trim() && v.length <= max ? v : null)

export default {
  async fetch(request, env) {
    if (!env.MAIL || !env.LEAD_TO || !env.LEAD_FROM) return json({ success: false, errors: [{ code: 'E_NOT_SET' }] }, 503)
    if (request.method === 'GET') return json({ success: true })
    if (request.method !== 'POST') return json({ success: false, errors: [{ code: 'E_METHOD' }] }, 405)
    const body = await request.json().catch(() => null)
    const subject = field(body?.subject, MAX.subject), text = field(body?.text, MAX.text), html = field(body?.html, MAX.html)
    if (!subject || !text || !html) return json({ success: false, errors: [{ code: 'E_BODY' }] }, 400)
    try {
      const { messageId } = await env.MAIL.send({ to: env.LEAD_TO, from: { email: env.LEAD_FROM, name: 'פנייה מהאתר' }, subject, text, html })
      return json({ success: true, result: { queued: [messageId || 'sent'] } })
    } catch (err) {
      // the reason only, never the letter
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : 'E_UNKNOWN'
      console.log(JSON.stringify({ type: 'mail_failed', code }))
      return json({ success: false, errors: [{ code }] }, 502)
    }
  },
}
