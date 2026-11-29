create table public.services (
  id uuid not null default gen_random_uuid (),
  service_name character varying(100) not null,
  description text null,
  duration_minutes integer not null,
  price numeric(10, 2) not null,
  is_active boolean null default true,
  constraint services_pkey primary key (id)
) TABLESPACE pg_default;