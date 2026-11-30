type F = { nome?: string; contato?: string | null; tipo_servico?: string | null; prazo_dias?: number | null; condicoes_pagamento?: string | null; observacoes?: string | null };
export default function CamposFornecedor({ f = {} }: { f?: F }) {
  return (
    <>
      <div className="linha">
        <div><label htmlFor="nome">Nome</label><input id="nome" name="nome" defaultValue={f.nome ?? ""} required /></div>
        <div><label htmlFor="contato">Contato (opcional)</label><input id="contato" name="contato" defaultValue={f.contato ?? ""} /></div>
        <div><label htmlFor="tipo_servico">Tipo de serviço (opcional)</label><input id="tipo_servico" name="tipo_servico" defaultValue={f.tipo_servico ?? ""} /></div>
      </div>
      <div className="linha">
        <div><label htmlFor="prazo_dias">Prazo (dias, opcional)</label><input id="prazo_dias" name="prazo_dias" inputMode="numeric" defaultValue={f.prazo_dias ?? ""} size={8} /></div>
        <div><label htmlFor="condicoes_pagamento">Condições de pagamento (opcional)</label><input id="condicoes_pagamento" name="condicoes_pagamento" defaultValue={f.condicoes_pagamento ?? ""} /></div>
      </div>
      <label htmlFor="observacoes">Observações (opcional)</label><textarea id="observacoes" name="observacoes" rows={2} defaultValue={f.observacoes ?? ""} style={{ width: "100%" }} />
    </>
  );
}
