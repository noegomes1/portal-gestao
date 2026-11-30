import { EXECUCAO, TIPO_MANUT, paraInputDataHora } from "@/lib/format";

type M = { titulo?: string; tipo?: string; parada_inicio?: string | null; parada_fim?: string | null; descricao?: string | null; causa?: string | null; execucao?: string; executado_por?: string | null; fornecedor_id?: string | null; horas_internas?: number | null; custo_mao_obra?: number | null; custo_servico_externo?: number | null; equipamento_id?: string };

export default function CamposManutencao({ m = {}, equipamentos, fornecedores }: { m?: M; equipamentos: { id: string; nome: string; tag: string | null }[]; fornecedores: { id: string; nome: string }[] }) {
  return (
    <>
      <div className="linha">
        <div><label htmlFor="equipamento_id">Equipamento</label>
          <select id="equipamento_id" name="equipamento_id" defaultValue={m.equipamento_id ?? ""} required>
            <option value="" disabled>Escolha…</option>
            {equipamentos.map((e) => <option key={e.id} value={e.id}>{e.nome}{e.tag ? ` (${e.tag})` : ""}</option>)}
          </select></div>
        <div style={{ flex: 1, minWidth: 220 }}><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" defaultValue={m.titulo ?? ""} required style={{ width: "100%" }} /></div>
        <div><label htmlFor="tipo">Tipo</label>
          <select id="tipo" name="tipo" defaultValue={m.tipo ?? "corretiva"}>{Object.entries(TIPO_MANUT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <div className="linha">
        <div><label htmlFor="parada_inicio">Início da parada</label><input id="parada_inicio" name="parada_inicio" type="datetime-local" defaultValue={paraInputDataHora(m.parada_inicio)} /></div>
        <div><label htmlFor="parada_fim">Fim da parada</label><input id="parada_fim" name="parada_fim" type="datetime-local" defaultValue={paraInputDataHora(m.parada_fim)} /></div>
      </div>
      <label htmlFor="descricao">Descrição do problema (opcional)</label><textarea id="descricao" name="descricao" rows={2} defaultValue={m.descricao ?? ""} style={{ width: "100%" }} />
      <label htmlFor="causa">Causa (opcional)</label><input id="causa" name="causa" defaultValue={m.causa ?? ""} style={{ width: "100%" }} />
      <div className="linha">
        <div><label htmlFor="execucao">Execução</label>
          <select id="execucao" name="execucao" defaultValue={m.execucao ?? "interna"}>{Object.entries(EXECUCAO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label htmlFor="executado_por">Quem executou (opcional)</label><input id="executado_por" name="executado_por" defaultValue={m.executado_por ?? ""} /></div>
        <div><label htmlFor="fornecedor_id">Fornecedor (opcional)</label>
          <select id="fornecedor_id" name="fornecedor_id" defaultValue={m.fornecedor_id ?? ""}><option value="">Nenhum</option>{fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></div>
      </div>
      <div className="linha">
        <div><label htmlFor="horas_internas">Horas internas</label><input id="horas_internas" name="horas_internas" inputMode="decimal" defaultValue={m.horas_internas ?? ""} size={8} /></div>
        <div><label htmlFor="custo_mao_obra">Custo da mão de obra interna (R$)</label><input id="custo_mao_obra" name="custo_mao_obra" inputMode="decimal" defaultValue={m.custo_mao_obra ?? ""} size={12} /></div>
        <div><label htmlFor="custo_servico_externo">Custo do serviço externo (R$)</label><input id="custo_servico_externo" name="custo_servico_externo" inputMode="decimal" defaultValue={m.custo_servico_externo ?? ""} size={12} /></div>
      </div>
    </>
  );
}
