import { createServerClient } from "@/lib/supabase/server";
import { listarEquipamentos } from "@/app/equipamentos/actions";
import CamposManutencao from "../CamposManutencao";
import NovaManutencao from "./NovaManutencao";

export default async function Nova() {
  const [equipamentos, { data: fornecedores }] = await Promise.all([listarEquipamentos(), (await createServerClient()).from("fornecedores").select("id, nome").order("nome")]);
  return (
    <>
      <h1>Nova manutenção</h1>
      {equipamentos.length === 0 && <p className="erro" role="alert">Cadastre ao menos um equipamento antes de registrar uma manutenção.</p>}
      <NovaManutencao><CamposManutencao equipamentos={equipamentos} fornecedores={fornecedores ?? []} /></NovaManutencao>
    </>
  );
}
