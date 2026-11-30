import { signIn } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="card" style={{ maxWidth: 360, margin: "60px auto" }}>
      <h1>Entrar</h1>
      <form action={signIn}>
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required style={{ width: "100%" }} />
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" required style={{ width: "100%" }} />
        {erro && <p className="erro">E-mail ou senha incorretos</p>}
        <p><button type="submit">Entrar</button></p>
      </form>
    </div>
  );
}
