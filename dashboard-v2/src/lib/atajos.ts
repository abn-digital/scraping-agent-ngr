// Los atajos de teclado de toda la app: qué combinación es una tecla, si le
// toca a la app o al campo donde se está escribiendo, y cómo se muestra.
//
// Una combinación se escribe en minúscula y con "mod" para Ctrl o ⌘: "mod+k",
// "?", "/", "n", "shift+n". Ctrl y ⌘ valen igual en cualquier sistema: en una
// Mac nadie aprieta Ctrl+K sin querer buscar, y así un teclado de PC enchufado
// a una Mac también anda.

export interface Tecla {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

const plataformaActual = () => (typeof navigator === "undefined" ? "" : navigator.platform);

export const esMac = (plataforma = plataformaActual()) => /Mac|iPhone|iPad/.test(plataforma);

/**
 * La combinación de una tecla apretada, o null si no es un atajo posible. Alt
 * nunca: en una Mac escribe letras (ñ, @, ¿) en muchos teclados.
 *
 * Un signo (?, /, [) se nombra por lo que escribe y no por cómo se llega a
 * él: el "?" lleva Shift en un teclado y en otro no.
 */
export function combinacionDe(e: Tecla): string | null {
  if (e.altKey || e.key === "Dead" || e.key === "Unidentified") return null;
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  if (["control", "meta", "shift", "alt", "capslock"].includes(key)) return null;
  const esLetra = /^[a-z0-9]$/.test(key);
  const partes = [mod && "mod", e.shiftKey && (esLetra || key.length > 1) && "shift", key];
  return partes.filter(Boolean).join("+");
}

/**
 * Un lugar donde se escribe o se elige tecleando: ahí las teclas sueltas son
 * de él, no de la app. Un combobox (un Select, la paleta) elige su opción por
 * letra: una "n" ahí no puede crear nada.
 */
export function esCampo(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el.getAttribute("role") === "combobox") return true;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;
  return ![
    "button",
    "checkbox",
    "radio",
    "range",
    "color",
    "file",
    "submit",
    "reset",
    "image",
  ].includes(el.type);
}

const NOMBRES: Record<string, [mac: string, resto: string]> = {
  mod: ["⌘", "Ctrl"],
  shift: ["⇧", "Shift"],
  enter: ["Enter", "Enter"],
  escape: ["Esc", "Esc"],
  arrowup: ["↑", "↑"],
  arrowdown: ["↓", "↓"],
  arrowleft: ["←", "←"],
  arrowright: ["→", "→"],
  backspace: ["⌫", "Backspace"],
  delete: ["Supr", "Supr"],
  tab: ["Tab", "Tab"],
  " ": ["Espacio", "Espacio"],
};

/** Las teclas de una combinación como se muestran: "mod+k" es ["⌘", "K"] en una Mac y ["Ctrl", "K"] en el resto. */
export function teclasDe(combinacion: string, plataforma = plataformaActual()): string[] {
  const mac = esMac(plataforma);
  // "+" separa las teclas, salvo cuando la tecla es el "+" mismo ("mod++").
  const partes = combinacion.endsWith("++")
    ? [...combinacion.slice(0, -2).split("+"), "+"]
    : combinacion.split("+");
  return partes.map((p) => {
    const nombre = NOMBRES[p.toLowerCase()];
    if (nombre) return mac ? nombre[0] : nombre[1];
    return p.length === 1 ? p.toUpperCase() : p;
  });
}
