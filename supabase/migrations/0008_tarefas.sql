-- Fase 3: tarefas com subações (prazo e status próprios) e busca por tarefas.
create table tarefas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(trim(titulo)) > 0),
  descricao text,
  prazo date,
  prioridade text check (prioridade in ('baixa', 'media', 'alta')),
  status text not null default 'a_fazer' check (status in ('a_fazer', 'em_andamento', 'concluida')),
  criada_em timestamptz not null default now(),
  concluida_em timestamptz
);
create table subacoes (
  id uuid primary key default gen_random_uuid(),
  tarefa_id uuid not null references tarefas(id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  prazo date,
  status text not null default 'a_fazer' check (status in ('a_fazer', 'em_andamento', 'concluida')),
  criada_em timestamptz not null default now(),
  concluida_em timestamptz
);
create index subacoes_tarefa_idx on subacoes (tarefa_id);
create index tarefas_status_idx on tarefas (status, prazo);

create function marcar_conclusao() returns trigger language plpgsql as $$
begin
  if new.status = 'concluida' then
    if tg_op = 'INSERT' or old.status is distinct from 'concluida' then new.concluida_em := now(); end if;
  else
    new.concluida_em := null;
  end if;
  return new;
end $$;
create trigger tarefas_conclusao before insert or update on tarefas for each row execute function marcar_conclusao();
create trigger subacoes_conclusao before insert or update on subacoes for each row execute function marcar_conclusao();

create view v_tarefas with (security_invoker = true) as
select t.id,
       count(s.id)::int as n_subacoes,
       count(s.id) filter (where s.status = 'concluida')::int as n_concluidas,
       min(s.prazo) filter (where s.status <> 'concluida') as proximo_prazo_subacao,
       (t.status <> 'concluida' and t.prazo is not null and t.prazo < (now() at time zone 'America/Sao_Paulo')::date) as atrasada,
       coalesce(bool_or(s.status <> 'concluida' and s.prazo is not null and s.prazo < (now() at time zone 'America/Sao_Paulo')::date), false) as subacao_atrasada
from tarefas t left join subacoes s on s.tarefa_id = t.id
group by t.id;

do $$
declare x text;
begin
  foreach x in array array['tarefas', 'subacoes'] loop
    execute format('alter table %I enable row level security', x);
    execute format('create policy %I on %I for all to authenticated using (true) with check (true)', x || '_autenticado', x);
    execute format('grant select, insert, update, delete on %I to authenticated', x);
  end loop;
end $$;
grant select on v_tarefas to authenticated;

create or replace function buscar_demandas(q text)
returns table (tipo text, id uuid, titulo text, status text, resumo text)
language sql stable security invoker set search_path = public, extensions as $$
  with t as (select unaccent(lower(trim(coalesce(q, '')))) as q),
  r as (
    select 'solicitacao'::text as tipo, s.id, s.referencia as titulo, v.status,
           concat_ws(' · ', s.descricao,
                     (select string_agg(i.descricao, ', ') from itens i where i.solicitacao_id = s.id),
                     case when m.id is not null then 'Ligada à manutenção: ' || m.titulo end) as resumo,
           s.data_solicitacao::timestamp as ordem
    from solicitacoes s
    join v_solicitacoes v on v.id = s.id
    left join manutencoes m on m.id = s.manutencao_id
    cross join t
    where t.q <> '' and (_casa(s.referencia, t.q) or _casa(s.descricao, t.q)
          or exists (select 1 from itens i where i.solicitacao_id = s.id and _casa(i.descricao, t.q)))
    union all
    select 'manutencao', m.id, m.titulo, m.status,
           concat_ws(' · ', e.nome || coalesce(' (' || nullif(e.tag, '') || ')', ''), m.descricao, m.causa),
           m.criada_em::timestamp
    from manutencoes m join equipamentos e on e.id = m.equipamento_id
    cross join t
    where t.q <> '' and (_casa(m.titulo, t.q) or _casa(m.descricao, t.q) or _casa(m.causa, t.q)
          or _casa(e.nome, t.q) or _casa(e.tag, t.q))
    union all
    select 'fornecedor', f.id, f.nome, null::text, concat_ws(' · ', f.tipo_servico, f.contato), now()::timestamp
    from fornecedores f cross join t
    where t.q <> '' and (_casa(f.nome, t.q) or _casa(f.tipo_servico, t.q))
    union all
    select 'tarefa', k.id, k.titulo, k.status,
           concat_ws(' · ', k.descricao, (select string_agg(s.titulo, ', ') from subacoes s where s.tarefa_id = k.id)),
           k.criada_em::timestamp
    from tarefas k cross join t
    where t.q <> '' and (_casa(k.titulo, t.q) or _casa(k.descricao, t.q)
          or exists (select 1 from subacoes s where s.tarefa_id = k.id and _casa(s.titulo, t.q)))
  )
  select r.tipo, r.id, r.titulo, r.status, r.resumo from r order by r.ordem desc;
$$;
