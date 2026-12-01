\set ON_ERROR_STOP on
begin;
create function pg_temp.erro(sql text, trecho text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if position(trecho in sqlerrm) = 0 then raise exception 'erro inesperado: % (esperado: %)', sqlerrm, trecho; end if; return;
  end;
  raise exception 'esperava erro contendo: %', trecho;
end $$;
select pg_temp.erro($$insert into tarefas (titulo) values ('  ')$$, 'check');
select pg_temp.erro($$insert into tarefas (titulo, status) values ('x', 'feito')$$, 'check');
select pg_temp.erro($$insert into tarefas (titulo, prioridade) values ('x', 'urgente')$$, 'check');
insert into tarefas (id, titulo, descricao, prazo) values
 ('00000000-0000-0000-0000-0000000000f1', 'Revisar plano de lubrificação', 'Rever pontos da linha de dobra', current_date - 2),
 ('00000000-0000-0000-0000-0000000000f2', 'Sem prazo', null, null);
select pg_temp.erro($$insert into subacoes (tarefa_id, titulo) values ('00000000-0000-0000-0000-0000000000f1', '')$$, 'check');
select pg_temp.erro($$insert into subacoes (tarefa_id, titulo) values ('00000000-0000-0000-0000-0000000000ff', 'órfã')$$, 'foreign key');
insert into subacoes (id, tarefa_id, titulo, prazo, status) values
 ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'Levantar pontos de graxa', current_date - 1, 'a_fazer'),
 ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000f1', 'Cotar graxa especial', current_date + 5, 'concluida');
do $$ begin
  if (select concluida_em from subacoes where id='00000000-0000-0000-0000-0000000000b2') is null then raise exception 'concluida_em deve ser preenchida no insert concluída'; end if;
  if (select concluida_em from subacoes where id='00000000-0000-0000-0000-0000000000b1') is not null then raise exception 'a fazer não tem concluida_em'; end if;
  if (select n_subacoes from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') <> 2 then raise exception 'n_subacoes'; end if;
  if (select n_concluidas from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') <> 1 then raise exception 'n_concluidas'; end if;
  if (select proximo_prazo_subacao from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') <> current_date - 1 then raise exception 'proximo prazo ignora concluídas'; end if;
  if not (select atrasada from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') then raise exception 'tarefa deveria estar atrasada'; end if;
  if not (select subacao_atrasada from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') then raise exception 'subação atrasada'; end if;
  if (select atrasada from v_tarefas where id='00000000-0000-0000-0000-0000000000f2') then raise exception 'sem prazo não atrasa'; end if;
  if (select n_subacoes from v_tarefas where id='00000000-0000-0000-0000-0000000000f2') <> 0 then raise exception 'tarefa sem subações'; end if;
end $$;
update subacoes set status = 'concluida' where id='00000000-0000-0000-0000-0000000000b1';
update tarefas set status = 'concluida' where id='00000000-0000-0000-0000-0000000000f1';
do $$ begin
  if (select concluida_em from tarefas where id='00000000-0000-0000-0000-0000000000f1') is null then raise exception 'concluida_em da tarefa'; end if;
  if (select atrasada from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') then raise exception 'concluída não é atrasada'; end if;
  if (select subacao_atrasada from v_tarefas where id='00000000-0000-0000-0000-0000000000f1') then raise exception 'subações concluídas não atrasam'; end if;
end $$;
update tarefas set status = 'em_andamento' where id='00000000-0000-0000-0000-0000000000f1';
do $$ begin
  if (select concluida_em from tarefas where id='00000000-0000-0000-0000-0000000000f1') is not null then raise exception 'reabrir limpa concluida_em'; end if;
  if (select count(*) from buscar_demandas('lubrificacao') where tipo='tarefa') <> 1 then raise exception 'busca por título sem acento'; end if;
  if (select count(*) from buscar_demandas('graxa especial') where tipo='tarefa') <> 1 then raise exception 'busca por subação'; end if;
  if (select count(*) from buscar_demandas('lubrifacao') where tipo='tarefa') <> 1 then raise exception 'busca com erro de digitação'; end if;
end $$;
delete from tarefas where id='00000000-0000-0000-0000-0000000000f1';
do $$ begin
  if exists (select 1 from subacoes where tarefa_id='00000000-0000-0000-0000-0000000000f1') then raise exception 'subações deveriam sumir com a tarefa'; end if;
end $$;
rollback;
select 'OK tarefas' as resultado;
