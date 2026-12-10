// Password gate for the whole AI Assistant case study (Victor, 2026-12-10).
//
// Cloudflare Pages runs this only for /projects/sisense-ai-assistant/..., so
// the rest of the site stays static. The case's media in
// /uploads/2025/assistant/ is gated by functions/uploads/2025/assistant/,
// which imports `hasAccess` from this file.
//
// Same password as the SAINI prototype: the Pages secret PROTOTYPE_PASSWORD
// (Settings -> Variables and Secrets). Without it the gate stays closed (503).
// After a correct password the browser gets an HttpOnly cookie holding an HMAC
// of the password (30 days, Path=/ so it also covers the media folder);
// changing the password logs everyone out. The SAINI prototype keeps its own
// cookie - one login does not open the other.
//
// In-site navigation: the ClientRouter fetches the page, gets this gate page,
// finds no view-transitions meta in it and falls back to a full page load, so
// the gate opens as a normal page.
//
// `npm run dev` does not run Pages Functions - locally the case opens without
// a password. Test the gate with `npm run build && npx wrangler pages dev dist`
// and PROTOTYPE_PASSWORD=... in site/.dev.vars.

const BASE = '/projects/sisense-ai-assistant/';
const COOKIE = 'assistant_case_access';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

async function token(password) {
    const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('kaidanv-assistant-case-v1'));
    return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

function readCookie(request, name) {
    const header = request.headers.get('Cookie') || '';
    for (const part of header.split(';')) {
        const [k, ...v] = part.trim().split('=');
        if (k === name) return v.join('=');
    }
    return null;
}

// true / false, or null when the password secret is missing.
export async function hasAccess(request, env) {
    if (!env.PROTOTYPE_PASSWORD) return null;
    const cookie = readCookie(request, COOKIE);
    return !!cookie && safeEqual(cookie, await token(env.PROTOTYPE_PASSWORD));
}

function page({ error = false, status = 200, message } = {}) {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Sisense AI Assistant - Victor Kaidan</title>
<link rel="icon" href="/favicon.ico" sizes="any">
<style>
  :root { --text: #171717; --bg: #f2f1ec; --muted: #eae9e1; --soft: #6b6b66; --error: #b42318; }
  @media (prefers-color-scheme: dark) {
    :root { --text: #f2f1ec; --bg: #171717; --muted: #242424; --soft: #a3a39c; --error: #f97066; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
         background: var(--bg); color: var(--text); padding: 24px;
         font-family: Manrope, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { width: 100%; max-width: 380px; }
  .brand { font-weight: 700; font-size: 16px; margin: 0 0 40px; color: var(--text); }
  .brand a { color: inherit; text-decoration: none; }
  h1 { font-weight: 500; font-size: 30px; line-height: 1.25; margin: 0 0 12px; }
  p { margin: 0 0 24px; line-height: 1.5; color: var(--soft); font-size: 15px; }
  label { display: block; font-size: 14px; margin-bottom: 8px; }
  input { width: 100%; font: inherit; font-size: 16px; padding: 12px 16px; color: var(--text);
          background: transparent; border: 1px solid var(--text); border-radius: 999px; outline: none; }
  input:focus-visible { box-shadow: 0 0 0 3px var(--muted); }
  button { margin-top: 16px; width: 100%; font: inherit; font-size: 16px; font-weight: 500; padding: 12px 16px;
           color: var(--bg); background: var(--text); border: 1px solid var(--text); border-radius: 999px; cursor: pointer; }
  button:hover { opacity: .88; }
  .error { color: var(--error); font-size: 14px; margin: 12px 0 0; }
  .foot { margin-top: 32px; font-size: 14px; }
  .foot a { color: inherit; }
</style>
</head>
<body>
<main>
  <p class="brand"><a href="/">Victor Kaidan</a></p>
  <h1>Sisense AI Assistant</h1>
  ${
      message
          ? `<p>${message}</p>`
          : `<p>This case study is shared by request. Enter the access password to continue.</p>
  <form method="post" action="${BASE}">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    ${error ? '<p class="error" role="alert">Incorrect password. Please try again.</p>' : ''}
    <button type="submit">Open the case study</button>
  </form>`
  }
  <p class="foot">No password? <a href="mailto:victor.kaidan@gmail.com?subject=Access%20to%20the%20AI%20Assistant%20case%20study">Ask me for access</a> or <a href="/projects/">see other projects</a>.</p>
</main>
</body>
</html>`;
    return new Response(html, {
        status,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow'
        }
    });
}

export async function onRequest(context) {
    const { request, env, next } = context;
    const url = new URL(request.url);

    if (url.pathname === BASE.slice(0, -1)) {
        return Response.redirect(url.origin + BASE + url.search, 308);
    }

    const password = env.PROTOTYPE_PASSWORD;
    if (!password) {
        return page({ status: 503, message: 'This case study is temporarily unavailable.' });
    }
    const expected = await token(password);

    if (request.method === 'POST') {
        const form = await request.formData().catch(() => null);
        const given = form ? String(form.get('password') || '') : '';
        if (given && safeEqual(await token(given), expected)) {
            return new Response(null, {
                status: 303,
                headers: {
                    Location: BASE,
                    'Set-Cookie': `${COOKIE}=${expected}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
                    'Cache-Control': 'no-store'
                }
            });
        }
        return page({ error: true, status: 401 });
    }

    if (!(await hasAccess(request, env))) {
        return page({ status: 401 });
    }

    const response = await next();
    const headers = new Headers(response.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('Cache-Control', 'private, no-store');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
