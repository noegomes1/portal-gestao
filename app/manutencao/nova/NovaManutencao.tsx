"use client";
import { useActionState } from "react";
import { criarManutencao, type Estado } from "../actions";

export default function NovaManutencao({ children }: { children: React.ReactNode }) {
  const [estado, acao, pendente] = useActionState<Estado, FormData>(criarManutencao, {});
  return (
    <form action={acao} className="card">
      {children}
      {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
      <p><button disabled={pendente}>Registrar manutenção</button></p>
    </form>
  );
}
