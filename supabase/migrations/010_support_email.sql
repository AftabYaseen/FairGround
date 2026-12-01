-- Support email shown on /contact. Null or empty hides the line. Editable by admins only
-- (existing "app_settings admin update" policy + this column grant).
alter table public.app_settings add column support_email text
  constraint app_settings_support_email_format
  check (support_email is null or (length(support_email) <= 254 and support_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

grant update (support_email) on public.app_settings to authenticated;
