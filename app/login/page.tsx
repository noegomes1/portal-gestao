import Image from "next/image";
import { signIn } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="login">
      <div className="marca"><Image src="/eon-logo.png" alt="EON Digital Solutions" width={712} height={325} priority /></div>
      <div className="card">
        <h1>Portal de Gestão</h1>
        <p className="apoio">Manutenção, compras e tarefas.</p>
        <form action={signIn}>
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" required style={{ width: "100%" }} autoComplete="username" />
          <label htmlFor="senha">Senha</label>
          <input id="senha" name="senha" type="password" required style={{ width: "100%" }} autoComplete="current-password" />
          {erro && <p className="erro" role="alert">E-mail ou senha incorretos</p>}
          <p><button type="submit" style={{ width: "100%" }}>Entrar</button></p>
        </form>
      </div>
    </div>
  );
}
