import { criarCategoria, excluirCategoria, listarCategorias, renomearCategoria } from "./actions";

export default async function Categorias() {
  const categorias = await listarCategorias();
  return (
    <>
      <h1>Categorias</h1>
      <p>Classificar o destino de uma solicitação é opcional. Excluir uma categoria não apaga as solicitações.</p>
      {categorias.map((c) => (
        <div className="card linha" key={c.id}>
          <form action={renomearCategoria} className="linha">
            <input type="hidden" name="id" value={c.id} />
            <input name="nome" defaultValue={c.nome} aria-label={`Nome de ${c.nome}`} />
            <button className="sec">Renomear</button>
          </form>
          <form action={excluirCategoria}><input type="hidden" name="id" value={c.id} /><button className="sec">Excluir</button></form>
        </div>
      ))}
      <form action={criarCategoria} className="linha card">
        <input name="nome" placeholder="Nova categoria" required />
        <button>Adicionar</button>
      </form>
    </>
  );
}
