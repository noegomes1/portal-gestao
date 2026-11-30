insert into categorias (nome) values ('Manutenção'), ('Insumos de usinagem'), ('Ferramentas'), ('Máquinas novas') on conflict (nome) do nothing;

-- Cria solicitação e itens de forma atômica.
create function criar_solicitacao(p jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare v_id uuid; it jsonb;
begin
  if coalesce(jsonb_array_length(p->'itens'), 0) = 0 then
    raise exception 'A solicitação precisa de ao menos um item';
  end if;
  insert into solicitacoes (origem, referencia, descricao, data_solicitacao, categoria_id, observacoes)
  values (p->>'origem', trim(p->>'referencia'), nullif(p->>'descricao', ''), (p->>'data_solicitacao')::date,
          nullif(p->>'categoria_id', '')::uuid, nullif(p->>'observacoes', ''))
  returning id into v_id;
  for it in select * from jsonb_array_elements(p->'itens') loop
    insert into itens (solicitacao_id, descricao, quantidade, unidade, valor_unitario)
    values (v_id, it->>'descricao', (it->>'quantidade')::numeric, nullif(it->>'unidade', ''), nullif(it->>'valor_unitario', '')::numeric);
  end loop;
  return v_id;
end $$;
grant execute on function criar_solicitacao(jsonb) to authenticated;
