/**
 * config.js — cấu hình công khai của site.
 *
 * Supabase project URL: công khai (không phải secret).
 * Anon key: đọc từ /api/config (Cloudflare Worker env vars).
 */
window.NOTDORE_CONFIG = {
  supabaseUrl: "https://thmvaufluaxfoflyndrcq.supabase.co",
  supabaseAnonKey: "", // ← lấy từ /api/config
};

/**
 * db.js chờ promise này trước khi quyết định dùng Supabase.
 */
window.NOTDORE_CONFIG_READY = (async () => {
  const cfg = window.NOTDORE_CONFIG;

  // Lấy anon key từ Cloudflare Worker /api/config
  try {
    const res = await fetch('/api/config', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.supabaseAnonKey) cfg.supabaseAnonKey = data.supabaseAnonKey;
    }
  } catch (err) {
    console.error('[config] Không đọc được /api/config:', err.message || err);
  }

  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    console.error('[config] Thiếu Supabase credentials — trang sẽ không tải được dữ liệu.');
  }

  return cfg;
})();
