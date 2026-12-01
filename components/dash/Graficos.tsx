import type { Ponto } from "@/lib/dashboard";

const fmt = (v: number, un: string) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}${un}`;

function Tabela({ dados, un, col }: { dados: Ponto[]; un: string; col: string }) {
  return (
    <details className="ver-tabela">
      <summary>Ver como tabela</summary>
      <table><thead><tr><th>{col}</th><th>Valor</th></tr></thead><tbody>{dados.map((d) => <tr key={d.rotulo}><td>{d.rotulo}</td><td>{fmt(d.valor, un)}</td></tr>)}</tbody></table>
    </details>
  );
}
function Vazio() { return <p className="apoio vazio">Sem dados neste período.</p>; }

export function BarrasVerticais({ dados, un = "", col = "Mês" }: { dados: Ponto[]; un?: string; col?: string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  if (max === 0) return <Vazio />;
  return (
    <>
      <div className="colunas" role="img" aria-label={dados.map((d) => `${d.rotulo}: ${fmt(d.valor, un)}`).join("; ")}>
        {dados.map((d) => (
          <div className="coluna-barra" key={d.rotulo} title={`${d.dica} · ${fmt(d.valor, un)}`}>
            <span className="valor">{d.valor > 0 ? fmt(d.valor, un) : ""}</span>
            <div className="trilho"><div className="barra" style={{ height: `${(d.valor / max) * 100}%` }} /></div>
            <span className="rotulo">{d.rotulo}</span>
          </div>
        ))}
      </div>
      <Tabela dados={dados} un={un} col={col} />
    </>
  );
}

export function BarrasHorizontais({ dados, un = "", col = "Item" }: { dados: Ponto[]; un?: string; col?: string }) {
  const max = Math.max(...dados.map((d) => d.valor), 0);
  if (dados.length === 0 || max === 0) return <Vazio />;
  return (
    <>
      <div className="hbarras">
        {dados.map((d) => {
          const conteudo = (<><span className="h-rotulo">{d.rotulo}</span><span className="h-trilho"><span className="h-barra" style={{ width: `${Math.max((d.valor / max) * 100, d.valor > 0 ? 2 : 0)}%` }} /></span><span className="h-valor">{fmt(d.valor, un)}</span></>);
          return d.href ? <a className="h-linha" key={d.rotulo} href={d.href} title={d.dica}>{conteudo}</a> : <div className="h-linha" key={d.rotulo} title={d.dica}>{conteudo}</div>;
        })}
      </div>
      <Tabela dados={dados} un={un} col={col} />
    </>
  );
}
