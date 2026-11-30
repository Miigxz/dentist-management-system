create table public.files (
  id uuid not null default gen_random_uuid (),
  patient_id uuid null,
  file_name text not null,
  storage_bucket text not null default 'dms-files'::text,
  storage_path text not null,
  content_type text null,
  size_bytes bigint not null,
  description text null,
  uploaded_by uuid null,
  created_at timestamp with time zone not null default now(),
  constraint files_pkey primary key (id),
  constraint files_storage_bucket_storage_path_key unique (storage_bucket, storage_path),
  constraint files_patient_id_fkey foreign KEY (patient_id) references patients (id),
  constraint files_uploaded_by_fkey foreign KEY (uploaded_by) references auth.users (id) on delete set null,
  constraint files_size_bytes_check check ((size_bytes >= 0))
) TABLESPACE pg_default;

create index IF not exists idx_files_patient_created on public.files using btree (patient_id, created_at desc) TABLESPACE pg_default;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dms-files',
  'dms-files',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Authenticated users can manage patient documents"
on storage.objects
for all
to authenticated
using (bucket_id = 'dms-files')
with check (bucket_id = 'dms-files');

create policy "Authenticated users can read patient file records"
on public.files
for select
to authenticated
using (auth.uid() is not null);

create policy "Authenticated users can insert patient file records"
on public.files
for insert
to authenticated
with check (auth.uid() is not null);

create policy "Authenticated users can delete patient file records"
on public.files
for delete
to authenticated
using (auth.uid() is not null);
