import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { fmtMoeda } from "@/lib/format";
import { listarEquipamentos } from "@/app/equipamentos/actions";
import CamposFornecedor from "../CamposFornecedor";
import { adicionarServico, atualizarFornecedor, desvincularEquipamento, excluirFornecedor, removerServico, vincularEquipamento } from "../actions";

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createServerClient();
  const { data: f } = await supabase.from("fornecedores").select("*").eq("id", id).maybeSingle();
  if (!f) notFound();
  const [{ data: servicos }, { data: vinculos }, { data: hist }, { data: mans }, equipamentos] = await Promise.all([
    supabase.from("fornecedor_servicos").select("*").eq("fornecedor_id", id).order("descricao"),
    supabase.from("fornecedor_equipamentos").select("equipamento_id").eq("fornecedor_id", id),
    supabase.from("v_fornecedores_historico").select("*").eq("fornecedor_id", id).single(),
    supabase.from("manutencoes").select("id, titulo, custo_servico_externo").eq("fornecedor_id", id).order("criada_em", { ascending: false }),
    listarEquipamentos(),
  ]);
  const ligados = new Set((vinculos ?? []).map((v) => v.equipamento_id));
  return (
    <>
      <h1>{f.nome}</h1>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <form action={atualizarFornecedor} className="card"><input type="hidden" name="id" value={id} /><CamposFornecedor f={f} /><p><button>Salvar</button></p></form>

      <h2>Serviços e preços</h2>
      {(servicos ?? []).map((s) => (
        <div className="card linha" key={s.id} style={{ justifyContent: "space-between", alignItems: "center" }}>
          <span>{s.descricao} — {fmtMoeda(s.preco)}</span>
          <form action={removerServico}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="fornecedor_id" value={id} /><button className="sec">Remover</button></form>
        </div>
      ))}
      <form action={adicionarServico} className="card linha">
        <input type="hidden" name="fornecedor_id" value={id} />
        <input name="descricao" placeholder="Serviço" aria-label="Serviço" size={36} />
        <input name="preco" placeholder="Preço (R$, opcional)" inputMode="decimal" aria-label="Preço" />
        <button className="sec">Adicionar serviço</button>
      </form>

      <h2>Equipamentos atendidos</h2>
      <div className="card">
        {equipamentos.filter((e) => ligados.has(e.id)).map((e) => (
          <form action={desvincularEquipamento} className="linha" key={e.id} style={{ marginBottom: 6 }}>
            <input type="hidden" name="fornecedor_id" value={id} /><input type="hidden" name="equipamento_id" value={e.id} />
            <span>{e.nome}{e.tag ? ` (${e.tag})` : ""}</span><button className="sec">Remover</button>
          </form>
        ))}
        {ligados.size === 0 && <p className="apoio">Nenhum equipamento vinculado.</p>}
        <form action={vincularEquipamento} className="linha">
          <input type="hidden" name="fornecedor_id" value={id} />
          <select name="equipamento_id" aria-label="Equipamento" defaultValue=""><option value="" disabled>Vincular equipamento…</option>
            {equipamentos.filter((e) => !ligados.has(e.id)).map((e) => <option key={e.id} value={e.id}>{e.nome}{e.tag ? ` (${e.tag})` : ""}</option>)}</select>
          <button className="sec">Vincular</button>
        </form>
      </div>

      <h2>Histórico</h2>
      <div className="card">Manutenções externas ou mistas: {hist?.n_manutencoes ?? 0} · Total em serviços: {fmtMoeda(hist?.custo_servico_total)}</div>
      {(mans ?? []).map((m) => <div className="card" key={m.id}><Link href={`/manutencao/${m.id}`}>{m.titulo}</Link> — {fmtMoeda(m.custo_servico_externo)}</div>)}

      <form action={excluirFornecedor}><input type="hidden" name="id" value={id} /><button className="sec">Excluir fornecedor</button></form>
    </>
  );
}
