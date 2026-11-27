-- Esquema exclusivo del SMA Definitivo.
-- No se agrega a supabase/migrations porque ese directorio pertenece a LumoStudy.

create table if not exists public.asr_sma_exam_sessions (
  id uuid primary key default gen_random_uuid(),
  external_session_id text not null unique,
  user_ref text,
  course_id text not null,
  course_title text not null,
  unit_id text,
  unit_title text,
  exam_number integer not null check (exam_number > 0),
  provider text not null,
  model text,
  status text not null default 'started' check (status in ('started', 'closed', 'abandoned')),
  planned_count integer not null default 0 check (planned_count >= 0),
  answered_count integer not null default 0 check (answered_count >= 0),
  coverage_complete boolean not null default false,
  demonstrated_item_ids jsonb not null default '[]'::jsonb,
  demonstrated_bridge_ids jsonb not null default '[]'::jsonb,
  unresolved_item_ids jsonb not null default '[]'::jsonb,
  unresolved_bridge_ids jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_asr_sma_sessions_course
  on public.asr_sma_exam_sessions (course_id, unit_id, exam_number desc, created_at desc);

create table if not exists public.asr_sma_exam_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.asr_sma_exam_sessions(id) on delete cascade,
  course_id text not null,
  unit_id text,
  question_id text not null,
  position integer not null check (position > 0),
  role text not null check (role in ('targeted', 'integration')),
  prompt text not null,
  format text not null default 'open',
  choices jsonb not null default '[]'::jsonb,
  scenario_key text not null,
  source_lesson_ids jsonb not null default '[]'::jsonb,
  coverage_item_ids jsonb not null default '[]'::jsonb,
  coverage_bridge_ids jsonb not null default '[]'::jsonb,
  criteria jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (session_id, position),
  unique (session_id, question_id)
);

create index if not exists idx_asr_sma_questions_history
  on public.asr_sma_exam_questions (course_id, unit_id, question_id, scenario_key);

create table if not exists public.asr_sma_exam_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.asr_sma_exam_sessions(id) on delete cascade,
  question_row_id uuid not null references public.asr_sma_exam_questions(id) on delete cascade,
  question_id text not null,
  response_text text not null,
  verdict text not null check (verdict in ('demonstrated', 'partial', 'incorrect', 'unclear')),
  reason text not null default '',
  criteria jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  unique (session_id, question_row_id)
);

create index if not exists idx_asr_sma_answers_session
  on public.asr_sma_exam_answers (session_id, submitted_at);

alter table public.asr_sma_exam_sessions enable row level security;
alter table public.asr_sma_exam_questions enable row level security;
alter table public.asr_sma_exam_answers enable row level security;
