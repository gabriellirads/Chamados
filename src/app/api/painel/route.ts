import { painel } from "../../../lib/painel";
const fail = (error = "Operação não permitida", status = 403) =>
  Response.json({ error }, { status });
async function handle(req: Request) {
  const post = req.method === "POST";
  if (
    post &&
    (!req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return fail();
  const data = post ? await req.json().catch(() => null) : {};
  if (!data) return fail();
  return painel(req.headers, data, post);
}
export { handle as GET, handle as POST };
