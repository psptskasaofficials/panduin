revoke all on function public.admin_generate_curator_pin(text, uuid) from public, anon, authenticated;
grant execute on function public.admin_generate_curator_pin(text, uuid) to service_role;
