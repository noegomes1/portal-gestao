-- Busca única da tela inicial. Fase 1 cobre compras; fases seguintes acrescentam tipos.
create extension if not exists unaccent;
create extension if not exists pg_trgm;

create function buscar_demandas(q text)
returns table (tipo text, id uuid, titulo text, status text, resumo text)
language sql stable security invoker as $$
  with t as (select unaccent(lower(trim(coalesce(q, '')))) as q)
  select 'solicitacao'::text, s.id, s.referencia, v.status,
         concat_ws(' · ', s.descricao, (select string_agg(i.descricao, ', ') from itens i where i.solicitacao_id = s.id))
  from solicitacoes s
  join v_solicitacoes v on v.id = s.id
  cross join t
  where t.q <> ''
    and (
      unaccent(lower(s.referencia)) like '%' || t.q || '%'
      or unaccent(lower(coalesce(s.descricao, ''))) like '%' || t.q || '%'
      or exists (select 1 from itens i where i.solicitacao_id = s.id
                 and (unaccent(lower(i.descricao)) like '%' || t.q || '%'
                      or word_similarity(t.q, unaccent(lower(i.descricao))) > 0.45))
      or word_similarity(t.q, unaccent(lower(s.referencia))) > 0.45
    )
  order by s.data_solicitacao desc;
$$;
grant execute on function buscar_demandas(text) to authenticated;
