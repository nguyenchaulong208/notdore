-- ============================================================
-- T2: Kiểm tra quyền Supabase (chạy trong SQL Editor)
-- ============================================================

-- 1. Kiểm tra các bảng đang tồn tại
SELECT table_name, has_table_privilege('anon', table_name, 'SELECT') as can_select,
       has_table_privilege('anon', table_name, 'INSERT') as can_insert,
       has_table_privilege('anon', table_name, 'UPDATE') as can_update,
       has_table_privilege('anon', table_name, 'DELETE') as can_delete
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. Kiểm tra RLS (Row Level Security) đã bật chưa
SELECT tablename, rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 3. Đề xuất: Bật RLS cho tất cả bảng và chỉ cho phép SELECT cho anon
-- Chạy lệnh này nếu chủ trang xác nhận:
-- DO $$
-- DECLARE
--   tbl RECORD;
-- BEGIN
--   FOR tbl IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
--     EXECUTE format('ALTER TABLE %I ENABLE ROW SECURITY', tbl.tablename);
--     EXECUTE format('REVOKE ALL ON %I FROM anon', tbl.tablename);
--     EXECUTE format('GRANT SELECT ON %I TO anon', tbl.tablename);
--   END LOOP;
-- END $$;

-- 4. Kiểm tra các role đang có quyền
SELECT grantee, table_name, privilege
FROM information_schema.table_privileges
WHERE grantee IN ('anon', 'authenticated')
ORDER BY grantee, table_name, privilege;

-- 5. Kiểm tra service_role có đúng là không được dùng ở frontend không
-- Frontend chỉ nên dùng anon/publishable key.
-- Chạy lệnh này để xem có key nào là service_role không (chỉ xem):
-- SELECT current_user, session_user;
