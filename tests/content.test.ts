import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as loja from "@/content/loja";
import * as site from "@/content/site";

// Pega todo caminho "/images/..." ou "/icons/..." citado nos arquivos de conteúdo.
function caminhos(valor: unknown, achados: string[] = []): string[] {
  if (typeof valor === "string" && /^\/(images|icons)\//.test(valor)) achados.push(valor);
  else if (Array.isArray(valor)) valor.forEach((v) => caminhos(v, achados));
  else if (valor && typeof valor === "object") Object.values(valor).forEach((v) => caminhos(v, achados));
  return achados;
}

describe("conteúdo do site", () => {
  it("toda imagem citada em src/content existe em public/", () => {
    const todos = [...caminhos(site), ...caminhos(loja)];
    expect(todos.length).toBeGreaterThan(10);
    const faltando = todos.filter((c) => !existsSync(path.join(process.cwd(), "public", c)));
    expect(faltando).toEqual([]);
  });

  it("preços da vitrine em centavos inteiros e slugs únicos", () => {
    for (const p of loja.produtos) expect(Number.isInteger(p.precoCentavos) && p.precoCentavos > 0).toBe(true);
    const slugs = loja.produtos.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
