create table public.treatments (
  id uuid not null default gen_random_uuid (),
  appointment_id uuid not null,
  diagnosis text null,
  treatment_description text null,
  treatment_date date null,
  remarks text null,
  constraint treatments_pkey primary key (id),
  constraint treatments_appointment_id_fkey foreign KEY (appointment_id) references appointments (id)
) TABLESPACE pg_default;