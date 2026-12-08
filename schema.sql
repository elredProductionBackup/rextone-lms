-- Run once in the Neon / Supabase SQL editor.
-- Edit quotas and holidays later from the table editor.

create table employees (
  email text primary key,
  name text,
  cl_quota numeric(4,1) not null default 12,
  pl_quota numeric(4,1) not null default 15,
  birthday date,
  joined_on date
);

create table leaves (
  id serial primary key,
  email text not null references employees(email),
  type text not null check (type in ('CL', 'PL')),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  days numeric(4,1) not null, -- 0.5 = half day
  half text check (half in ('first', 'second')), -- which half for a half day; null = full day(s)
  reason text,
  created_at timestamptz default now()
);

create table holidays (
  date date primary key,
  name text not null
);

-- One row per person per day, filled by the Slack Check in / Check out buttons.
create table attendance (
  email text not null references employees(email),
  date date not null,
  check_in timestamptz not null default now(),
  check_out timestamptz,
  primary key (email, date)
);

-- Example holidays (replace with your office list)
insert into holidays (date, name) values
  ('2026-12-25', 'Christmas'),
  ('2027-01-01', 'New Year'),
  ('2027-01-26', 'Republic Day');
