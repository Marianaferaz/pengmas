-- Create app_role enum if not exists
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create user_roles table for proper role-based access control
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents recursive RLS issues)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create RLS policies for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Only admins can insert roles"
ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can update roles"
ON public.user_roles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can delete roles"
ON public.user_roles
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- Fix penduduk table RLS: Drop permissive policy, create admin-only access
DROP POLICY IF EXISTS "Allow authenticated users to view penduduk" ON public.penduduk;

CREATE POLICY "Only admins can view all penduduk"
ON public.penduduk
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Update admin policies to use has_role function
DROP POLICY IF EXISTS "Allow admin to insert penduduk" ON public.penduduk;
DROP POLICY IF EXISTS "Allow admin to update penduduk" ON public.penduduk;
DROP POLICY IF EXISTS "Allow admin to delete penduduk" ON public.penduduk;

CREATE POLICY "Admins can insert penduduk"
ON public.penduduk
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update penduduk"
ON public.penduduk
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete penduduk"
ON public.penduduk
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- Create secure RPC function for public form to search penduduk by NIK
CREATE OR REPLACE FUNCTION public.search_penduduk_by_nik(p_nik text)
RETURNS TABLE (
  id uuid,
  nik varchar,
  nama text,
  tempat_lahir text,
  tanggal_lahir date,
  jenis_kelamin jenis_kelamin,
  alamat text,
  rt varchar,
  rw varchar,
  dusun text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id, nik, nama, tempat_lahir, tanggal_lahir, 
    jenis_kelamin, alamat, rt, rw, dusun
  FROM public.penduduk
  WHERE penduduk.nik = p_nik AND status = 'Aktif'
  LIMIT 1;
$$;

-- Fix surat table RLS: Make created_by NOT NULL and restrict access
ALTER TABLE public.surat ALTER COLUMN created_by SET NOT NULL;
ALTER TABLE public.surat ALTER COLUMN created_by SET DEFAULT auth.uid();

DROP POLICY IF EXISTS "Allow authenticated users to view surat" ON public.surat;
DROP POLICY IF EXISTS "Allow authenticated users to insert surat" ON public.surat;

CREATE POLICY "Users can view their own surat or admins can view all"
ON public.surat
FOR SELECT
USING (
  created_by = auth.uid() OR 
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can insert their own surat"
ON public.surat
FOR INSERT
WITH CHECK (created_by = auth.uid());

-- Fix security definer function to include search_path
CREATE OR REPLACE FUNCTION public.get_next_surat_number(p_jenis_surat jenis_surat)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_kode_surat TEXT;
  v_nomor_urut INT;
  v_bulan_romawi TEXT;
  v_tahun TEXT;
  v_nomor_surat TEXT;
BEGIN
  v_kode_surat := CASE p_jenis_surat
    WHEN 'SKTM' THEN '421'
    WHEN 'Domisili' THEN '470'
    WHEN 'Usaha' THEN '581'
    WHEN 'SKCK' THEN '145'
    WHEN 'N1' THEN '145'
    WHEN 'N2' THEN '145'
    WHEN 'N3' THEN '145'
    WHEN 'N4' THEN '145'
    WHEN 'N5' THEN '145'
  END;
  
  v_bulan_romawi := CASE EXTRACT(MONTH FROM CURRENT_DATE)
    WHEN 1 THEN 'I'
    WHEN 2 THEN 'II'
    WHEN 3 THEN 'III'
    WHEN 4 THEN 'IV'
    WHEN 5 THEN 'V'
    WHEN 6 THEN 'VI'
    WHEN 7 THEN 'VII'
    WHEN 8 THEN 'VIII'
    WHEN 9 THEN 'IX'
    WHEN 10 THEN 'X'
    WHEN 11 THEN 'XI'
    WHEN 12 THEN 'XII'
  END;
  
  v_tahun := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
  
  SELECT COALESCE(MAX(
    CAST(
      SUBSTRING(nomor_surat FROM '\d+/(\d+)/')
      AS INTEGER
    )
  ), 0) + 1
  INTO v_nomor_urut
  FROM public.surat
  WHERE jenis_surat = p_jenis_surat
    AND EXTRACT(MONTH FROM tanggal_surat) = EXTRACT(MONTH FROM CURRENT_DATE)
    AND EXTRACT(YEAR FROM tanggal_surat) = EXTRACT(YEAR FROM CURRENT_DATE);
  
  v_nomor_surat := v_kode_surat || '/' || LPAD(v_nomor_urut::TEXT, 2, '0') || '/' || v_bulan_romawi || '/' || v_tahun;
  
  RETURN v_nomor_surat;
END;
$function$;

-- Update update_updated_at_column function with search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Trigger to assign first user as admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  -- Count existing users atomically
  SELECT COUNT(*) INTO user_count FROM auth.users;
  
  -- Insert profile
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Assign role: first user is admin, others are regular users
  IF user_count = 1 THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user registration
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update profiles RLS to allow admins to view all profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Users can view own profile or admins view all"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = id OR 
  public.has_role(auth.uid(), 'admin')
);