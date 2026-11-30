-- Busca estendida: compras, manutenções (com equipamento) e fornecedores.
create function _casa(txt text, q text) returns boolean
language sql stable set search_path = public, extensions as $$
  select txt is not null and (unaccent(lower(txt)) like '%' || q || '%' or word_similarity(q, unaccent(lower(txt))) > 0.45)
$$;

create or replace function buscar_demandas(q text)
returns table (tipo text, id uuid, titulo text, status text, resumo text)
language sql stable security invoker set search_path = public, extensions as $$
  with t as (select unaccent(lower(trim(coalesce(q, '')))) as q),
  r as (
    select 'solicitacao'::text as tipo, s.id, s.referencia as titulo, v.status,
           concat_ws(' · ', s.descricao,
                     (select string_agg(i.descricao, ', ') from itens i where i.solicitacao_id = s.id),
                     case when m.id is not null then 'Ligada à manutenção: ' || m.titulo end) as resumo,
           s.data_solicitacao::timestamp as ordem
    from solicitacoes s
    join v_solicitacoes v on v.id = s.id
    left join manutencoes m on m.id = s.manutencao_id
    cross join t
    where t.q <> '' and (_casa(s.referencia, t.q) or _casa(s.descricao, t.q)
          or exists (select 1 from itens i where i.solicitacao_id = s.id and _casa(i.descricao, t.q)))
    union all
    select 'manutencao', m.id, m.titulo, m.status,
           concat_ws(' · ', e.nome || coalesce(' (' || nullif(e.tag, '') || ')', ''), m.descricao, m.causa),
           m.criada_em::timestamp
    from manutencoes m join equipamentos e on e.id = m.equipamento_id
    cross join t
    where t.q <> '' and (_casa(m.titulo, t.q) or _casa(m.descricao, t.q) or _casa(m.causa, t.q)
          or _casa(e.nome, t.q) or _casa(e.tag, t.q))
    union all
    select 'fornecedor', f.id, f.nome, null::text, concat_ws(' · ', f.tipo_servico, f.contato), now()::timestamp
    from fornecedores f cross join t
    where t.q <> '' and (_casa(f.nome, t.q) or _casa(f.tipo_servico, t.q))
  )
  select r.tipo, r.id, r.titulo, r.status, r.resumo from r order by r.ordem desc;
$$;
grant execute on function _casa(text, text) to authenticated;
grant execute on function buscar_demandas(text) to authenticated;
