import { headers } from "next/headers";
import { painel } from "../lib/painel";
import Painel from "./painel";

export default async function Page() {
  const response = await painel(await headers());
  const result = await response.json();

  return (
    <Painel
      initialData={response.ok ? result : null}
      initialError={response.status === 403 ? result.error : ""}
    />
  );
}
