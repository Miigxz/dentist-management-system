create table public.payments (
  id uuid not null default gen_random_uuid (),
  appointment_id uuid not null,
  amount numeric(10, 2) not null,
  payment_method character varying(50) null,
  payment_date timestamp with time zone null default now(),
  payment_status character varying(30) null default 'Pending'::character varying,
  reference_number character varying(100) null,
  constraint payments_pkey primary key (id),
  constraint payments_appointment_id_fkey foreign KEY (appointment_id) references appointments (id)
) TABLESPACE pg_default;