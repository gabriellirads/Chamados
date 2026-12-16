import { auth, db } from "./auth";
import { statuses, priorities, roles } from "./options";
const fail = (error = "Operação não permitida", status = 403) =>
  Response.json({ error }, { status });
const select = {
  id: true,
  name: true,
  email: true,
  role: true,
  blocked: true,
} as const;
export async function painel(
  headers: Headers,
  data: Record<string, any> = {},
  post = false,
) {
  const session = await auth.api.getSession({ headers });
  if (!session) return fail("Entre para continuar", 401);
  return db.$transaction(
    async (tx) => {
      const me = await tx.user.findUnique({
        where: { id: session.user.id },
        select,
      });
      if (!me || me.blocked) return fail("Conta desativada");
      const admin = me.role === roles[0],
        tech = me.role === roles[1];
      const { action, id, title, body, priority, status, role, blocked } = data;
      if (post) {
        if (action === "user") {
          if (
            !admin ||
            id === me.id ||
            !roles.includes(role) ||
            typeof blocked !== "boolean" ||
            typeof id !== "string"
          )
            return fail();
          if (blocked || role !== roles[1])
            await tx.ticket.updateMany({
              where: { tech: id },
              data: { tech: null },
            });
          await tx.user.updateMany({ where: { id }, data: { role, blocked } });
          if (blocked) await tx.session.deleteMany({ where: { userId: id } });
        } else if (action === "delete") {
          if (!admin || !Number.isSafeInteger(id)) return fail();
          await tx.ticket.deleteMany({ where: { id } });
        } else {
          if (
            typeof title !== "string" ||
            !title.trim() ||
            title.length > 120 ||
            typeof body !== "string" ||
            !body.trim() ||
            body.length > 4000 ||
            !priorities.includes(priority)
          )
            return fail("Confira os campos", 400);
          const fields = { title: title.trim(), body: body.trim(), priority };
          if (action === "create" && !tech) {
            await tx.ticket.create({ data: { ...fields, owner: me.id } });
          } else if (
            action === "edit" &&
            Number.isSafeInteger(id) &&
            statuses.includes(status) &&
            (admin || tech)
          ) {
            const assigned = admin ? data.tech || null : me.id;
            if (
              assigned &&
              (typeof assigned !== "string" ||
                !(await tx.user.findFirst({
                  where: { id: assigned, role: roles[1], blocked: false },
                })))
            )
              return fail();
            const changed = await tx.ticket.updateMany({
              where: admin ? { id } : { id, tech: me.id },
              data: { ...fields, status, tech: assigned },
            });
            if (!changed.count) return fail();
          } else return fail();
        }
      }
      const list = await tx.ticket.findMany({
        where: admin ? {} : tech ? { tech: me.id } : { owner: me.id },
        include: {
          requester: { select: { name: true } },
          agent: { select: { name: true } },
        },
        orderBy: { id: "desc" },
      });
      const tickets = list.map(({ requester, agent, ...ticket }) => ({
        ...ticket,
        requester: requester.name,
        agent: agent?.name ?? null,
      }));
      const users = admin
        ? await tx.user.findMany({ select, orderBy: { name: "asc" } })
        : [];
      return Response.json({ me, tickets, users });
    },
    { isolationLevel: "Serializable" },
  );
}
