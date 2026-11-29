create table public.appointments (
  id uuid not null default gen_random_uuid (),
  patient_id uuid not null,
  dentist_id uuid not null,
  service_id uuid not null,
  status_id bigint not null default 1,
  appointment_date date not null,
  start_time time without time zone not null,
  end_time time without time zone not null,
  notes text null,
  cancellation_reason text null,
  created_at timestamp with time zone null default now(),
  constraint appointments_pkey primary key (id),
  constraint appointments_dentist_id_fkey foreign KEY (dentist_id) references dentists (id),
  constraint appointments_patient_id_fkey foreign KEY (patient_id) references patients (id),
  constraint appointments_service_id_fkey foreign KEY (service_id) references services (id),
  constraint appointments_status_id_fkey foreign KEY (status_id) references appointment_statuses (id),
  constraint appointments_check check ((end_time > start_time)),
  constraint appointments_check1 check (
    (
      (status_id <> 6)
      or (
        NULLIF(btrim(cancellation_reason), ''::text) is not null
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_dentist_schedule on public.appointments using btree (dentist_id, appointment_date, start_time) TABLESPACE pg_default;