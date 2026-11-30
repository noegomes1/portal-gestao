import { criarEquipamento, editarEquipamento, excluirEquipamento, listarEquipamentos } from "./actions";

export default async function Equipamentos({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const lista = await listarEquipamentos();
  return (
    <>
      <h1>Equipamentos</h1>
      <p className="apoio">TAG e setor são opcionais. A TAG, quando informada, não pode se repetir.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {lista.map((e) => (
        <div className="card linha" key={e.id}>
          <form action={editarEquipamento} className="linha">
            <input type="hidden" name="id" value={e.id} />
            <div><label>Nome</label><input name="nome" defaultValue={e.nome} required /></div>
            <div><label>TAG</label><input name="tag" defaultValue={e.tag ?? ""} /></div>
            <div><label>Setor</label><input name="setor" defaultValue={e.setor ?? ""} /></div>
            <button className="sec">Salvar</button>
          </form>
          <form action={excluirEquipamento}><input type="hidden" name="id" value={e.id} /><button className="sec">Excluir</button></form>
        </div>
      ))}
      <h2>Novo equipamento</h2>
      <form action={criarEquipamento} className="card linha">
        <div><label htmlFor="nome">Nome</label><input id="nome" name="nome" required /></div>
        <div><label htmlFor="tag">TAG (opcional)</label><input id="tag" name="tag" /></div>
        <div><label htmlFor="setor">Setor (opcional)</label><input id="setor" name="setor" /></div>
        <button>Adicionar</button>
      </form>
    </>
  );
}
