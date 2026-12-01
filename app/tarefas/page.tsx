import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { PRIORIDADE, STATUS_TAREFA, fmtData } from "@/lib/format";
import { criarTarefa } from "./actions";

type Tarefa = { id: string; titulo: string; prazo: string | null; prioridade: string | null; status: string };

export default async function Tarefas({ searchParams }: { searchParams: Promise<{ status?: string; erro?: string }> }) {
  const { status = "abertas", erro } = await searchParams;
  const supabase = await createServerClient();
  let q = supabase.from("tarefas").select("id, titulo, prazo, prioridade, status").order("prazo", { ascending: true, nullsFirst: false }).order("criada_em", { ascending: false });
  if (status === "abertas") q = q.neq("status", "concluida");
  else if (status in STATUS_TAREFA) q = q.eq("status", status);
  const [{ data }, { data: vt }] = await Promise.all([q, supabase.from("v_tarefas").select("*")]);
  const prog = new Map((vt ?? []).map((x) => [x.id, x]));
  const filtros: [string, string][] = [["abertas", "Abertas"], ["a_fazer", "A fazer"], ["em_andamento", "Em andamento"], ["concluida", "Concluídas"], ["todas", "Todas"]];
  return (
    <>
      <h1>Tarefas</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <nav aria-label="Filtro de status" className="linha" style={{ marginBottom: 12 }}>
        {filtros.map(([v, r]) => <Link key={v} href={`/tarefas?status=${v}`} className="tag" aria-current={status === v ? "true" : undefined} style={status === v ? { borderColor: "var(--eon-action)" } : undefined}>{r}</Link>)}
      </nav>
      {((data ?? []) as Tarefa[]).length === 0 && <p>Nenhuma tarefa neste filtro.</p>}
      {((data ?? []) as Tarefa[]).map((t) => {
        const p = prog.get(t.id);
        const atrasada = p?.atrasada || p?.subacao_atrasada;
        return (
          <div className="card" key={t.id}>
            <Link href={`/tarefas/${t.id}`}><strong>{t.titulo}</strong></Link> <span className="tag">{STATUS_TAREFA[t.status]}</span>
            {atrasada && <> <span className="tag">⚠ Atrasada</span></>}
            <div className="apoio">
              Prazo: {fmtData(t.prazo)}{t.prioridade ? ` · Prioridade ${PRIORIDADE[t.prioridade]}` : ""}{p && p.n_subacoes > 0 ? ` · ${p.n_concluidas} de ${p.n_subacoes} subações concluídas` : ""}
            </div>
          </div>
        );
      })}
      <h2>Nova tarefa</h2>
      <form action={criarTarefa} className="card linha">
        <div><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" size={40} required /></div>
        <div><label htmlFor="prazo">Prazo (opcional)</label><input id="prazo" name="prazo" type="date" /></div>
        <div><label htmlFor="prioridade">Prioridade (opcional)</label><select id="prioridade" name="prioridade" defaultValue=""><option value="">—</option>{Object.entries(PRIORIDADE).map(([v, r]) => <option key={v} value={v}>{r}</option>)}</select></div>
        <button>Criar tarefa</button>
      </form>
    </>
  );
}
