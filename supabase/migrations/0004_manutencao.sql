-- Fase 2: equipamentos e manutenções (mini-CMMS) + vínculo com compras.
create table equipamentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0),
  tag text,            -- opcional; única quando informada
  setor text,
  observacoes text
);
create unique index equipamentos_tag_unica on equipamentos (lower(tag)) where tag is not null and tag <> '';

create table manutencoes (
  id uuid primary key default gen_random_uuid(),
  equipamento_id uuid not null references equipamentos(id) on delete restrict,
  titulo text not null check (length(trim(titulo)) > 0),
  tipo text not null default 'corretiva' check (tipo in ('corretiva', 'preventiva', 'preditiva', 'melhoria')),
  status text not null default 'aberta' check (status in ('aberta', 'em_andamento', 'concluida')),
  parada_inicio timestamptz,
  parada_fim timestamptz,
  descricao text,
  causa text,
  execucao text not null default 'interna' check (execucao in ('interna', 'externa', 'mista')),
  executado_por text,  -- opcional
  fornecedor_id uuid,  -- FK na migration 0005
  horas_internas numeric check (horas_internas >= 0),
  custo_mao_obra numeric check (custo_mao_obra >= 0),
  custo_servico_externo numeric check (custo_servico_externo >= 0),
  criada_em timestamptz not null default now()
);
create index manutencoes_equipamento_idx on manutencoes (equipamento_id);

create table manutencao_log (
  id uuid primary key default gen_random_uuid(),
  manutencao_id uuid not null references manutencoes(id) on delete cascade,
  registrado_em timestamptz not null default now(),
  texto text not null check (length(trim(texto)) > 0)
);
create index manutencao_log_idx on manutencao_log (manutencao_id);

alter table solicitacoes add constraint solicitacoes_manutencao_fk
  foreign key (manutencao_id) references manutencoes(id) on delete set null;
create index solicitacoes_manutencao_idx on solicitacoes (manutencao_id);

create function validar_parada() returns trigger language plpgsql as $$
begin
  if new.parada_fim is not null and new.parada_inicio is null then
    raise exception 'Informe o início da parada antes do fim';
  end if;
  if new.parada_fim is not null and new.parada_fim < new.parada_inicio then
    raise exception 'O fim da parada é anterior ao início';
  end if;
  return new;
end $$;
create trigger manutencoes_validar_parada before insert or update on manutencoes
  for each row execute function validar_parada();

create view v_manutencoes with (security_invoker = true) as
select m.id,
       case when m.parada_inicio is null then null
            else round((extract(epoch from (coalesce(m.parada_fim, now()) - m.parada_inicio)) / 3600)::numeric, 2) end as tempo_parado_horas,
       (m.parada_inicio is not null and m.parada_fim is null) as em_andamento,
       p.custo_pecas,
       p.custo_pecas + coalesce(m.custo_mao_obra, 0) + coalesce(m.custo_servico_externo, 0) as custo_total
from manutencoes m
cross join lateral (
  select coalesce(sum(i.valor_unitario * i.quantidade), 0) as custo_pecas
  from solicitacoes s join itens i on i.solicitacao_id = s.id
  where s.manutencao_id = m.id and i.valor_unitario is not null
) p;

create view v_manutencao_timeline with (security_invoker = true) as
select m.id as manutencao_id, m.parada_inicio as quando, 'parada'::text as tipo, 'Parada iniciada'::text as texto
  from manutencoes m where m.parada_inicio is not null
union all
select m.id, m.parada_fim, 'parada', 'Parada encerrada' from manutencoes m where m.parada_fim is not null
union all
select l.manutencao_id, l.registrado_em, 'log', l.texto from manutencao_log l
union all
select s.manutencao_id, s.data_solicitacao::timestamp at time zone 'America/Sao_Paulo', 'compra', 'Compra aberta: ' || s.referencia
  from solicitacoes s where s.manutencao_id is not null
union all
select s.manutencao_id, f.data::timestamp at time zone 'America/Sao_Paulo', 'followup',
       'Follow-up (' || coalesce(f.com_quem, '—') || ') em ' || s.referencia || ': ' || coalesce(f.resposta, 'sem resposta registrada')
  from followups f join solicitacoes s on s.id = f.solicitacao_id where s.manutencao_id is not null
union all
select s.manutencao_id, r.data::timestamp at time zone 'America/Sao_Paulo', 'recebimento',
       'Recebido ' || r.quantidade || ' de ' || i.descricao || ' (' || s.referencia || ')'
  from recebimentos r join itens i on i.id = r.item_id join solicitacoes s on s.id = i.solicitacao_id
  where s.manutencao_id is not null;

do $$
declare t text;
begin
  foreach t in array array['equipamentos','manutencoes','manutencao_log'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all to authenticated using (true) with check (true)', t || '_autenticado', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
grant select on v_manutencoes, v_manutencao_timeline to authenticated;
