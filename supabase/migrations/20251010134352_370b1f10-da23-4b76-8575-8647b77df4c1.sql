-- Create enum for gender
CREATE TYPE public.jenis_kelamin AS ENUM ('Laki-laki', 'Perempuan');

-- Create enum for religion
CREATE TYPE public.agama AS ENUM ('Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu');

-- Create enum for marital status
CREATE TYPE public.status_kawin AS ENUM ('Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati');

-- Create enum for resident status
CREATE TYPE public.status_penduduk AS ENUM ('Aktif', 'Pindah', 'Meninggal');

-- Create enum for letter types
CREATE TYPE public.jenis_surat AS ENUM ('SKTM', 'Domisili', 'Usaha', 'SKCK', 'N1', 'N2', 'N3', 'N4', 'N5');

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create profiles policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Create penduduk (residents) table
CREATE TABLE public.penduduk (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nik VARCHAR(16) UNIQUE NOT NULL,
  no_kk VARCHAR(16) NOT NULL,
  nama TEXT NOT NULL,
  jenis_kelamin jenis_kelamin NOT NULL,
  tempat_lahir TEXT NOT NULL,
  tanggal_lahir DATE NOT NULL,
  agama agama NOT NULL,
  pendidikan TEXT,
  pekerjaan TEXT,
  status_kawin status_kawin NOT NULL,
  alamat TEXT NOT NULL,
  rt VARCHAR(3) NOT NULL,
  rw VARCHAR(3) NOT NULL,
  dusun TEXT NOT NULL,
  status status_penduduk NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.penduduk ENABLE ROW LEVEL SECURITY;

-- Create penduduk policies
CREATE POLICY "Allow authenticated users to view penduduk"
  ON public.penduduk FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow admin to insert penduduk"
  ON public.penduduk FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Allow admin to update penduduk"
  ON public.penduduk FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Allow admin to delete penduduk"
  ON public.penduduk FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create surat (letters) table
CREATE TABLE public.surat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_surat TEXT NOT NULL UNIQUE,
  jenis_surat jenis_surat NOT NULL,
  penduduk_id UUID NOT NULL REFERENCES public.penduduk(id) ON DELETE CASCADE,
  keperluan TEXT NOT NULL,
  pejabat_ttd TEXT NOT NULL,
  tanggal_surat DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.surat ENABLE ROW LEVEL SECURITY;

-- Create surat policies
CREATE POLICY "Allow authenticated users to view surat"
  ON public.surat FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert surat"
  ON public.surat FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create function to get next surat number
CREATE OR REPLACE FUNCTION public.get_next_surat_number(p_jenis_surat jenis_surat)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_kode_surat TEXT;
  v_nomor_urut INT;
  v_bulan_romawi TEXT;
  v_tahun TEXT;
  v_nomor_surat TEXT;
BEGIN
  -- Get surat code based on type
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
  
  -- Get month in Roman numerals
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
  
  -- Get next sequential number for this month and year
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
  
  -- Format: KodeSurat/NomorUrut/BulanRomawi/Tahun
  v_nomor_surat := v_kode_surat || '/' || LPAD(v_nomor_urut::TEXT, 2, '0') || '/' || v_bulan_romawi || '/' || v_tahun;
  
  RETURN v_nomor_surat;
END;
$$;

-- Create trigger function to update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for penduduk
CREATE TRIGGER update_penduduk_updated_at
  BEFORE UPDATE ON public.penduduk
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert dummy data for testing
INSERT INTO public.penduduk (nik, no_kk, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, agama, pendidikan, pekerjaan, status_kawin, alamat, rt, rw, dusun, status) VALUES
('3324010101900001', '3324010101900001', 'Budi Santoso', 'Laki-laki', 'Pati', '1990-01-01', 'Islam', 'S1', 'Pegawai Swasta', 'Kawin', 'Jl. Merdeka No. 10', '001', '002', 'Kedungwringin Lor', 'Aktif'),
('3324010202850002', '3324010101900001', 'Siti Nurhasanah', 'Perempuan', 'Pati', '1985-02-02', 'Islam', 'SMA', 'Ibu Rumah Tangga', 'Kawin', 'Jl. Merdeka No. 10', '001', '002', 'Kedungwringin Lor', 'Aktif'),
('3324010303750003', '3324010303750003', 'Ahmad Hidayat', 'Laki-laki', 'Pati', '1975-03-03', 'Islam', 'SMP', 'Petani', 'Kawin', 'Jl. Raya Desa No. 25', '002', '003', 'Kedungwringin Kidul', 'Aktif'),
('3324010404880004', '3324010303750003', 'Fatimah Zahra', 'Perempuan', 'Pati', '1988-04-04', 'Islam', 'SMA', 'Wiraswasta', 'Kawin', 'Jl. Raya Desa No. 25', '002', '003', 'Kedungwringin Kidul', 'Aktif'),
('3324010505950005', '3324010505950005', 'Rina Wulandari', 'Perempuan', 'Pati', '1995-05-05', 'Kristen', 'D3', 'Perawat', 'Belum Kawin', 'Jl. Pemuda No. 8', '003', '001', 'Kedungwringin Tengah', 'Aktif');