\set ON_ERROR_STOP on
begin;
insert into equipamentos (id, nome) values ('00000000-0000-0000-0000-0000000000e1','Prensa');
insert into manutencoes (id, equipamento_id, titulo) values ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000e1','Parada');
do $$ declare v uuid; begin
  v := criar_solicitacao('{"origem":"erp","referencia":"REQ-V1","data_solicitacao":"2026-11-30","manutencao_id":"00000000-0000-0000-0000-0000000000d1","itens":[{"descricao":"Peça","quantidade":1}]}'::jsonb);
  if (select manutencao_id from solicitacoes where id=v) is distinct from '00000000-0000-0000-0000-0000000000d1'::uuid then raise exception 'ligada'; end if;
  update solicitacoes set manutencao_id = null where id = v;
  update solicitacoes set manutencao_id = '00000000-0000-0000-0000-0000000000d1' where id = v;
  begin perform criar_solicitacao('{"origem":"erp","referencia":"REQ-V2","data_solicitacao":"2026-11-30","manutencao_id":"00000000-0000-0000-0000-00000000dead","itens":[{"descricao":"X","quantidade":1}]}'::jsonb); raise exception 'aceitou manutenção inexistente';
  exception when foreign_key_violation then null; end;
end $$;
rollback;
select 'OK vinculo' as resultado;
