// Lo que busca la paleta de ⌘K: sin distinguir mayúsculas ni tildes, con las
// palabras en cualquier orden, y pocas por grupo, que más es ruido.

export interface OpcionDePaleta {
  id: string;
  /** El título del grupo donde aparece ("Ir a", "Acciones"). Los grupos salen en el orden en que aparecen. */
  grupo: string;
  etiqueta: string;
  /** Una aclaración a la derecha, más tenue. */
  detalle?: string;
  /** Otras palabras con las que se tiene que encontrar, además de la etiqueta y el detalle. */
  palabras?: string;
  /** Su atajo, si tiene ("n", "mod+shift+e"): se muestra al lado. */
  tecla?: string;
}

/** Minúsculas y sin tildes: "Acción" y "accion" son lo mismo para buscar. */
export function plegar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export const POR_GRUPO = 8;

/** Las que tienen todas las palabras escritas, agrupadas en el orden en que aparecen, hasta `porGrupo` de cada grupo. */
export function filtrar<T extends OpcionDePaleta>(
  opciones: readonly T[],
  consulta: string,
  porGrupo = POR_GRUPO,
): T[] {
  const palabras = plegar(consulta).split(/\s+/).filter(Boolean);
  const grupos = new Map<string, T[]>();
  for (const o of opciones) {
    const texto = plegar(`${o.etiqueta} ${o.detalle ?? ""} ${o.palabras ?? ""} ${o.grupo}`);
    if (!palabras.every((p) => texto.includes(p))) continue;
    const delGrupo = grupos.get(o.grupo) ?? [];
    if (delGrupo.length < porGrupo) delGrupo.push(o);
    grupos.set(o.grupo, delGrupo);
  }
  return [...grupos.values()].flat();
}
