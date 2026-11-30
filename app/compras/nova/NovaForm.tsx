"use client";
import { useActionState, useState } from "react";
import { criarSolicitacao, type Estado } from "../actions";

export default function NovaForm({ categorias, manutencoes, hoje }: { categorias: { id: string; nome: string }[]; manutencoes: { id: string; titulo: string; equipamento: string }[]; hoje: string }) {
  const [estado, acao, pendente] = useActionState<Estado, FormData>(criarSolicitacao, {});
  const [linhas, setLinhas] = useState([0]);
  const [prox, setProx] = useState(1);
  return (
    <form action={acao}>
      <div className="card">
        <div className="linha">
          <div><label htmlFor="origem">Origem</label>
            <select id="origem" name="origem"><option value="erp">ERP</option><option value="email">E-mail</option></select></div>
          <div><label htmlFor="referencia">Nº da requisição / assunto</label><input id="referencia" name="referencia" required /></div>
          <div><label htmlFor="data_solicitacao">Data da solicitação</label><input id="data_solicitacao" name="data_solicitacao" type="date" defaultValue={hoje} required /></div>
          <div><label htmlFor="categoria_id">Destino (opcional)</label>
            <select id="categoria_id" name="categoria_id"><option value="">Sem classificação</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
        </div>
        <label htmlFor="manutencao_id">Ligar a uma manutenção em aberto (opcional)</label>
        <select id="manutencao_id" name="manutencao_id" defaultValue=""><option value="">Sem vínculo</option>
          {manutencoes.map((m) => <option key={m.id} value={m.id}>{m.equipamento} · {m.titulo}</option>)}</select>
        <label htmlFor="descricao">Descrição (opcional)</label><input id="descricao" name="descricao" style={{ width: "100%" }} />
      </div>
      <div className="card">
        <h3>Itens</h3>
        {linhas.map((k, idx) => (
          <div className="linha" key={k}>
            <div><label>Item</label><input name="item_descricao" aria-label={`Item ${idx + 1}`} /></div>
            <div><label>Quantidade</label><input name="item_quantidade" type="number" step="any" min="0" aria-label={`Quantidade ${idx + 1}`} /></div>
            <div><label>Unidade</label><input name="item_unidade" size={6} /></div>
            <div><label>Valor unitário (opcional)</label><input name="item_valor" type="number" step="any" min="0" /></div>
            {linhas.length > 1 && <button type="button" className="sec" onClick={() => setLinhas(linhas.filter((x) => x !== k))}>Remover</button>}
          </div>
        ))}
        <p><button type="button" className="sec" onClick={() => { setLinhas([...linhas, prox]); setProx(prox + 1); }}>+ Adicionar item</button></p>
      </div>
      {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
      <button disabled={pendente}>Salvar solicitação</button>
    </form>
  );
}
