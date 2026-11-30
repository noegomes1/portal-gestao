import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS_TAG, fmtData, hoje } from "@/lib/format";
import Link from "next/link";
import { encerrarSolicitacao, reabrirSolicitacao, registrarFollowup, registrarRecebimento, vincularManutencao } from "./actions";

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createServerClient();
  const { data: s } = await supabase.from("solicitacoes").select("*, categorias(nome), manutencoes(id, titulo)").eq("id", id).maybeSingle();
  if (!s) notFound();
  const [{ data: v }, { data: itens }, { data: saldos }, { data: followups }, { data: abertas }] = await Promise.all([
    supabase.from("v_solicitacoes").select("*").eq("id", id).single(),
    supabase.from("itens").select("*, recebimentos(id, data, quantidade)").eq("solicitacao_id", id).order("descricao"),
    supabase.from("v_itens_saldo").select("*"),
    supabase.from("followups").select("*").eq("solicitacao_id", id).order("data"),
    supabase.from("manutencoes").select("id, titulo, equipamentos(nome)").neq("status", "concluida").order("criada_em", { ascending: false }),
  ]);
  const saldo = new Map((saldos ?? []).map((x) => [x.item_id, x]));
  return (
    <>
      <h1>{s.origem === "erp" ? "ERP" : "E-mail"} · {s.referencia} <span className="tag">{STATUS_TAG[v?.status ?? "aberta"]}</span></h1>
      <p>Solicitada em {fmtData(s.data_solicitacao)} · Destino: {s.categorias?.nome ?? "sem classificação"}
        {s.descricao ? ` · ${s.descricao}` : ""}</p>
      <p>Lead time até o 1º recebimento: {v?.lead_time_primeiro_dias ?? "—"} dia(s) · até o recebimento total: {v?.lead_time_total_dias ?? "—"} dia(s)</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="card">
        <strong>Manutenção ligada:</strong>{" "}
        {s.manutencoes ? (
          <form action={vincularManutencao} className="linha" style={{ display: "inline-flex" }}>
            <input type="hidden" name="solicitacao_id" value={id} /><input type="hidden" name="manutencao_id" value="" />
            <Link href={`/manutencao/${s.manutencoes.id}`}>{s.manutencoes.titulo}</Link><button className="sec">Desvincular</button>
          </form>
        ) : (
          <form action={vincularManutencao} className="linha" style={{ display: "inline-flex" }}>
            <input type="hidden" name="solicitacao_id" value={id} />
            <select name="manutencao_id" aria-label="Manutenção" defaultValue=""><option value="" disabled>Nenhuma. Ligar a…</option>
              {((abertas ?? []) as unknown as { id: string; titulo: string; equipamentos: { nome: string } | null }[]).map((m) => <option key={m.id} value={m.id}>{m.equipamentos?.nome} · {m.titulo}</option>)}</select>
            <button className="sec">Ligar</button>
          </form>
        )}
      </div>
      <h2>Itens</h2>
      {(itens ?? []).map((i) => {
        const sd = saldo.get(i.id);
        const total = i.valor_unitario != null ? ` · R$ ${(Number(i.valor_unitario) * Number(i.quantidade)).toFixed(2)}` : "";
        return (
          <div className="card" key={i.id}>
            <strong>{i.descricao}</strong> — pedido {Number(i.quantidade)} {i.unidade ?? ""} · recebido {Number(sd?.recebido ?? 0)} · saldo {Number(sd?.saldo ?? i.quantidade)}{total}
            <ul>{((i.recebimentos ?? []) as { id: string; data: string; quantidade: number }[]).sort((a, b) => a.data.localeCompare(b.data)).map((r) => <li key={r.id}>{fmtData(r.data)}: recebidas {Number(r.quantidade)}</li>)}</ul>
            {Number(sd?.saldo ?? i.quantidade) > 0 && (
              <form action={registrarRecebimento} className="linha">
                <input type="hidden" name="solicitacao_id" value={id} /><input type="hidden" name="item_id" value={i.id} />
                <input name="data" type="date" defaultValue={hoje()} aria-label="Data do recebimento" />
                <input name="quantidade" type="number" step="any" min="0" placeholder="Quantidade recebida" aria-label={`Quantidade recebida de ${i.descricao}`} required />
                <button>Registrar recebimento</button>
              </form>
            )}
          </div>
        );
      })}
      <h2>Follow-ups</h2>
      {(followups ?? []).map((f) => <div className="card" key={f.id}>{fmtData(f.data)} · {f.com_quem ?? "—"}: {f.resposta ?? "sem resposta registrada"}</div>)}
      <form action={registrarFollowup} className="card linha">
        <input type="hidden" name="solicitacao_id" value={id} />
        <input name="data" type="date" defaultValue={hoje()} aria-label="Data do follow-up" />
        <input name="com_quem" placeholder="Com quem" />
        <input name="resposta" placeholder="Resposta recebida" size={40} />
        <button>Registrar follow-up</button>
      </form>
      <form action={v?.status === "encerrada" ? reabrirSolicitacao : encerrarSolicitacao}>
        <input type="hidden" name="solicitacao_id" value={id} />
        <button className="sec">{v?.status === "encerrada" ? "Reabrir solicitação" : "Encerrar solicitação"}</button>
      </form>
    </>
  );
}
