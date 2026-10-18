-- Supabase Schema: Library Seat & Student Management System
-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  role text not null default 'student' check (role in ('admin', 'student')),
  phone text,
  monthly_fee numeric not null default 800,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- 2. SEATS TABLE
create table if not exists public.seats (
  id text primary key, -- e.g. 'SEAT-01'
  seat_number text not null, -- e.g. 'Desk 01'
  zone text not null default 'Silent Study Zone (Floor 1)',
  qr_token text not null,
  status text not null default 'vacant' check (status in ('vacant', 'occupied', 'break', 'maintenance')),
  current_user_id uuid references public.profiles(id) on delete set null,
  current_user_name text,
  current_user_email text,
  break_started_at timestamptz,
  session_started_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 3. ATTENDANCE SESSIONS TABLE
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  seat_id text references public.seats(id) on delete cascade not null,
  seat_number text,
  user_id uuid references public.profiles(id) on delete cascade not null,
  user_name text,
  user_email text,
  check_in timestamptz not null default now(),
  check_out timestamptz,
  break_minutes integer not null default 0,
  total_minutes integer,
  status text not null default 'active' check (status in ('active', 'break', 'completed'))
);

-- 4. FEE RECORDS TABLE
create table if not exists public.fee_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  user_name text not null,
  user_email text not null,
  user_phone text,
  amount numeric not null default 800,
  month_year text not null,
  due_date date not null,
  status text not null default 'pending' check (status in ('paid', 'pending', 'overdue')),
  payment_mode text check (payment_mode in ('cash', 'upi', 'card', 'other')),
  transaction_ref text,
  receipt_number text,
  notes text,
  paid_at timestamptz,
  last_reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. LIBRARY SETTINGS TABLE
create table if not exists public.library_settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'QuietStudy Library',
  upi_id text not null default 'quietstudy@upi',
  upi_name text not null default 'QuietStudy Library Admin',
  monthly_default_fee numeric not null default 800,
  support_email text not null default 'admin@quietstudy.com',
  address text not null default 'Central Library Hall, 2nd Floor, Campus Complex',
  break_limit_minutes int not null default 30,
  updated_at timestamptz not null default now()
);

-- Insert default library settings if missing
insert into public.library_settings (id, name, upi_id, upi_name, monthly_default_fee, support_email, address)
values (1, 'QuietStudy Library', 'quietstudy@upi', 'QuietStudy Library Admin', 800, 'admin@quietstudy.com', 'Central Library Hall, 2nd Floor, Campus Complex')
on conflict (id) do nothing;

-- 6. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.seats enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.fee_records enable row level security;
alter table public.library_settings enable row level security;

-- Profiles: Anyone authenticated can read profiles; Users can update own profile; Admins can manage all
create policy "Allow read profiles" on public.profiles
  for select using (auth.role() = 'authenticated');

create policy "Allow self update profile" on public.profiles
  for update using (auth.uid() = id);

-- Seats: Anyone can read seats (live map view)
create policy "Allow public read seats" on public.seats
  for select using (true);

create policy "Allow authenticated update seats" on public.seats
  for update using (auth.role() = 'authenticated');

-- Attendance: Users can view own sessions; Admins can view all
create policy "Allow select own sessions" on public.attendance_sessions
  for select using (auth.uid() = user_id or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "Allow insert own sessions" on public.attendance_sessions
  for insert with check (auth.uid() = user_id or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "Allow update own sessions" on public.attendance_sessions
  for update using (auth.uid() = user_id or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Fee Records: Students can view own; Admins can manage all
create policy "Allow select fee records" on public.fee_records
  for select using (auth.uid() = user_id or exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "Allow admin manage fees" on public.fee_records
  for all using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Library settings: Anyone can read
create policy "Allow read settings" on public.library_settings
  for select using (true);


-- 7. ATOMIC FUNCTIONS FOR SEAT ALLOCATION

-- A) Atomic Check-In
create or replace function public.check_in_seat(
  p_seat_id text,
  p_user_id uuid,
  p_qr_token text default null
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat record;
  v_user record;
  v_session_id uuid;
  v_now timestamptz := now();
begin
  -- Row-lock the target seat to eliminate race conditions
  select * into v_seat
  from public.seats
  where id = p_seat_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  -- Validate QR token if provided
  if p_qr_token is not null and p_qr_token <> '' and v_seat.qr_token <> p_qr_token then
    return json_build_object('success', false, 'error', 'Invalid or expired QR token for this desk.');
  end if;

  -- Desk under maintenance
  if v_seat.status = 'maintenance' then
    return json_build_object('success', false, 'error', 'This desk is currently out of service / under maintenance.');
  end if;

  -- Desk already occupied by the SAME user
  if (v_seat.status in ('occupied', 'break')) and v_seat.current_user_id = p_user_id then
    return json_build_object(
      'success', true,
      'already_checked_in', true,
      'seat_id', v_seat.id,
      'seat_number', v_seat.seat_number,
      'status', v_seat.status,
      'break_started_at', v_seat.break_started_at,
      'session_started_at', v_seat.session_started_at
    );
  end if;

  -- Desk occupied by ANOTHER user
  if (v_seat.status in ('occupied', 'break')) and v_seat.current_user_id <> p_user_id then
    return json_build_object(
      'success', false,
      'occupied_by_other', true,
      'error', 'Seat is already occupied. Please pick a vacant desk.',
      'seat_number', v_seat.seat_number,
      'current_user_name', coalesce(v_seat.current_user_name, 'Another student'),
      'session_started_at', v_seat.session_started_at
    );
  end if;

  -- Vacate any other desk the user might have left open
  update public.seats
  set status = 'vacant',
      current_user_id = null,
      current_user_name = null,
      current_user_email = null,
      break_started_at = null,
      session_started_at = null,
      updated_at = v_now
  where current_user_id = p_user_id and id <> p_seat_id;

  update public.attendance_sessions
  set check_out = v_now,
      status = 'completed',
      total_minutes = greatest(1, round(extract(epoch from (v_now - check_in))/60)::integer)
  where user_id = p_user_id and status in ('active', 'break');

  -- Fetch user profile details
  select full_name, email into v_user
  from public.profiles
  where id = p_user_id;

  -- Lock and allocate seat
  update public.seats
  set status = 'occupied',
      current_user_id = p_user_id,
      current_user_name = coalesce(v_user.full_name, 'Student'),
      current_user_email = v_user.email,
      break_started_at = null,
      session_started_at = v_now,
      updated_at = v_now
  where id = p_seat_id;

  -- Record attendance session
  insert into public.attendance_sessions (
    seat_id, seat_number, user_id, user_name, user_email, check_in, status
  ) values (
    v_seat.id,
    v_seat.seat_number,
    p_user_id,
    coalesce(v_user.full_name, 'Student'),
    v_user.email,
    v_now,
    'active'
  ) returning id into v_session_id;

  return json_build_object(
    'success', true,
    'message', 'Checked in successfully',
    'session_id', v_session_id,
    'seat_id', v_seat.id,
    'seat_number', v_seat.seat_number,
    'zone', v_seat.zone,
    'user_name', coalesce(v_user.full_name, 'Student'),
    'user_email', v_user.email,
    'check_in', v_now
  );
end;
$$;


-- B) Atomic Step Out / Break (30 min reservation)
create or replace function public.step_out_seat(
  p_seat_id text,
  p_user_id uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat record;
  v_now timestamptz := now();
begin
  select * into v_seat
  from public.seats
  where id = p_seat_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  if v_seat.current_user_id <> p_user_id then
    return json_build_object('success', false, 'error', 'You are not the occupant of this seat');
  end if;

  update public.seats
  set status = 'break',
      break_started_at = v_now,
      updated_at = v_now
  where id = p_seat_id;

  update public.attendance_sessions
  set status = 'break'
  where seat_id = p_seat_id and user_id = p_user_id and status = 'active';

  return json_build_object(
    'success', true,
    'message', 'Break started. Seat is reserved for 30 minutes.',
    'break_started_at', v_now
  );
end;
$$;


-- C) Atomic Resume Session (from Break)
create or replace function public.resume_seat(
  p_seat_id text,
  p_user_id uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat record;
  v_now timestamptz := now();
  v_break_duration integer := 0;
begin
  select * into v_seat
  from public.seats
  where id = p_seat_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  if v_seat.current_user_id <> p_user_id then
    return json_build_object('success', false, 'error', 'You are not the occupant of this seat');
  end if;

  if v_seat.break_started_at is not null then
    v_break_duration := round(extract(epoch from (v_now - v_seat.break_started_at))/60)::integer;
  end if;

  update public.seats
  set status = 'occupied',
      break_started_at = null,
      updated_at = v_now
  where id = p_seat_id;

  update public.attendance_sessions
  set status = 'active',
      break_minutes = break_minutes + v_break_duration
  where seat_id = p_seat_id and user_id = p_user_id and status = 'break';

  return json_build_object(
    'success', true,
    'message', 'Session resumed.',
    'break_minutes_added', v_break_duration
  );
end;
$$;


-- D) Atomic Check-Out (Releases seat to vacant, completes attendance)
create or replace function public.check_out_seat(
  p_seat_id text,
  p_user_id uuid,
  p_is_admin boolean default false
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat record;
  v_now timestamptz := now();
  v_session record;
  v_total_minutes integer := 0;
begin
  select * into v_seat
  from public.seats
  where id = p_seat_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  if not p_is_admin and v_seat.current_user_id <> p_user_id then
    return json_build_object('success', false, 'error', 'You do not hold this seat reservation');
  end if;

  -- Find active or break session
  select * into v_session
  from public.attendance_sessions
  where seat_id = p_seat_id
    and (v_seat.current_user_id is not null and user_id = v_seat.current_user_id)
    and status in ('active', 'break')
  order by check_in desc
  limit 1;

  if found then
    v_total_minutes := greatest(1, round(extract(epoch from (v_now - v_session.check_in))/60)::integer);
    update public.attendance_sessions
    set check_out = v_now,
        status = 'completed',
        total_minutes = v_total_minutes
    where id = v_session.id;
  end if;

  -- Reset seat to vacant
  update public.seats
  set status = 'vacant',
      current_user_id = null,
      current_user_name = null,
      current_user_email = null,
      break_started_at = null,
      session_started_at = null,
      updated_at = v_now
  where id = p_seat_id;

  return json_build_object(
    'success', true,
    'message', 'Checked out successfully. Desk released.',
    'seat_id', v_seat.id,
    'total_minutes', v_total_minutes
  );
end;
$$;


-- E) Admin Manual Override
create or replace function public.admin_override_seat(
  p_seat_id text,
  p_new_status text,
  p_admin_id uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_is_admin boolean;
  v_seat record;
  v_now timestamptz := now();
begin
  select (role = 'admin') into v_is_admin from public.profiles where id = p_admin_id;
  if not coalesce(v_is_admin, false) then
    return json_build_object('success', false, 'error', 'Admin privileges required');
  end if;

  select * into v_seat from public.seats where id = p_seat_id for update;
  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  -- If forcing vacant or maintenance, close open session
  if p_new_status in ('vacant', 'maintenance') and v_seat.current_user_id is not null then
    update public.attendance_sessions
    set check_out = v_now,
        status = 'completed',
        total_minutes = greatest(1, round(extract(epoch from (v_now - check_in))/60)::integer)
    where seat_id = p_seat_id and status in ('active', 'break');

    update public.seats
    set status = p_new_status,
        current_user_id = null,
        current_user_name = null,
        current_user_email = null,
        break_started_at = null,
        session_started_at = null,
        updated_at = v_now
    where id = p_seat_id;
  else
    update public.seats
    set status = p_new_status,
        updated_at = v_now
    where id = p_seat_id;
  end if;

  return json_build_object('success', true, 'message', 'Seat status updated successfully');
end;
$$;

-- Enable Realtime publication on seats
alter publication supabase_realtime add table public.seats;

-- 8. AUTOMATIC USER -> PROFILE TRIGGER
-- Whenever a user is created in Supabase Auth (auth.users), automatically insert into public.profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill existing auth.users into public.profiles
insert into public.profiles (id, email, full_name, role)
select 
  id, 
  email, 
  coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), 
  'student'
from auth.users
on conflict (id) do nothing;
