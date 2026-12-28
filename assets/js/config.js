/**
 * config.js — cấu hình công khai của site.
 *
 * Supabase credentials — lấy từ Dashboard > Project Settings > API:
 *   - Project URL: https://<ref>.supabase.co
 *   - anon public key: eyJ... (khóa chỉ đọc, KHÔNG dùng service_role)
 */
window.NOTDORE_CONFIG = {
  supabaseUrl: "https://thmvaufluaxfoflyndrcq.supabase.co",
  supabaseAnonKey: "", // ← điền key từ Supabase Dashboard
};

/**
 * Nếu config có đủ URL + key => trả về ngay (không gọi /api/config).
 * db.js chờ promise này trước khi quyết định dùng Supabase.
 */
window.NOTDORE_CONFIG_READY = (async () => {
  const cfg = window.NOTDORE_CONFIG;

  // Nếu đã có đủ credentials => dùng luôn
  if (cfg.supabaseUrl && cfg.supabaseAnonKey) return cfg;

  // Fallback: thử đọc từ /api/config (Cloudflare Worker)
  if (cfg.supabaseUrl && !cfg.supabaseAnonKey) {
    // URL đã có, chỉ thiếu key — thử fetch từ worker endpoint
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
      console.warn('[config] Không đọc được /api/config:', err.message || err);
    }
  }

  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    console.error('[config] Thiếu Supabase credentials — trang sẽ không tải được dữ liệu.');
    console.error('[config] Cần: 1) dán anon key vào config.js, hoặc 2) config Cloudflare Worker env vars.');
  }

  return cfg;
})();
