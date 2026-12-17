import { Prisma } from "@prisma/client";
import { auth, db } from "./auth";
import { statuses, priorities, roles } from "./options";

const ADMIN = roles[0];
const TECNICO = roles[1];

const dadosUsuario = {
  id: true,
  name: true,
  email: true,
  role: true,
  blocked: true,
} as const;

type Transacao = Prisma.TransactionClient;

type Usuario = Prisma.UserGetPayload<{
  select: typeof dadosUsuario;
}>;

function erro(mensagem = "Operação não permitida", status = 403) {
  return Response.json({ error: mensagem }, { status });
}

async function atualizarUsuario(
  tx: Transacao,
  usuario: Usuario,
  dados: Record<string, any>,
) {
  const { id, role, blocked } = dados;

  if (usuario.role !== ADMIN || id === usuario.id) {
    return erro();
  }

  if (
    typeof id !== "string" ||
    !roles.includes(role) ||
    typeof blocked !== "boolean"
  ) {
    return erro();
  }

  if (blocked || role !== TECNICO) {
    await tx.ticket.updateMany({
      where: { tech: id },
      data: { tech: null },
    });
  }

  await tx.user.updateMany({
    where: { id },
    data: { role, blocked },
  });

  if (blocked) {
    await tx.session.deleteMany({
      where: { userId: id },
    });
  }
}

async function excluirChamado(
  tx: Transacao,
  usuario: Usuario,
  id: number,
) {
  if (usuario.role !== ADMIN || !Number.isSafeInteger(id)) {
    return erro();
  }

  await tx.ticket.deleteMany({
    where: { id },
  });
}

function validarChamado(dados: Record<string, any>) {
  const { title, body, priority } = dados;

  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 120
  ) {
    return false;
  }

  if (
    typeof body !== "string" ||
    !body.trim() ||
    body.length > 4000
  ) {
    return false;
  }

  return priorities.includes(priority);
}

async function salvarChamado(
  tx: Transacao,
  usuario: Usuario,
  dados: Record<string, any>,
) {
  const { action, id, title, body, priority, status } = dados;

  const administrador = usuario.role === ADMIN;
  const tecnico = usuario.role === TECNICO;

  if (!validarChamado(dados)) {
    return erro("Confira os campos", 400);
  }

  const campos = {
    title: title.trim(),
    body: body.trim(),
    priority,
  };

  if (action === "create") {
    if (tecnico) {
      return erro();
    }

    await tx.ticket.create({
      data: {
        ...campos,
        owner: usuario.id,
      },
    });

    return;
  }

  if (action !== "edit" || (!administrador && !tecnico)) {
    return erro();
  }

  if (!Number.isSafeInteger(id) || !statuses.includes(status)) {
    return erro();
  }

  const responsavel = administrador
    ? dados.tech || null
    : usuario.id;

  if (responsavel) {
    if (typeof responsavel !== "string") {
      return erro();
    }

    const tecnicoAtivo = await tx.user.findFirst({
      where: {
        id: responsavel,
        role: TECNICO,
        blocked: false,
      },
    });

    if (!tecnicoAtivo) {
      return erro();
    }
  }

  const filtro = administrador
    ? { id }
    : { id, tech: usuario.id };

  const resultado = await tx.ticket.updateMany({
    where: filtro,
    data: {
      ...campos,
      status,
      tech: responsavel,
    },
  });

  if (resultado.count === 0) {
    return erro();
  }
}

async function listarChamados(
  tx: Transacao,
  usuario: Usuario,
) {
  let filtro: Prisma.TicketWhereInput = {};

  if (usuario.role === TECNICO) {
    filtro = { tech: usuario.id };
  } else if (usuario.role !== ADMIN) {
    filtro = { owner: usuario.id };
  }

  const chamados = await tx.ticket.findMany({
    where: filtro,
    include: {
      requester: {
        select: { name: true },
      },
      agent: {
        select: { name: true },
      },
    },
    orderBy: {
      id: "desc",
    },
  });

  return chamados.map(({ requester, agent, ...chamado }) => ({
    ...chamado,
    requester: requester.name,
    agent: agent?.name ?? null,
  }));
}

export async function painel(
  headers: Headers,
  data: Record<string, any> = {},
  post = false,
) {
  const session = await auth.api.getSession({ headers });

  if (!session) {
    return erro("Entre para continuar", 401);
  }

  return db.$transaction(
    async (tx) => {
      const usuario = await tx.user.findUnique({
        where: {
          id: session.user.id,
        },
        select: dadosUsuario,
      });

      if (!usuario || usuario.blocked) {
        return erro("Conta desativada");
      }

      if (post) {
        let resposta;

        switch (data.action) {
          case "user":
            resposta = await atualizarUsuario(tx, usuario, data);
            break;

          case "delete":
            resposta = await excluirChamado(tx, usuario, data.id);
            break;

          case "create":
          case "edit":
            resposta = await salvarChamado(tx, usuario, data);
            break;

          default:
            return erro();
        }

        if (resposta) {
          return resposta;
        }
      }

      const tickets = await listarChamados(tx, usuario);

      let users: Usuario[] = [];

      if (usuario.role === ADMIN) {
        users = await tx.user.findMany({
          select: dadosUsuario,
          orderBy: {
            name: "asc",
          },
        });
      }

      return Response.json({
        me: usuario,
        tickets,
        users,
      });
    },
    {
      isolationLevel: "Serializable",
    },
  );
}