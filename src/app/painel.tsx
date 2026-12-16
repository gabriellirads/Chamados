"use client";
import { useState, FormEvent } from "react";
import {
  Plus,
  Search,
  ChevronRight,
  X,
  ArrowUp,
  ArrowDown,
  Minus,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { priorities, statuses, roles } from "../lib/options";
const titulo = (
  <strong className="flex gap-2 items-center text-2xl tracking-tight">
    Chamado
  </strong>
);
function options(items: string[]) {
  return items.map((s) => <option key={s}>{s}</option>);
}
export default function Painel({
  initialData,
  initialError,
}: {
  initialData: unknown;
  initialError: string;
}) {
  const [data, set] = useState<any>(initialData),
    [signup, register] = useState(false),
    [error, err] = useState(initialError),
    [people, page] = useState(false),
    [item, open] = useState<any>(),
    [query, search] = useState(""),
    [status, filter] = useState(""),
    [priority, level] = useState(""),
    [busy, lock] = useState(false);
  async function load(payload?: object) {
    const r = await fetch(
      "/api/painel",
      payload
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        : {},
    );
    const result = await r.json();
    if (!r.ok) {
      if (!payload) set(null);
      if (r.status !== 401) throw Error(result.error);
      if (payload) location.reload();
      return;
    }
    set(result);
    open(null);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    lock(true);
    err("");
    try {
      if (!data) {
        const r = await fetch(
          "/api/auth/" + (signup ? "sign-up" : "sign-in") + "/email",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fields),
          },
        );
        if (!r.ok)
          throw Error(
            signup
              ? "Confira os dados ou use outro e-mail."
              : "E-mail ou senha inválidos.",
          );
        await load();
      } else {
        await load({
          ...fields,
          id: item.id,
          action: people ? "user" : item.id ? "edit" : "create",
          blocked: fields.blocked === "on",
        });
        reset();
      }
    } catch (e: any) {
      err(e.message);
    } finally {
      lock(false);
    }
  }
  function reset() {
    filter("");
    level("");
    search("");
    err("");
  }

  if (!data)
    return (
      <main className="login">
        <form onSubmit={submit} className="panel relative">
          {titulo}
          <h1>{signup ? "Criar conta" : "Entrar no sistema"}</h1>
          <p>
            {signup
              ? "Cadastre-se para solicitar suporte."
              : "Entre para acompanhar seus chamados."}
          </p>
          {signup && (
            <label>
              Nome
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={70}
                pattern=".*\S.*"
              />
            </label>
          )}
          <label>
            E-mail
            <input
              name="email"
              type="email"
              placeholder="voce@empresa.com"
              required
            />
          </label>
          <label>
            Senha
            <input
              name="password"
              type="password"
              placeholder="Mínimo de 8 caracteres"
              required
              minLength={8}
            />
          </label>
          {signup && (
            <label>
              Perfil
              <select name="profile" defaultValue="Solicitante">
                {options([...roles].reverse())}
              </select>
            </label>
          )}
          <small role="alert">{error}</small>
          <Button disabled={busy} className="w-full">
            {signup ? "Criar conta" : "Entrar"}
          </Button>
          <button
            type="button"
            className="link"
            onClick={() => {
              register(!signup);
              err("");
            }}
          >
            {signup ? "Já tenho conta" : "Criar conta"}
          </button>
        </form>
      </main>
    );
  const { me, users, tickets } = data,
    admin = me.role === roles[0],
    tech = me.role === roles[1];
  const rows = tickets.filter(
    (t: any) =>
      t.title.toLowerCase().includes(query.toLowerCase()) &&
      (!status || status === t.status) &&
      (!priority || priority === t.priority),
  );
  return (
    <>
      <header>
        <div className="wrap flex items-center gap-6">
          {titulo}
          <nav>
            {["Painel", ...(admin ? ["Usuários"] : [])].map((s, i) => (
              <button
                key={s}
                className={people === !!i ? "active" : ""}
                onClick={() => {
                  page(!!i);
                  reset();
                }}
              >
                {s}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex gap-3 items-center">
            <div className="hidden sm:block">
              <b>{me.name}</b>
              <p>{me.role}</p>
            </div>
            <button
              className="logout"
              onClick={async () => {
                if (
                  (
                    await fetch("/api/auth/sign-out", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: "{}",
                    })
                  ).ok
                )
                  location.reload();
              }}
            >
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="flex justify-between items-center my-8">
          <h1>{people ? "Usuários" : "Painel de chamados"}</h1>
          {!people && !tech && (
            <Button onClick={() => open({})}>
              <Plus /> Novo chamado
            </Button>
          )}
        </div>
        {people ? (
          <section>
            {users.map((u: any) => (
              <button
                className="user"
                key={u.id}
                disabled={u.id === me.id}
                onClick={() => open(u)}
              >
                <div className="mr-auto text-left">
                  {u.name}
                  <p>{u.email}</p>
                </div>
                {u.blocked ? "Desativado" : u.role}
                {u.id !== me.id && <ChevronRight />}
              </button>
            ))}
          </section>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 summary mb-5">
              {["Total", "Abertos", "Em andamento", "Concluídos"].map(
                (label, i) => {
                  return (
                    <button
                      key={label}
                      className={"stat c" + i}
                      aria-pressed={status === (statuses[i - 1] || "")}
                      onClick={() => filter(statuses[i - 1] || "")}
                    >
                      <span>{label}</span>
                      <strong>
                        {i
                          ? tickets.filter(
                              (t: any) => t.status === statuses[i - 1],
                            ).length
                          : tickets.length}
                      </strong>
                    </button>
                  );
                },
              )}
            </div>
            <section>
              <div className="filters">
                <h2>Chamados</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-3" />
                  <input
                    aria-label="Buscar"
                    placeholder="Buscar por título"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Status"
                  value={status}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">Status</option>
                  {options(statuses)}
                </select>
                <select
                  aria-label="Prioridade"
                  value={priority}
                  onChange={(e) => level(e.target.value)}
                >
                  <option value="">Prioridade</option>
                  {options(priorities)}
                </select>
              </div>
              <div className="row head">
                <span>Chamado</span>
                <span>Status</span>
                <span>Prioridade</span>
                <span>Responsável</span>
                <span>Data</span>
              </div>
              {rows.map((t: any) => {
                const i = priorities.indexOf(t.priority),
                  Icon = [ArrowUp, Minus, ArrowDown][i];
                return (
                  <button className="row" key={t.id} onClick={() => open(t)}>
                    <b>
                      <em>#{t.id}</em> {t.title}
                    </b>
                    <span
                      className={"badge c" + (statuses.indexOf(t.status) + 1)}
                    >
                      {t.status}
                    </span>
                    <span className={"flex gap-1 p" + i}>
                      <Icon />
                      {t.priority}
                    </span>
                    <span>{t.agent || "Não atribuído"}</span>
                    <span>
                      {new Date(t.created).toLocaleDateString("pt-BR", {
                        timeZone: "America/Fortaleza",
                      })}
                    </span>
                    <ChevronRight />
                  </button>
                );
              })}
              {!rows.length && (
                <div className="text-center p-10">
                  Nenhum chamado encontrado.{" "}
                  {(query || priority || status) && (
                    <button className="link" onClick={reset}>
                      Limpar filtros
                    </button>
                  )}
                </div>
              )}
            </section>
          </>
        )}
        {item && (
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onCancel={() => {
              open(null);
              err("");
            }}
          >
            <form onSubmit={submit}>
              <div className="flex justify-between">
                <h2>
                  {people
                    ? item.name
                    : item.id
                      ? "Chamado #" + item.id
                      : "Novo chamado"}
                </h2>
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => {
                    open(null);
                    err("");
                  }}
                >
                  <X />
                </button>
              </div>
              {people ? (
                <>
                  <p>{item.email}</p>
                  <label>
                    Perfil
                    <select name="role" defaultValue={item.role}>
                      {options(roles)}
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="blocked"
                      defaultChecked={!!item.blocked}
                    />{" "}
                    Desativar conta
                  </label>
                  <p>
                    Ao retirar ou desativar um técnico, seus chamados ficam sem
                    responsável.
                  </p>
                </>
              ) : (
                <fieldset disabled={!!item.id && !admin && !tech}>
                  {item.id && <p>Solicitado por {item.requester}</p>}
                  <label>
                    Título
                    <input
                      name="title"
                      required
                      maxLength={120}
                      defaultValue={item.title}
                    />
                  </label>
                  <label>
                    Descrição
                    <textarea
                      name="body"
                      required
                      rows={4}
                      maxLength={4000}
                      defaultValue={item.body}
                    />
                  </label>
                  <label>
                    Prioridade
                    <select
                      name="priority"
                      defaultValue={item.priority || "Média"}
                    >
                      {options(priorities)}
                    </select>
                  </label>
                  {item.id && (
                    <>
                      <label>
                        Status
                        <select name="status" defaultValue={item.status}>
                          {options(statuses)}
                        </select>
                      </label>
                      {admin ? (
                        <label>
                          Responsável
                          <select name="tech" defaultValue={item.tech || ""}>
                            <option value="">Não atribuído</option>
                            {users
                              .filter(
                                (u: any) => u.role === roles[1] && !u.blocked,
                              )
                              .map((u: any) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                          </select>
                        </label>
                      ) : (
                        <p className="mt-4">
                          Responsável — {item.agent || "Não atribuído"}
                        </p>
                      )}
                    </>
                  )}
                </fieldset>
              )}
              <small role="alert">{error}</small>
              <div className="flex justify-end gap-6">
                {!people && admin && item.id && (
                  <button
                    disabled={busy}
                    type="button"
                    className="text-red-700"
                    onClick={() => {
                      if (confirm("Excluir definitivamente este chamado?"))
                        load({ action: "delete", id: item.id }).catch((e) =>
                          err(e.message),
                        );
                    }}
                  >
                    Excluir
                  </button>
                )}
                {(admin || tech || !item.id) && (
                  <Button disabled={busy}>
                    {item.id ? "Salvar alterações" : "Criar chamado"}
                  </Button>
                )}
              </div>
            </form>
          </dialog>
        )}
      </main>
    </>
  );
}
