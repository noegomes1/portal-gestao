import type { ReactNode } from "react";
import { createServerClient } from "@/lib/supabase/server";
import Shell from "@/components/Shell";
import "./globals.css";

export const metadata = { title: "EON · Portal de Gestão" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <html lang="pt-BR">
      <body>
        {user ? <Shell>{children}</Shell> : <main className="solo">{children}</main>}
      </body>
    </html>
  );
}
