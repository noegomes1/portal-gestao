\set ON_ERROR_STOP on
begin;
insert into solicitacoes (id, origem, referencia, descricao, data_solicitacao)
values ('00000000-0000-0000-0000-0000000000c1','erp','REQ-12345','Compra para prensa','2026-11-10');
insert into itens (solicitacao_id, descricao, quantidade) values ('00000000-0000-0000-0000-0000000000c1','Rolamento 6205 selado',10);
create function pg_temp.n(q text) returns int language sql as $$ select count(*)::int from buscar_demandas(q) $$;
do $$ begin
  if pg_temp.n('12345') < 1 then raise exception 'número completo'; end if;
  if pg_temp.n('234') < 1 then raise exception 'número parcial'; end if;
  if pg_temp.n('ROLAMENTO') < 1 then raise exception 'caixa'; end if;
  if pg_temp.n('rolamênto') < 1 then raise exception 'acento'; end if;
  if pg_temp.n('rolamneto') < 1 then raise exception 'erro de digitação'; end if;
  if pg_temp.n('') <> 0 then raise exception 'vazio'; end if;
  if pg_temp.n('   ') <> 0 then raise exception 'espaços'; end if;
  if pg_temp.n('xyzabc') <> 0 then raise exception 'sem resultado'; end if;
end $$;
rollback;
select 'OK busca' as resultado;
