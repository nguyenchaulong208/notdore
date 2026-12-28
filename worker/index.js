/**
 * Cloudflare Worker — xử lý API và phục vụ static assets.
 *
 * Endpoint:
 *   /api/config    → trả SUPABASE_URL + anon key
 *   /api/contact   → gửi email qua Resend
 *   /api/report    → báo sai thông tin qua Resend
 */

// ── /api/config ──────────────────────────────────────────────────────
const URL_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_PROJECT_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'VITE_SUPABASE_URL',
  'PUBLIC_SUPABASE_URL',
  'NUXT_PUBLIC_SUPABASE_URL',
  'REACT_APP_SUPABASE_URL',
];

const ANON_KEYS = [
  'SUPABASE_ANON_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'VITE_SUPABASE_ANON_KEY',
  'PUBLIC_SUPABASE_ANON_KEY',
];

function getConfig(env) {
  const url = (URL_KEYS.map(k => env[k]).find(v => v)) || '';
  const key = (ANON_KEYS.map(k => env[k]).find(v => v)) || '';
  return {
    configured: Boolean(url && key),
    supabaseUrl: url,
    supabaseAnonKey: key,
  };
}

// ── /api/contact ─────────────────────────────────────────────────────
async function handleContact(request, env) {
  try {
    const type = request.headers.get('content-type') || '';
    const data = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries(await request.formData());

    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim();
    const message = String(data.message || '').trim();

    if (!name || !email || !message) {
      return Response.json({ error: 'Vui lòng nhập đủ thông tin' }, { status: 400 });
    }
    if (name.length > 100 || email.length > 200 || message.length > 5000) {
      return Response.json({ error: 'Nội dung quá dài' }, { status: 400 });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM || 'NotDore <onboarding@resend.dev>',
        to: [env.CONTACT_TO],
        reply_to: email,
        subject: `[NotDore] Liên hệ từ ${name}`,
        text: `Họ tên: ${name}\nEmail: ${email}\n\n${message}`,
      }),
    });

    if (!res.ok) {
      console.error(await res.text());
      return Response.json({ error: 'Không gửi được email' }, { status: 502 });
    }
    return Response.json({ success: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}

// ── /api/report ──────────────────────────────────────────────────────
async function handleReport(request, env) {
  try {
    const data = await request.json();
    const { code, name, province, type, beforeNames, description, correctInfo } = data || {};

    if (!code || !name) {
      return Response.json({ error: 'Thiếu mã hợp đồng và tên bên' }, { status: 400 });
    }

    const subject = `[NotDore] Báo cáo sai thông tin: ${name}`;
    const text = [
      `Mã hợp đồng: ${code}`,
      `Tên bên: ${name}`,
      `Tỉnh: ${province || ''}`,
      `Loại: ${type || ''}`,
      beforeNames ? `Tên trước: ${beforeNames}` : '',
      description ? `Mô tả: ${description}` : '',
      correctInfo ? `Thông tin đúng: ${correctInfo}` : '',
    ].filter(Boolean).join('\n');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.REPORT_FROM || 'NotDore <onboarding@resend.dev>',
        to: [env.REPORT_TO],
        subject,
        text,
      }),
    });

    if (!res.ok) {
      console.error(await res.text());
      return Response.json({ error: 'Không gửi được báo cáo' }, { status: 502 });
    }
    return Response.json({ success: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}

// ── Router ───────────────────────────────────────────────────────────
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    // API endpoints
    if (pathname === '/api/config') {
      const config = getConfig(env);
      return Response.json(config);
    }

    if (pathname === '/api/contact') {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return handleContact(request, env);
    }

    if (pathname === '/api/report') {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return handleReport(request, env);
    }

    // Chặn file nội bộ bị công khai — trả 404
    const blockedPatterns = [
      /^\/admin(?:\/|$)/,
      /^\/api\//,
      /^\/assets\/data\//,
      /^\/content\/.*\.json$/,
      /^\/graphify-out\/.*\.json$/,
      /^\/graphify-out\/cache\//,
      /^\/graphify-out\/.*\.txt$/,
      /^\/graphify-out\/(cost|manifest|graph)\.json$/,
      /^\/package-lock\.json$/,
    ];

    for (const pattern of blockedPatterns) {
      if (pattern.test(pathname)) {
        return new Response('Not Found', { status: 404 });
      }
    }

    // Static assets
    return env.ASSETS.fetch(request);
  },
};
