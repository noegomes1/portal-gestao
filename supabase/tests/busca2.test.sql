\set ON_ERROR_STOP on
begin;
insert into equipamentos (id, nome, tag) values ('00000000-0000-0000-0000-0000000000e1','Prensa hidráulica','PR-01');
insert into manutencoes (id, equipamento_id, titulo) values ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000e1','Vazamento no cilindro');
insert into solicitacoes (id, origem, referencia, data_solicitacao, manutencao_id) values ('00000000-0000-0000-0000-0000000000f1','erp','REQ-55','2026-11-10','00000000-0000-0000-0000-0000000000d1');
insert into itens (solicitacao_id, descricao, quantidade) values ('00000000-0000-0000-0000-0000000000f1','Vedação do cilindro',1);
insert into fornecedores (nome, tipo_servico) values ('Hidrotec','Manutenção hidráulica');
create function pg_temp.n(q text, t text) returns int language sql as $$ select count(*)::int from buscar_demandas(q) where tipo = t $$;
do $$ begin
  if pg_temp.n('pr-0','manutencao') < 1 then raise exception 'TAG parcial'; end if;
  if pg_temp.n('hidraulica','manutencao') < 1 then raise exception 'nome do equipamento sem acento'; end if;
  if pg_temp.n('prensa hidraulika','manutencao') < 1 and pg_temp.n('prensa','manutencao') < 1 then raise exception 'prensa'; end if;
  if pg_temp.n('hidraulica','fornecedor') < 1 then raise exception 'fornecedor por tipo de serviço'; end if;
  if (select resumo from buscar_demandas('REQ-55') where tipo='solicitacao') not like '%Ligada à manutenção: Vazamento no cilindro%' then raise exception 'resumo da compra ligada'; end if;
  if (select count(*) from buscar_demandas('')) <> 0 then raise exception 'busca vazia'; end if;
end $$;
rollback;
select 'OK busca2' as resultado;
