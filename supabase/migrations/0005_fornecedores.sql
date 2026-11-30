create table fornecedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(trim(nome)) > 0),
  contato text,
  tipo_servico text,
  prazo_dias integer check (prazo_dias >= 0),
  condicoes_pagamento text,
  observacoes text
);
create table fornecedor_servicos (
  id uuid primary key default gen_random_uuid(),
  fornecedor_id uuid not null references fornecedores(id) on delete cascade,
  descricao text not null check (length(trim(descricao)) > 0),
  preco numeric check (preco >= 0)
);
create index fornecedor_servicos_idx on fornecedor_servicos (fornecedor_id);
create table fornecedor_equipamentos (
  fornecedor_id uuid not null references fornecedores(id) on delete cascade,
  equipamento_id uuid not null references equipamentos(id) on delete cascade,
  primary key (fornecedor_id, equipamento_id)
);
alter table manutencoes add constraint manutencoes_fornecedor_fk
  foreign key (fornecedor_id) references fornecedores(id) on delete set null;

create view v_fornecedores_historico with (security_invoker = true) as
select f.id as fornecedor_id,
       count(m.id) as n_manutencoes,
       coalesce(sum(m.custo_servico_externo), 0) as custo_servico_total
from fornecedores f
left join manutencoes m on m.fornecedor_id = f.id and m.execucao in ('externa', 'mista')
group by f.id;

do $$
declare t text;
begin
  foreach t in array array['fornecedores','fornecedor_servicos','fornecedor_equipamentos'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all to authenticated using (true) with check (true)', t || '_autenticado', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
grant select on v_fornecedores_historico to authenticated;
