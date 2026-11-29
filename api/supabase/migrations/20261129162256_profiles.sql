create table public.profiles (
  user_id uuid not null,
  full_name text null,
  role character varying(30) null,
  created_at timestamp with time zone null default now(),
  constraint profiles_pkey primary key (user_id),
  constraint profiles_user_id_fkey foreign KEY (user_id) references auth.users (id),
  constraint profiles_role_check check (
    (
      (role)::text = any (
        (
          array[
            'admin'::character varying,
            'dentist'::character varying,
            'receptionist'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;