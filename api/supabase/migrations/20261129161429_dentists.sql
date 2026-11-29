create table public.dentists (
  id uuid not null default gen_random_uuid (),
  first_name character varying(100) not null,
  middle_name character varying(100) not null,
  last_name character varying(100) not null,
  phone character varying(20) null,
  email character varying(100) null,
  is_active boolean null default true,
  constraint dentists_pkey primary key (id),
  constraint dentists_email_key unique (email)
) TABLESPACE pg_default;