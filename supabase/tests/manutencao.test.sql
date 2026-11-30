\set ON_ERROR_STOP on
begin;
create function pg_temp.erro(sql text, trecho text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if position(trecho in sqlerrm) = 0 then raise exception 'erro inesperado: % (esperado: %)', sqlerrm, trecho; end if; return;
  end;
  raise exception 'esperava erro contendo: %', trecho;
end $$;

insert into equipamentos (id, nome, tag) values ('00000000-0000-0000-0000-0000000000e1', 'Prensa 1', 'PR-01');
insert into equipamentos (id, nome) values ('00000000-0000-0000-0000-0000000000e2', 'Torno sem tag');  -- tag e setor opcionais
select pg_temp.erro($$insert into equipamentos (nome, tag) values ('Outra', 'pr-01')$$, 'duplicate');

insert into manutencoes (id, equipamento_id, titulo, parada_inicio, parada_fim, custo_mao_obra, custo_servico_externo)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000e1', 'Troca de rolamento',
        '2026-11-10 08:00-03', '2026-11-11 10:30-03', 100, 300);
do $$ begin
  if (select tempo_parado_horas from v_manutencoes where id='00000000-0000-0000-0000-0000000000d1') <> 26.5 then raise exception 'tempo parado'; end if;
  if (select em_andamento from v_manutencoes where id='00000000-0000-0000-0000-0000000000d1') then raise exception 'não deveria estar em andamento'; end if;
end $$;

-- em andamento: sem fim
insert into manutencoes (id, equipamento_id, titulo, parada_inicio) values ('00000000-0000-0000-0000-0000000000d2','00000000-0000-0000-0000-0000000000e2','Falha no motor', now() - interval '2 hours');
do $$ begin
  if not (select em_andamento from v_manutencoes where id='00000000-0000-0000-0000-0000000000d2') then raise exception 'em andamento'; end if;
  if (select tempo_parado_horas from v_manutencoes where id='00000000-0000-0000-0000-0000000000d2') < 1.9 then raise exception 'tempo parado em aberto'; end if;
end $$;

select pg_temp.erro($$insert into manutencoes (equipamento_id, titulo, parada_inicio, parada_fim) values ('00000000-0000-0000-0000-0000000000e1','x','2026-11-10 10:00-03','2026-11-10 09:00-03')$$, 'anterior ao início');
select pg_temp.erro($$insert into manutencoes (equipamento_id, titulo, custo_mao_obra) values ('00000000-0000-0000-0000-0000000000e1','x',-1)$$, 'check');
-- fornecedor e executado_por opcionais, manutenção externa sem fornecedor salva
insert into manutencoes (equipamento_id, titulo, execucao) values ('00000000-0000-0000-0000-0000000000e1','Serviço externo sem fornecedor','externa');

-- custo de peças: 2 itens ligados, um sem valor
insert into solicitacoes (id, origem, referencia, data_solicitacao, manutencao_id) values ('00000000-0000-0000-0000-0000000000f1','erp','REQ-77','2026-11-10','00000000-0000-0000-0000-0000000000d1');
insert into itens (id, solicitacao_id, descricao, quantidade, valor_unitario) values
  ('00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-0000000000f1','Rolamento', 2, 50),
  ('00000000-0000-0000-0000-0000000000f3','00000000-0000-0000-0000-0000000000f1','Graxa', 1, null);
do $$ begin
  if (select custo_pecas from v_manutencoes where id='00000000-0000-0000-0000-0000000000d1') <> 100 then raise exception 'custo peças'; end if;
  if (select custo_total from v_manutencoes where id='00000000-0000-0000-0000-0000000000d1') <> 500 then raise exception 'custo total'; end if;
end $$;

-- timeline em ordem
insert into manutencao_log (manutencao_id, registrado_em, texto) values ('00000000-0000-0000-0000-0000000000d1','2026-11-10 09:00-03','Diagnóstico: rolamento travado');
insert into followups (solicitacao_id, data, com_quem, resposta) values ('00000000-0000-0000-0000-0000000000f1','2026-11-12','Compras','Sem retorno');
insert into recebimentos (item_id, data, quantidade) values ('00000000-0000-0000-0000-0000000000f2','2026-11-15',2);
do $$
declare tipos text;
begin
  select string_agg(tipo, ',' order by quando, tipo) into tipos from v_manutencao_timeline where manutencao_id='00000000-0000-0000-0000-0000000000d1';
  if tipos <> 'parada,compra,log,parada,followup,recebimento' and tipos <> 'compra,parada,log,parada,followup,recebimento' then raise exception 'timeline: %', tipos; end if;
end $$;

-- excluir equipamento com manutenção falha; excluir manutenção mantém a compra
select pg_temp.erro($$delete from equipamentos where id='00000000-0000-0000-0000-0000000000e1'$$, 'violates foreign key');
delete from manutencoes where id='00000000-0000-0000-0000-0000000000d1';
do $$ begin
  if (select manutencao_id from solicitacoes where id='00000000-0000-0000-0000-0000000000f1') is not null then raise exception 'compra deveria ficar sem vínculo'; end if;
  if not exists (select 1 from solicitacoes where id='00000000-0000-0000-0000-0000000000f1') then raise exception 'compra apagada'; end if;
end $$;
rollback;
select 'OK manutencao' as resultado;
