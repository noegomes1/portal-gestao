import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS, STATUS_TAG, fmtData } from "@/lib/format";
import { listarCategorias } from "@/app/categorias/actions";

export default async function Lista({ searchParams }: { searchParams: Promise<{ status?: string; origem?: string; categoria?: string }> }) {
  const f = await searchParams;
  const supabase = await createServerClient();
  let q = supabase.from("solicitacoes").select("id, origem, referencia, descricao, data_solicitacao, categoria_id, categorias(nome)").order("data_solicitacao");
  if (f.origem) q = q.eq("origem", f.origem);
  if (f.categoria) q = q.eq("categoria_id", f.categoria);
  const [{ data: sol }, { data: vs }, categorias] = await Promise.all([q, supabase.from("v_solicitacoes").select("id, status, ultimo_followup"), listarCategorias()]);
  const st = new Map((vs ?? []).map((x) => [x.id, x]));
  const peso: Record<string, number> = { aberta: 0, parcial: 0, recebida: 1, encerrada: 2 };
  const linhas = (sol ?? [])
    .filter((s) => !f.status || st.get(s.id)?.status === f.status)
    .sort((a, b) => peso[st.get(a.id)?.status ?? "aberta"] - peso[st.get(b.id)?.status ?? "aberta"] || a.data_solicitacao.localeCompare(b.data_solicitacao));
  return (
    <>
      <h1>Compras</h1>
      <form className="linha card" method="get">
        <select name="status" defaultValue={f.status ?? ""} aria-label="Status"><option value="">Todos os status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="origem" defaultValue={f.origem ?? ""} aria-label="Origem"><option value="">Todas as origens</option><option value="erp">ERP</option><option value="email">E-mail</option></select>
        <select name="categoria" defaultValue={f.categoria ?? ""} aria-label="Categoria"><option value="">Todas as categorias</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
        <button>Filtrar</button>
      </form>
      <table>
        <thead><tr><th>Origem</th><th>Referência</th><th>Solicitada em</th><th>Status</th><th>Último follow-up</th></tr></thead>
        <tbody>{linhas.map((s) => (
          <tr key={s.id}><td>{s.origem === "erp" ? "ERP" : "E-mail"}</td><td><Link href={`/compras/${s.id}`}>{s.referencia}</Link></td>
            <td>{fmtData(s.data_solicitacao)}</td><td><span className="tag">{STATUS_TAG[st.get(s.id)?.status ?? "aberta"]}</span></td><td>{fmtData(st.get(s.id)?.ultimo_followup)}</td></tr>
        ))}</tbody>
      </table>
    </>
  );
}
