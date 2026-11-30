\set ON_ERROR_STOP on
begin;
do $$ declare v uuid; begin
  v := criar_solicitacao('{"origem":"erp","referencia":"REQ-9","data_solicitacao":"2026-11-30","itens":[{"descricao":"A","quantidade":2},{"descricao":"B","quantidade":1,"valor_unitario":"12.5"}]}'::jsonb);
  if (select count(*) from itens where solicitacao_id = v) <> 2 then raise exception 'itens'; end if;
  if (select status from v_solicitacoes where id = v) <> 'aberta' then raise exception 'status'; end if;
  begin perform criar_solicitacao('{"origem":"erp","referencia":"REQ-10","data_solicitacao":"2026-11-30","itens":[]}'::jsonb); raise exception 'aceitou sem itens';
  exception when others then if sqlerrm not like '%ao menos um item%' then raise; end if; end;
  begin perform criar_solicitacao('{"origem":"erp","referencia":"REQ-9","data_solicitacao":"2026-11-30","itens":[{"descricao":"A","quantidade":1}]}'::jsonb); raise exception 'aceitou duplicada';
  exception when unique_violation then null; end;
end $$;
rollback;
select 'OK criar' as resultado;
