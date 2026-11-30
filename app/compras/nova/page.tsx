import { listarCategorias } from "@/app/categorias/actions";
import { hoje } from "@/lib/format";
import NovaForm from "./NovaForm";

export default async function Nova() {
  return (<><h1>Nova solicitação</h1><NovaForm categorias={await listarCategorias()} hoje={hoje()} /></>);
}
