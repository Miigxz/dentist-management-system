CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    patient_id UUID REFERENCES patients(id),

    file_name TEXT NOT NULL,
    storage_bucket TEXT NOT NULL DEFAULT 'dms-files',
    storage_path TEXT NOT NULL,
    content_type TEXT,
    size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
    description TEXT,

    uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (storage_bucket, storage_path)
);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'patient-documents',
    'patient-documents',
    FALSE,
    10485760,
    ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE INDEX idx_files_patient_created
ON files (patient_id, created_at DESC);

ALTER TABLE files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clinic staff can view files"
ON files
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'dentist', 'receptionist')
    )
);

CREATE POLICY "Clinic staff can upload files"
ON files
FOR INSERT
TO authenticated
WITH CHECK (
    uploaded_by = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'dentist', 'receptionist')
    )
);

CREATE POLICY "Admins and receptionists can update files"
ON files
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
);

CREATE POLICY "Admins and receptionists can delete files"
ON files
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
);

CREATE POLICY "Clinic staff can view patient document objects"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'patient-documents'
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'dentist', 'receptionist')
    )
);

CREATE POLICY "Clinic staff can upload patient document objects"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'patient-documents'
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'dentist', 'receptionist')
    )
);

CREATE POLICY "Admins and receptionists can update patient document objects"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'patient-documents'
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
)
WITH CHECK (
    bucket_id = 'patient-documents'
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
);

CREATE POLICY "Admins and receptionists can delete patient document objects"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'patient-documents'
    AND EXISTS (
        SELECT 1
        FROM profiles
        WHERE profiles.user_id = (SELECT auth.uid())
          AND profiles.role IN ('admin', 'receptionist')
    )
);
