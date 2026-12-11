"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";

const campo =
  "min-h-11 w-full rounded-full border border-border-strong bg-bg-elevated px-4 py-3 text-[17px] leading-[26px] placeholder:text-text-muted";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Entrada com e-mail e senha (Supabase Auth). Mesmo cartão do estado "Sem lote aberto".
 * Sem Supabase configurado (.env), entra direto no painel de exemplo para revisar as telas.
 */
export function LoginForm({ texto, destino, aviso, rodape }: { texto: string; destino: string; aviso?: string; rodape?: { texto: string; href: string; label: string } }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setErro(null);
    if (!url || !anon) return router.push(destino);

    setEnviando(true);
    const { error } = await createBrowserClient(url, anon).auth.signInWithPassword({
      email: String(dados.get("email")),
      password: String(dados.get("senha")),
    });
    setEnviando(false);
    if (error) return setErro("E-mail ou senha incorretos. Confira e tente de novo.");
    router.push(destino);
  }

  return (
    <form onSubmit={entrar} className="flex flex-col items-center gap-4 rounded-3xl border border-border-default bg-bg-surface p-8 text-center">
      <div className="relative h-16 w-[72px]">
        <Image src="/images/marca/garra.png" alt="" fill sizes="72px" className="object-contain" />
      </div>
      <p className="text-[17px] leading-[26px] text-pretty text-text-secondary">{texto}</p>

      <div className="flex w-full flex-col gap-2 text-left">
        <label htmlFor="login-email" className="text-[15px] leading-5 font-semibold">
          E-mail
        </label>
        <input id="login-email" name="email" type="email" autoComplete="email" required placeholder="voce@exemplo.com" className={campo} />
      </div>
      <div className="flex w-full flex-col gap-2 text-left">
        <label htmlFor="login-senha" className="text-[15px] leading-5 font-semibold">
          Senha
        </label>
        <input id="login-senha" name="senha" type="password" autoComplete="current-password" required minLength={6} className={campo} />
      </div>

      {erro && (
        <p role="alert" className="w-full text-left text-[15px] leading-[22px] text-error">
          {erro}
        </p>
      )}

      <Button type="submit" size="l" className="w-full" disabled={enviando}>
        {enviando ? "Entrando..." : "Entrar"}
      </Button>

      {aviso && <p className="text-[15px] leading-[22px] text-pretty text-text-muted">{aviso}</p>}
      {rodape && (
        <p className="text-[15px] leading-[22px] text-text-secondary">
          {rodape.texto}{" "}
          <Link href={rodape.href} className="font-semibold text-text-accent">
            {rodape.label}
          </Link>
        </p>
      )}
    </form>
  );
}
