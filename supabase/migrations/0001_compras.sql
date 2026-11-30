-- Fase 1: compras. Regras de saldo, status e lead time vivem aqui (fonte única de verdade).
create extension if not exists pgcrypto;

create table categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0)
);

create table solicitacoes (
  id uuid primary key default gen_random_uuid(),
  origem text not null check (origem in ('erp', 'email')),
  referencia text not null check (length(trim(referencia)) > 0), -- nº da requisição (ERP) ou assunto (e-mail)
  descricao text,
  data_solicitacao date not null,
  categoria_id uuid references categorias(id) on delete set null,
  manutencao_id uuid, -- FK vem na Fase 2
  encerrada_em date,
  observacoes text,
  criada_em timestamptz not null default now()
);
create unique index solicitacoes_erp_unica on solicitacoes (referencia) where origem = 'erp';

create table itens (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id uuid not null references solicitacoes(id) on delete cascade,
  descricao text not null check (length(trim(descricao)) > 0),
  quantidade numeric not null check (quantidade > 0),
  unidade text,
  valor_unitario numeric check (valor_unitario >= 0)
);
create index itens_solicitacao_idx on itens (solicitacao_id);

create table recebimentos (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references itens(id) on delete cascade,
  data date not null,
  quantidade numeric not null check (quantidade > 0)
);
create index recebimentos_item_idx on recebimentos (item_id);

create table followups (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id uuid not null references solicitacoes(id) on delete cascade,
  data date not null,
  com_quem text,
  resposta text
);
create index followups_solicitacao_idx on followups (solicitacao_id);

-- Validação dos recebimentos
create function validar_recebimento() returns trigger language plpgsql as $$
declare
  v_qtd numeric;
  v_data date;
  v_ja numeric;
begin
  select i.quantidade, s.data_solicitacao into v_qtd, v_data
    from itens i join solicitacoes s on s.id = i.solicitacao_id where i.id = new.item_id;
  if new.data < v_data then
    raise exception 'Recebimento com data anterior à data da solicitação (%)', v_data;
  end if;
  select coalesce(sum(quantidade), 0) into v_ja from recebimentos
    where item_id = new.item_id and id is distinct from new.id;
  if v_ja + new.quantidade > v_qtd then
    raise exception 'Recebimento excede o saldo do item (saldo: %)', v_qtd - v_ja;
  end if;
  return new;
end $$;
create trigger recebimentos_validar before insert or update on recebimentos
  for each row execute function validar_recebimento();

-- Views
create view v_itens_saldo with (security_invoker = true) as
select i.id as item_id,
       coalesce(sum(r.quantidade), 0) as recebido,
       i.quantidade - coalesce(sum(r.quantidade), 0) as saldo
from itens i left join recebimentos r on r.item_id = i.id
group by i.id, i.quantidade;

create view v_solicitacoes with (security_invoker = true) as
with agg as (
  select s.id,
         count(i.id) as n_itens,
         count(i.id) filter (where sd.saldo <= 0) as n_itens_recebidos,
         coalesce(sum(sd.recebido), 0) as total_recebido,
         min(r.data) as primeiro_recebimento,
         max(r.data) as ultimo_recebimento
  from solicitacoes s
  left join itens i on i.solicitacao_id = s.id
  left join v_itens_saldo sd on sd.item_id = i.id
  left join recebimentos r on r.item_id = i.id
  group by s.id
)
select s.id,
       case
         when s.encerrada_em is not null then 'encerrada'
         when a.n_itens > 0 and a.n_itens_recebidos = a.n_itens then 'recebida'
         when a.total_recebido > 0 then 'parcial'
         else 'aberta'
       end as status,
       a.primeiro_recebimento,
       a.ultimo_recebimento,
       (a.primeiro_recebimento - s.data_solicitacao) as lead_time_primeiro_dias,
       case when a.n_itens > 0 and a.n_itens_recebidos = a.n_itens
            then (a.ultimo_recebimento - s.data_solicitacao) end as lead_time_total_dias,
       (select max(f.data) from followups f where f.solicitacao_id = s.id) as ultimo_followup
from solicitacoes s join agg a on a.id = s.id;

-- RLS: só usuário autenticado (o cadastro público fica desativado no Supabase Auth)
do $$
declare t text;
begin
  foreach t in array array['categorias','solicitacoes','itens','recebimentos','followups'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all to authenticated using (true) with check (true)', t || '_autenticado', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
grant select on v_itens_saldo, v_solicitacoes to authenticated;
