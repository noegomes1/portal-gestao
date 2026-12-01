import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PRIORIDADE, STATUS_TAREFA, fmtDataHora } from "@/lib/format";
import { adicionarSubacao, atualizarSubacao, atualizarTarefa, excluirTarefa, removerSubacao } from "../actions";

const SelStatus = ({ valor }: { valor: string }) => (
  <select name="status" defaultValue={valor} aria-label="Status">{Object.entries(STATUS_TAREFA).map(([v, r]) => <option key={v} value={v}>{r}</option>)}</select>
);

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createServerClient();
  const { data: t } = await supabase.from("tarefas").select("*").eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: subs }, { data: p }] = await Promise.all([
    supabase.from("subacoes").select("*").eq("tarefa_id", id).order("criada_em"),
    supabase.from("v_tarefas").select("*").eq("id", id).single(),
  ]);
  return (
    <>
      <p><Link href="/tarefas">← Tarefas</Link></p>
      <h1>{t.titulo}</h1>
      <p className="apoio">
        {p && p.n_subacoes > 0 ? `${p.n_concluidas} de ${p.n_subacoes} subações concluídas` : "Sem subações"}
        {t.concluida_em ? ` · concluída em ${fmtDataHora(t.concluida_em)}` : ""}
        {(p?.atrasada || p?.subacao_atrasada) ? " · ⚠ Atrasada" : ""}
      </p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <form action={atualizarTarefa} className="card">
        <input type="hidden" name="id" value={id} />
        <div className="linha">
          <div><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" defaultValue={t.titulo} size={40} required /></div>
          <div><label htmlFor="status">Status</label><SelStatus valor={t.status} /></div>
          <div><label htmlFor="prazo">Prazo</label><input id="prazo" name="prazo" type="date" defaultValue={t.prazo ?? ""} /></div>
          <div><label htmlFor="prioridade">Prioridade</label><select id="prioridade" name="prioridade" defaultValue={t.prioridade ?? ""}><option value="">—</option>{Object.entries(PRIORIDADE).map(([v, r]) => <option key={v} value={v}>{r}</option>)}</select></div>
        </div>
        <p><label htmlFor="descricao">Descrição</label><textarea id="descricao" name="descricao" rows={3} defaultValue={t.descricao ?? ""} style={{ width: "100%" }} /></p>
        <p><button>Salvar tarefa</button></p>
      </form>

      <h2>Subações</h2>
      {(subs ?? []).length === 0 && <p className="apoio">Nenhuma subação ainda.</p>}
      {(subs ?? []).map((s) => (
        <div className="card linha" key={s.id} style={{ justifyContent: "space-between" }}>
          <form action={atualizarSubacao} className="linha">
            <input type="hidden" name="id" value={s.id} /><input type="hidden" name="tarefa_id" value={id} />
            <div><label>Subação</label><input name="titulo" defaultValue={s.titulo} size={34} required /></div>
            <div><label>Prazo</label><input name="prazo" type="date" defaultValue={s.prazo ?? ""} /></div>
            <div><label>Status</label><SelStatus valor={s.status} /></div>
            <button className="sec">Salvar</button>
          </form>
          <form action={removerSubacao}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="tarefa_id" value={id} /><button className="sec">Remover</button></form>
        </div>
      ))}
      <form action={adicionarSubacao} className="card linha">
        <input type="hidden" name="tarefa_id" value={id} />
        <div><label htmlFor="sub-titulo">Nova subação</label><input id="sub-titulo" name="titulo" size={36} required /></div>
        <div><label htmlFor="sub-prazo">Prazo (opcional)</label><input id="sub-prazo" name="prazo" type="date" /></div>
        <button className="sec">Adicionar subação</button>
      </form>

      <form action={excluirTarefa}><input type="hidden" name="id" value={id} /><button className="sec">Excluir tarefa e subações</button></form>
    </>
  );
}
