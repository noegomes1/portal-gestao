import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS_MANUT, TIPO_MANUT, fmtDataHora, fmtHoras, fmtMoeda } from "@/lib/format";
import { listarEquipamentos } from "@/app/equipamentos/actions";

export default async function Lista({ searchParams }: { searchParams: Promise<{ equipamento?: string; status?: string; tipo?: string }> }) {
  const f = await searchParams;
  const supabase = await createServerClient();
  let q = supabase.from("manutencoes").select("id, titulo, tipo, status, parada_inicio, equipamento_id, equipamentos(nome, tag)").order("criada_em", { ascending: false });
  if (f.equipamento) q = q.eq("equipamento_id", f.equipamento);
  if (f.status) q = q.eq("status", f.status);
  if (f.tipo) q = q.eq("tipo", f.tipo);
  const [{ data: lista }, { data: vs }, equipamentos] = await Promise.all([q, supabase.from("v_manutencoes").select("*"), listarEquipamentos()]);
  const v = new Map((vs ?? []).map((x) => [x.id, x]));
  type Linha = { id: string; titulo: string; tipo: string; status: string; parada_inicio: string | null; equipamentos: { nome: string; tag: string | null } | null };
  const linhas = ((lista ?? []) as unknown as Linha[]).sort((a, b) => Number(v.get(b.id)?.em_andamento ?? false) - Number(v.get(a.id)?.em_andamento ?? false));
  return (
    <>
      <div className="linha" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1>Manutenção</h1>
        <Link href="/manutencao/nova"><button type="button">Nova manutenção</button></Link>
      </div>
      <form className="linha card" method="get">
        <select name="equipamento" defaultValue={f.equipamento ?? ""} aria-label="Equipamento"><option value="">Todos os equipamentos</option>{equipamentos.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        <select name="status" defaultValue={f.status ?? ""} aria-label="Status"><option value="">Todos os status</option>{Object.entries(STATUS_MANUT).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <select name="tipo" defaultValue={f.tipo ?? ""} aria-label="Tipo"><option value="">Todos os tipos</option>{Object.entries(TIPO_MANUT).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        <button>Filtrar</button>
      </form>
      <table>
        <thead><tr><th>Equipamento</th><th>Manutenção</th><th>Tipo</th><th>Status</th><th>Tempo parado</th><th>Custo total</th></tr></thead>
        <tbody>{linhas.map((m) => {
          const x = v.get(m.id);
          return (
            <tr key={m.id}>
              <td>{m.equipamentos?.nome}{m.equipamentos?.tag ? ` (${m.equipamentos.tag})` : ""}</td>
              <td><Link href={`/manutencao/${m.id}`}>{m.titulo}</Link><div className="apoio">{fmtDataHora(m.parada_inicio)}</div></td>
              <td>{TIPO_MANUT[m.tipo]}</td>
              <td><span className="tag">{STATUS_MANUT[m.status]}</span></td>
              <td>{fmtHoras(x?.tempo_parado_horas)}{x?.em_andamento ? " (em andamento)" : ""}</td>
              <td>{fmtMoeda(x?.custo_total)}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </>
  );
}
