-- Persistencia oficial del SMA Definitivo en el proyecto ASR.
-- No depende de courses, units ni de ninguna tabla de LumoStudy: esas tablas
-- solo se leen desde LumoStudy y el resultado del SMA vive aquí.

create table if not exists public.asr_sma_official_unit_knowledge_masters (
  id varchar(128) primary key,
  course_id varchar(128) not null,
  unit_id varchar(128) not null,
  version integer not null check (version > 0),
  generator_version varchar(64) not null,
  provider varchar(64) not null default 'nvidia',
  model text not null,
  source_fingerprint text not null,
  status varchar(32) not null check (status in ('ready', 'stale', 'error')),
  generated_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  error_message text,
  included_lesson_ids jsonb not null default '[]'::jsonb,
  concepts jsonb not null default '[]'::jsonb,
  bridges jsonb not null default '[]'::jsonb,
  antipatterns jsonb not null default '[]'::jsonb,
  rubric jsonb not null default '{}'::jsonb,
  transfer_contexts jsonb not null default '[]'::jsonb,
  coverage jsonb not null default '{}'::jsonb,
  source_fragment_overlap_hashes jsonb not null default '{}'::jsonb,
  is_current boolean not null default false,
  constraint uq_asr_sma_master_version unique (course_id, unit_id, version)
);

create unique index if not exists uq_asr_sma_current_master
  on public.asr_sma_official_unit_knowledge_masters (course_id, unit_id)
  where is_current = true;

create index if not exists idx_asr_sma_masters_unit
  on public.asr_sma_official_unit_knowledge_masters (course_id, unit_id, updated_at desc);

create table if not exists public.asr_sma_official_exam_packages (
  id varchar(128) primary key,
  course_id varchar(128) not null,
  unit_id varchar(128) not null,
  master_id varchar(128),
  master_version integer,
  method_id varchar(128) not null,
  method_version varchar(64) not null,
  method_ids jsonb not null default '[]'::jsonb,
  method_plan jsonb not null default '{}'::jsonb,
  generator_version varchar(64) not null,
  evaluator_version varchar(64) not null,
  provider varchar(64) not null default 'nvidia',
  model text not null,
  source_fingerprint text not null,
  status varchar(32) not null check (status in ('ready', 'stale', 'error')),
  generated_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  error_message text,
  included_lesson_ids jsonb not null default '[]'::jsonb,
  case_title text not null default '',
  case_narrative text not null default '',
  selection_reason text not null default '',
  scenario_keys jsonb not null default '[]'::jsonb,
  coverage jsonb not null default '{}'::jsonb,
  is_current boolean not null default false,
  version integer not null check (version > 0),
  constraint uq_asr_sma_package_version unique (course_id, unit_id, version),
  constraint fk_asr_sma_package_master foreign key (master_id)
    references public.asr_sma_official_unit_knowledge_masters(id)
    on delete set null
);

create unique index if not exists uq_asr_sma_current_package
  on public.asr_sma_official_exam_packages (course_id, unit_id)
  where is_current = true;

create index if not exists idx_asr_sma_packages_unit
  on public.asr_sma_official_exam_packages (course_id, unit_id, updated_at desc);

create table if not exists public.asr_sma_official_exam_interactions (
  id varchar(128) primary key,
  package_id varchar(128) not null references public.asr_sma_official_exam_packages(id) on delete cascade,
  course_id varchar(128) not null,
  unit_id varchar(128) not null,
  position integer not null check (position > 0),
  interaction_type varchar(32) not null check (interaction_type in ('chat')),
  prompt text not null,
  title text,
  stimulus text,
  choices jsonb not null default '[]'::jsonb,
  correct_choice_id varchar(8),
  response_instruction text,
  scenario_key varchar(128),
  method_id varchar(128),
  method_version varchar(64),
  coverage_item_ids jsonb not null default '[]'::jsonb,
  required_lesson_ids jsonb not null default '[]'::jsonb,
  source_fragment_ids jsonb not null default '[]'::jsonb,
  rubric jsonb not null default '[]'::jsonb,
  reference_answer_outline jsonb not null default '[]'::jsonb,
  constraint uq_asr_sma_interaction_position unique (package_id, position)
);

create index if not exists idx_asr_sma_interactions_package
  on public.asr_sma_official_exam_interactions (package_id, position);

create table if not exists public.asr_sma_official_exam_attempts (
  id varchar(128) primary key,
  course_id varchar(128) not null,
  unit_id varchar(128) not null,
  package_id varchar(128) not null references public.asr_sma_official_exam_packages(id) on delete cascade,
  method_id varchar(128) not null,
  method_version varchar(64) not null,
  profile_id varchar(128) not null default 'default-profile',
  status varchar(32) not null check (status in ('in_progress', 'completed', 'abandoned')),
  interaction_ids jsonb not null default '[]'::jsonb,
  current_interaction_index integer not null default 0 check (current_interaction_index >= 0),
  evaluated_coverage_item_ids jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  final_score double precision check (final_score is null or (final_score >= 0.0 and final_score <= 1.0)),
  final_verdict varchar(32) check (final_verdict is null or final_verdict in ('passed', 'needs_reinforcement'))
);

create index if not exists idx_asr_sma_attempts_unit
  on public.asr_sma_official_exam_attempts (course_id, unit_id, started_at desc);

create table if not exists public.asr_sma_official_exam_answers (
  id varchar(128) primary key,
  attempt_id varchar(128) not null references public.asr_sma_official_exam_attempts(id) on delete cascade,
  interaction_id varchar(128) not null references public.asr_sma_official_exam_interactions(id) on delete cascade,
  submission_key varchar(256) not null,
  response_text text not null,
  status varchar(32) not null check (status in ('submitted', 'evaluating', 'evaluated', 'error')),
  submitted_at timestamptz not null default now(),
  constraint uq_asr_sma_answer_submission unique (attempt_id, submission_key),
  constraint uq_asr_sma_answer_interaction unique (attempt_id, interaction_id)
);

create index if not exists idx_asr_sma_answers_attempt
  on public.asr_sma_official_exam_answers (attempt_id, submitted_at);

create table if not exists public.asr_sma_official_exam_evaluations (
  id varchar(128) primary key,
  answer_id varchar(128) not null unique references public.asr_sma_official_exam_answers(id) on delete cascade,
  verdict varchar(32) not null check (verdict in ('complete', 'partial', 'insufficient', 'incorrect')),
  score double precision not null check (score >= 0.0 and score <= 1.0),
  strengths text not null,
  gaps text not null,
  feedback text not null,
  evaluated_coverage_item_ids jsonb not null default '[]'::jsonb,
  evaluator_version varchar(64) not null,
  model text not null,
  source_fragment_ids jsonb not null default '[]'::jsonb,
  evaluated_at timestamptz not null default now()
);

create or replace function public.asr_sma_official_save_answer_evaluation_atomic(
  p_attempt_id varchar,
  p_interaction_id varchar,
  p_answer_id varchar,
  p_submission_key varchar,
  p_response_text text,
  p_evaluation_id varchar,
  p_verdict varchar,
  p_score double precision,
  p_strengths text,
  p_gaps text,
  p_feedback text,
  p_evaluated_coverage_item_ids jsonb,
  p_evaluator_version varchar,
  p_model text,
  p_source_fragment_ids jsonb,
  p_evaluated_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.asr_sma_official_exam_attempts%rowtype;
  v_answer public.asr_sma_official_exam_answers%rowtype;
  v_expected_interaction_id text;
  v_next_index integer;
  v_completed boolean;
  v_final_score double precision;
  v_coverage jsonb;
begin
  select * into v_attempt
  from public.asr_sma_official_exam_attempts
  where id = p_attempt_id
  for update;

  if not found then
    raise exception 'Intento SMA no encontrado.';
  end if;

  select * into v_answer
  from public.asr_sma_official_exam_answers
  where attempt_id = p_attempt_id
    and interaction_id = p_interaction_id;

  if found and exists (
    select 1 from public.asr_sma_official_exam_evaluations
    where answer_id = v_answer.id
  ) then
    return;
  end if;

  if v_attempt.status <> 'in_progress' then
    raise exception 'El intento SMA ya no está en progreso.';
  end if;

  v_expected_interaction_id := v_attempt.interaction_ids ->> v_attempt.current_interaction_index;
  if v_expected_interaction_id is distinct from p_interaction_id then
    raise exception 'La interacción no es la pregunta actual del intento SMA.';
  end if;

  if v_answer.id is null then
    insert into public.asr_sma_official_exam_answers (
      id, attempt_id, interaction_id, submission_key, response_text, status
    ) values (
      p_answer_id, p_attempt_id, p_interaction_id, p_submission_key, p_response_text, 'evaluating'
    )
    returning * into v_answer;
  elsif v_answer.submission_key <> p_submission_key or v_answer.response_text <> p_response_text then
    raise exception 'La respuesta existente no coincide con la repetición recibida.';
  end if;

  insert into public.asr_sma_official_exam_evaluations (
    id, answer_id, verdict, score, strengths, gaps, feedback,
    evaluated_coverage_item_ids, evaluator_version, model, source_fragment_ids, evaluated_at
  ) values (
    p_evaluation_id, v_answer.id, p_verdict, p_score, p_strengths, p_gaps, p_feedback,
    coalesce(p_evaluated_coverage_item_ids, '[]'::jsonb), p_evaluator_version,
    p_model, coalesce(p_source_fragment_ids, '[]'::jsonb), p_evaluated_at
  );

  update public.asr_sma_official_exam_answers
  set status = 'evaluated'
  where id = v_answer.id;

  select coalesce(jsonb_agg(value order by value), '[]'::jsonb)
  into v_coverage
  from (
    select distinct value
    from jsonb_array_elements_text(
      coalesce(v_attempt.evaluated_coverage_item_ids, '[]'::jsonb)
      || coalesce(p_evaluated_coverage_item_ids, '[]'::jsonb)
    )
  ) as coverage_values;

  v_next_index := least(
    jsonb_array_length(v_attempt.interaction_ids),
    v_attempt.current_interaction_index + 1
  );
  v_completed := v_next_index >= jsonb_array_length(v_attempt.interaction_ids);

  if v_completed then
    select avg(evaluation.score) into v_final_score
    from public.asr_sma_official_exam_answers as answer
    join public.asr_sma_official_exam_evaluations as evaluation
      on evaluation.answer_id = answer.id
    where answer.attempt_id = p_attempt_id;
  end if;

  update public.asr_sma_official_exam_attempts
  set current_interaction_index = v_next_index,
      evaluated_coverage_item_ids = v_coverage,
      status = case when v_completed then 'completed' else 'in_progress' end,
      completed_at = case when v_completed then now() else null end,
      final_score = case when v_completed then v_final_score else null end,
      final_verdict = case
        when not v_completed then null
        when v_final_score >= 0.7 then 'passed'
        else 'needs_reinforcement'
      end
  where id = p_attempt_id;
end;
$$;

revoke all on function public.asr_sma_official_save_answer_evaluation_atomic(
  varchar, varchar, varchar, varchar, text, varchar, varchar,
  double precision, text, text, text, jsonb, varchar, text, jsonb, timestamptz
) from public, anon, authenticated;

grant execute on function public.asr_sma_official_save_answer_evaluation_atomic(
  varchar, varchar, varchar, varchar, text, varchar, varchar,
  double precision, text, text, text, jsonb, varchar, text, jsonb, timestamptz
) to service_role;

alter table public.asr_sma_official_unit_knowledge_masters enable row level security;
alter table public.asr_sma_official_exam_packages enable row level security;
alter table public.asr_sma_official_exam_interactions enable row level security;
alter table public.asr_sma_official_exam_attempts enable row level security;
alter table public.asr_sma_official_exam_answers enable row level security;
alter table public.asr_sma_official_exam_evaluations enable row level security;
