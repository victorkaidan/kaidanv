// Media of the password-protected AI Assistant case study: served only with
// the case's access cookie (see functions/projects/sisense-ai-assistant/).
import { hasAccess } from '../../../projects/sisense-ai-assistant/_middleware.js';

export async function onRequest(context) {
    const { request, env, next } = context;
    if (!(await hasAccess(request, env))) {
        return new Response('Not available', {
            status: 401,
            headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }
        });
    }
    const response = await next();
    const headers = new Headers(response.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    headers.set('Cache-Control', 'private, max-age=3600');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
