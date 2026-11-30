-- Testes SQL simples (sem pgTAP). Rodar com supabase/tests/run.sh
\set ON_ERROR_STOP on
begin;

create or replace function pg_temp.expect_error(sql text, fragment text) returns void
language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    if position(fragment in sqlerrm) = 0 then
      raise exception 'erro inesperado: % (esperado conter: %)', sqlerrm, fragment;
    end if;
    return;
  end;
  raise exception 'esperava erro contendo: %', fragment;
end $$;

create or replace function pg_temp.assert_eq(actual text, expected text, label text) returns void
language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'FALHOU %: obtido=% esperado=%', label, actual, expected;
  end if;
end $$;

-- fixtures
insert into solicitacoes (id, origem, referencia, data_solicitacao)
values ('00000000-0000-0000-0000-0000000000a1', 'erp', 'REQ-1', '2026-11-10');
insert into itens (id, solicitacao_id, descricao, quantidade) values
 ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'Rolamento 6205', 10),
 ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a1', 'Correia A42', 4);

-- aberta sem recebimento
select pg_temp.assert_eq((select status from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), 'aberta', 'status aberta');

-- parcial
insert into recebimentos (item_id, data, quantidade) values ('00000000-0000-0000-0000-0000000000b1', '2026-11-20', 4);
select pg_temp.assert_eq((select status from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), 'parcial', 'status parcial');
select pg_temp.assert_eq((select saldo::text from v_itens_saldo where item_id='00000000-0000-0000-0000-0000000000b1'), '6', 'saldo item 1');
select pg_temp.assert_eq((select lead_time_primeiro_dias::text from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), '10', 'lead time primeiro');
select pg_temp.assert_eq((select lead_time_total_dias::text from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), null, 'lead time total ainda nulo');

-- recebida
insert into recebimentos (item_id, data, quantidade) values
 ('00000000-0000-0000-0000-0000000000b1', '2026-11-25', 6),
 ('00000000-0000-0000-0000-0000000000b2', '2026-11-30', 4);
select pg_temp.assert_eq((select status from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), 'recebida', 'status recebida');
select pg_temp.assert_eq((select lead_time_total_dias::text from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), '20', 'lead time total');

-- encerrada manualmente
update solicitacoes set encerrada_em = '2026-12-01' where id='00000000-0000-0000-0000-0000000000a1';
select pg_temp.assert_eq((select status from v_solicitacoes where id='00000000-0000-0000-0000-0000000000a1'), 'encerrada', 'status encerrada');

-- recebimento acima do saldo
select pg_temp.expect_error($$insert into recebimentos (item_id, data, quantidade) values ('00000000-0000-0000-0000-0000000000b2','2026-12-02',1)$$, 'excede o saldo');
-- recebimento antes da data da solicitação
insert into solicitacoes (id, origem, referencia, data_solicitacao) values ('00000000-0000-0000-0000-0000000000a2','email','Pedido de lixas','2026-11-10');
insert into itens (id, solicitacao_id, descricao, quantidade) values ('00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000a2','Lixa 120',50);
select pg_temp.expect_error($$insert into recebimentos (item_id, data, quantidade) values ('00000000-0000-0000-0000-0000000000b3','2026-11-09',1)$$, 'anterior à data da solicitação');
-- requisição ERP duplicada; e-mail pode repetir
select pg_temp.expect_error($$insert into solicitacoes (origem, referencia, data_solicitacao) values ('erp','REQ-1','2026-11-11')$$, 'duplicate');
insert into solicitacoes (origem, referencia, data_solicitacao) values ('email','Pedido de lixas','2026-11-12');
-- item sem valor e solicitação sem categoria já salvaram acima (colunas opcionais)

rollback;
select 'OK compras' as resultado;
