import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
try {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw Error("Informe o e-mail da conta cadastrada.");
  const result = await db.user.updateMany({
    where: { email },
    data: { role: "Administrador", blocked: false },
  });
  if (!result.count) throw Error("Cadastre a conta primeiro.");
  console.log("Administrador ativado.");
} finally {
  await db.$disconnect();
}
