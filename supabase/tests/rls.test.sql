\set ON_ERROR_STOP on
set role anon;
do $$ declare t text; begin
  foreach t in array array['categorias','solicitacoes','itens','recebimentos','followups','v_solicitacoes','v_itens_saldo'] loop
    begin
      execute format('select 1 from %I', t);
      raise exception 'anon conseguiu ler %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;
select 'OK rls' as resultado;
