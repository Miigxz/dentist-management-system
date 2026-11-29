create table public.patients (
  id uuid not null default gen_random_uuid (),
  first_name character varying(100) not null,
  last_name character varying(100) not null,
  date_of_birth date null,
  gender character varying(20) null,
  phone character varying(20) null,
  email character varying(100) null,
  address text null,
  created_at timestamp with time zone null default now(),
  constraint patients_pkey primary key (id),
  constraint patients_email_key unique (email)
) TABLESPACE pg_default;