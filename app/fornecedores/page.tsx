import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { listarEquipamentos } from "@/app/equipamentos/actions";
import CamposFornecedor from "./CamposFornecedor";
import { criarFornecedor } from "./actions";

export default async function Lista({ searchParams }: { searchParams: Promise<{ erro?: string; tipo?: string; equipamento?: string; prazo?: string }> }) {
  const f = await searchParams;
  const supabase = await createServerClient();
  const [{ data }, equipamentos] = await Promise.all([
    supabase.from("fornecedores").select("id, nome, contato, tipo_servico, prazo_dias, condicoes_pagamento, fornecedor_equipamentos(equipamento_id)").order("nome"),
    listarEquipamentos(),
  ]);
  type L = { id: string; nome: string; contato: string | null; tipo_servico: string | null; prazo_dias: number | null; condicoes_pagamento: string | null; fornecedor_equipamentos: { equipamento_id: string }[] };
  const prazoMax = f.prazo ? Number(f.prazo) : null;
  const tipo = (f.tipo ?? "").trim().toLowerCase();
  const lista = ((data ?? []) as unknown as L[]).filter((x) =>
    (!tipo || (x.tipo_servico ?? "").toLowerCase().includes(tipo)) &&
    (!f.equipamento || x.fornecedor_equipamentos.some((e) => e.equipamento_id === f.equipamento)) &&
    (prazoMax === null || Number.isNaN(prazoMax) || (x.prazo_dias !== null && x.prazo_dias <= prazoMax)));
  return (
    <>
      <h1>Fornecedores</h1>
      {f.erro && <p className="erro" role="alert">{f.erro}</p>}
      <form className="linha card" method="get">
        <div><label htmlFor="tipo">Tipo de serviço</label><input id="tipo" name="tipo" defaultValue={f.tipo ?? ""} /></div>
        <div><label htmlFor="equipamento">Atende o equipamento</label>
          <select id="equipamento" name="equipamento" defaultValue={f.equipamento ?? ""}><option value="">Qualquer</option>{equipamentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></div>
        <div><label htmlFor="prazo">Prazo máximo (dias)</label><input id="prazo" name="prazo" inputMode="numeric" defaultValue={f.prazo ?? ""} size={6} /></div>
        <button>Filtrar</button>
      </form>
      <table>
        <thead><tr><th>Fornecedor</th><th>Tipo de serviço</th><th>Prazo</th><th>Pagamento</th><th>Contato</th></tr></thead>
        <tbody>{lista.map((x) => (
          <tr key={x.id}><td><Link href={`/fornecedores/${x.id}`}>{x.nome}</Link></td><td>{x.tipo_servico ?? "—"}</td>
            <td>{x.prazo_dias != null ? `${x.prazo_dias} dia(s)` : "—"}</td><td>{x.condicoes_pagamento ?? "—"}</td><td>{x.contato ?? "—"}</td></tr>
        ))}</tbody>
      </table>
      <h2>Novo fornecedor</h2>
      <form action={criarFornecedor} className="card"><CamposFornecedor /><p><button>Cadastrar fornecedor</button></p></form>
    </>
  );
}
