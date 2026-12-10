// Cliente do Supabase simulado para testes de serviço: registra as chamadas e
// devolve respostas configuradas por função (rpc) e por tabela.
type Res = { data?: unknown; error?: unknown };
type RpcHandler = (args: Record<string, unknown>, call: number) => Res | Promise<Res>;

export function fakeDb(opts: { rpc?: Record<string, RpcHandler>; table?: (table: string, ops: [string, unknown[]][]) => Res } = {}) {
  const calls = { rpc: [] as { name: string; args: Record<string, unknown> }[], from: [] as { table: string; ops: [string, unknown[]][] }[] };
  const count: Record<string, number> = {};
  const from = (table: string) => {
    const ops: [string, unknown[]][] = [];
    calls.from.push({ table, ops });
    const chain: unknown = new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === "then") {
            const r = { data: null, error: null, ...(opts.table?.(table, ops) ?? {}) };
            return (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(r).then(ok, ko);
          }
          return (...args: unknown[]) => {
            ops.push([String(prop), args]);
            return chain;
          };
        },
      },
    );
    return chain;
  };
  const rpc = async (name: string, args: Record<string, unknown> = {}) => {
    calls.rpc.push({ name, args });
    count[name] = (count[name] ?? 0) + 1;
    const r = (await opts.rpc?.[name]?.(args, count[name])) ?? {};
    return { data: null, error: null, ...r };
  };
  return { calls, db: { from, rpc }, rpcNames: () => calls.rpc.map((c) => c.name) };
}
