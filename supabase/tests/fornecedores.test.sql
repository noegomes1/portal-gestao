\set ON_ERROR_STOP on
begin;
create function pg_temp.erro(sql text, trecho text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if position(trecho in sqlerrm) = 0 then raise exception 'erro inesperado: % (esperado: %)', sqlerrm, trecho; end if; return;
  end;
  raise exception 'esperava erro contendo: %', trecho;
end $$;
insert into equipamentos (id, nome) values ('00000000-0000-0000-0000-0000000000e1','Prensa 1');
insert into fornecedores (id, nome, prazo_dias) values ('00000000-0000-0000-0000-0000000000a9','Usinagem Alfa', 5);
select pg_temp.erro($$insert into fornecedores (nome) values ('Usinagem Alfa')$$, 'duplicate');
select pg_temp.erro($$insert into fornecedores (nome, prazo_dias) values ('B', -1)$$, 'check');
select pg_temp.erro($$insert into fornecedor_servicos (fornecedor_id, descricao, preco) values ('00000000-0000-0000-0000-0000000000a9','Retífica',-5)$$, 'check');
insert into fornecedor_equipamentos values ('00000000-0000-0000-0000-0000000000a9','00000000-0000-0000-0000-0000000000e1');
select pg_temp.erro($$insert into fornecedor_equipamentos values ('00000000-0000-0000-0000-0000000000a9','00000000-0000-0000-0000-0000000000e1')$$, 'duplicate');
insert into manutencoes (id, equipamento_id, titulo, execucao, fornecedor_id, custo_servico_externo) values
 ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000e1','Retífica','externa','00000000-0000-0000-0000-0000000000a9',800),
 ('00000000-0000-0000-0000-0000000000d2','00000000-0000-0000-0000-0000000000e1','Interna','interna','00000000-0000-0000-0000-0000000000a9',999);
do $$ begin
  if (select n_manutencoes from v_fornecedores_historico where fornecedor_id='00000000-0000-0000-0000-0000000000a9') <> 1 then raise exception 'conta só externas/mistas'; end if;
  if (select custo_servico_total from v_fornecedores_historico where fornecedor_id='00000000-0000-0000-0000-0000000000a9') <> 800 then raise exception 'custo do histórico'; end if;
end $$;
delete from fornecedores where id='00000000-0000-0000-0000-0000000000a9';
do $$ begin
  if (select fornecedor_id from manutencoes where id='00000000-0000-0000-0000-0000000000d1') is not null then raise exception 'manutenção deveria ficar sem fornecedor'; end if;
end $$;
rollback;
select 'OK fornecedores' as resultado;
