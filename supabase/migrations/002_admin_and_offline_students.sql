-- Migration 002: Offline Students & Admin Operations
-- Run this in your Supabase Dashboard SQL Editor (https://supabase.com/dashboard/project/_/sql)

-- 1. Remove foreign key constraint on auth.users so offline/walk-in students can be registered by admin
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Ensure default UUID for profiles.id
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 3. Row Level Security policies for profiles
DROP POLICY IF EXISTS "Allow read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow self update profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow admin insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow admin manage profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow public read profiles" ON public.profiles;

CREATE POLICY "Allow public read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Allow public insert profiles" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update profiles" ON public.profiles FOR UPDATE USING (true);
CREATE POLICY "Allow public delete profiles" ON public.profiles FOR DELETE USING (true);

-- 4. Row Level Security policies for fee_records
DROP POLICY IF EXISTS "Allow select fee records" ON public.fee_records;
DROP POLICY IF EXISTS "Allow admin manage fees" ON public.fee_records;
DROP POLICY IF EXISTS "Allow public insert fee_records" ON public.fee_records;
DROP POLICY IF EXISTS "Allow public update fee_records" ON public.fee_records;
DROP POLICY IF EXISTS "Allow public read fee_records" ON public.fee_records;

CREATE POLICY "Allow public read fee_records" ON public.fee_records FOR SELECT USING (true);
CREATE POLICY "Allow public insert fee_records" ON public.fee_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update fee_records" ON public.fee_records FOR UPDATE USING (true);
CREATE POLICY "Allow public delete fee_records" ON public.fee_records FOR DELETE USING (true);

-- 5. Row Level Security policies for seats
DROP POLICY IF EXISTS "Allow public read seats" ON public.seats;
DROP POLICY IF EXISTS "Allow authenticated update seats" ON public.seats;
DROP POLICY IF EXISTS "Allow public insert seats" ON public.seats;
DROP POLICY IF EXISTS "Allow public update seats" ON public.seats;
DROP POLICY IF EXISTS "Allow public delete seats" ON public.seats;

CREATE POLICY "Allow public read seats" ON public.seats FOR SELECT USING (true);
CREATE POLICY "Allow public insert seats" ON public.seats FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update seats" ON public.seats FOR UPDATE USING (true);
CREATE POLICY "Allow public delete seats" ON public.seats FOR DELETE USING (true);

-- 6. Row Level Security policies for attendance_sessions
DROP POLICY IF EXISTS "Allow select own sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Allow insert own sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Allow update own sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Allow public select sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Allow public insert sessions" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Allow public update sessions" ON public.attendance_sessions;

CREATE POLICY "Allow public select sessions" ON public.attendance_sessions FOR SELECT USING (true);
CREATE POLICY "Allow public insert sessions" ON public.attendance_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update sessions" ON public.attendance_sessions FOR UPDATE USING (true);
