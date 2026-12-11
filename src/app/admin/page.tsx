import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { SectionTitle } from "@/components/ui/section-title";
import { login } from "@/content/admin";

export const metadata: Metadata = {
  title: "Área da diretoria",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <section className="flex flex-col gap-6 px-6 py-12 lg:mx-auto lg:max-w-xl lg:px-0 lg:py-24">
      <SectionTitle as="h1">{login.titulo}</SectionTitle>
      <LoginForm texto={login.texto} aviso={login.aviso} destino="/admin/painel" />
    </section>
  );
}
