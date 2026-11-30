import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS, STATUS_MANUT, TIPO_MANUT, fmtDataHora, fmtHoras, fmtMoeda } from "@/lib/format";
import { listarEquipamentos } from "@/app/equipamentos/actions";
import CamposManutencao from "../CamposManutencao";
import { atualizarManutencao, concluirManutencao, reabrirManutencao, registrarLog, vincularCompra } from "../actions";

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createServerClient();
  const { data: m } = await supabase.from("manutencoes").select("*, equipamentos(nome, tag)").eq("id", id).maybeSingle();
  if (!m) notFound();
  const [{ data: v }, { data: timeline }, { data: compras }, { data: livres }, { data: vsol }, { data: fornecedores }, equipamentos] = await Promise.all([
    supabase.from("v_manutencoes").select("*").eq("id", id).single(),
    supabase.from("v_manutencao_timeline").select("*").eq("manutencao_id", id).order("quando"),
    supabase.from("solicitacoes").select("id, origem, referencia, data_solicitacao").eq("manutencao_id", id).order("data_solicitacao"),
    supabase.from("solicitacoes").select("id, origem, referencia").is("manutencao_id", null).is("encerrada_em", null).order("data_solicitacao", { ascending: false }),
    supabase.from("v_solicitacoes").select("id, status, ultimo_followup"),
    supabase.from("fornecedores").select("id, nome").order("nome"),
    listarEquipamentos(),
  ]);
  const st = new Map((vsol ?? []).map((x) => [x.id, x]));
  const concluida = m.status === "concluida";
  return (
    <>
      <h1>{m.titulo} <span className="tag">{STATUS_MANUT[m.status]}</span></h1>
      <p>{m.equipamentos?.nome}{m.equipamentos?.tag ? ` (${m.equipamentos.tag})` : ""} · {TIPO_MANUT[m.tipo]}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="card">
        <strong>Tempo parado:</strong> {fmtHoras(v?.tempo_parado_horas)}{v?.em_andamento ? " (em andamento)" : ""}
        {" · "}<strong>Peças:</strong> {fmtMoeda(v?.custo_pecas)}
        {" · "}<strong>Mão de obra:</strong> {fmtMoeda(m.custo_mao_obra)}
        {" · "}<strong>Serviço externo:</strong> {fmtMoeda(m.custo_servico_externo)}
        {" · "}<strong>Total:</strong> {fmtMoeda(v?.custo_total)}
      </div>

      <h2>Linha do tempo</h2>
      {(timeline ?? []).length === 0 && <p className="apoio">Nada registrado ainda.</p>}
      {(timeline ?? []).map((t, i) => <div className="card" key={i}><span className="apoio">{fmtDataHora(t.quando)}</span> · {t.texto}</div>)}
      <form action={registrarLog} className="card linha">
        <input type="hidden" name="id" value={id} />
        <input name="texto" placeholder="Registrar no log (diagnóstico, andamento, contato…)" size={60} aria-label="Texto do log" />
        <button>Registrar no log</button>
      </form>

      <h2>Compras ligadas</h2>
      {(compras ?? []).length === 0 && <p className="apoio">Nenhuma compra ligada.</p>}
      {(compras ?? []).map((c) => (
        <div className="card" key={c.id}>
          <Link href={`/compras/${c.id}`}>{c.origem === "erp" ? "ERP" : "E-mail"} · {c.referencia}</Link> — {STATUS[st.get(c.id)?.status ?? "aberta"]} · último follow-up {st.get(c.id)?.ultimo_followup ? st.get(c.id)!.ultimo_followup!.split("-").reverse().join("/") : "—"}
        </div>
      ))}
      {(livres ?? []).length > 0 && (
        <form action={vincularCompra} className="card linha">
          <input type="hidden" name="id" value={id} />
          <select name="solicitacao_id" aria-label="Compra a ligar" defaultValue=""><option value="" disabled>Ligar uma compra existente…</option>
            {(livres ?? []).map((c) => <option key={c.id} value={c.id}>{c.origem === "erp" ? "ERP" : "E-mail"} · {c.referencia}</option>)}</select>
          <button className="sec">Ligar</button>
        </form>
      )}
      <p><Link href="/compras/nova">Registrar nova compra</Link> (você pode ligá-la a esta manutenção no formulário).</p>

      <h2>Dados da manutenção</h2>
      <form action={atualizarManutencao} className="card">
        <input type="hidden" name="id" value={id} />
        <CamposManutencao m={m} equipamentos={equipamentos} fornecedores={fornecedores ?? []} />
        <p><button>Salvar alterações</button></p>
      </form>
      <form action={concluida ? reabrirManutencao : concluirManutencao}>
        <input type="hidden" name="id" value={id} />
        <button className="sec">{concluida ? "Reabrir manutenção" : "Concluir manutenção"}</button>
      </form>
    </>
  );
}
