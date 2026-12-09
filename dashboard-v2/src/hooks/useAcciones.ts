import { useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";

/**
 * Algo que la pantalla deja hacer desde el teclado: aparece en la paleta de
 * ⌘K y, si tiene `tecla`, también en "Atajos de teclado" y se hace con esa
 * tecla fuera de un campo. Ninguna borra: lo que no tiene vuelta se hace con
 * el mouse y una confirmación.
 */
export interface Accion {
  id: string;
  etiqueta: string;
  detalle?: string;
  /** Otras palabras con las que se tiene que encontrar en la paleta. */
  palabras?: string;
  /** El grupo de la paleta. Por defecto, "Acciones". */
  grupo?: string;
  /** "n", "shift+n", "mod+shift+e" (ver lib/atajos). Una letra sola es lo más fácil de recordar. */
  tecla?: string;
  hacer: () => void;
}

const registro = new Map<string, Accion[]>();
const escuchas = new Set<() => void>();
let actuales: Accion[] = [];

function publicar() {
  actuales = [...registro.values()].flat();
  escuchas.forEach((f) => f());
}

/**
 * Las acciones que esta pantalla ofrece, solo las que la persona puede hacer
 * ahí (la pantalla ya lo sabe). Se van al salir de la pantalla.
 *
 * Se vuelven a publicar solo cuando cambia qué acciones hay, no en cada
 * render: `hacer` se lee de la última versión al momento de hacerla, así que
 * no hace falta memorizar nada.
 */
export function useAcciones(acciones: readonly Accion[]): void {
  const clave = useId();
  const ultimas = useRef(acciones);
  useLayoutEffect(() => {
    ultimas.current = acciones;
  });

  const firma = acciones
    .map((a) => [a.id, a.etiqueta, a.detalle, a.palabras, a.grupo, a.tecla].join("\u0000"))
    .join("\u0001");

  useLayoutEffect(() => {
    registro.set(
      clave,
      ultimas.current.map((a) => ({
        ...a,
        hacer: () => ultimas.current.find((b) => b.id === a.id)?.hacer(),
      })),
    );
    publicar();
    return () => {
      registro.delete(clave);
      publicar();
    };
  }, [clave, firma]);
}

/** Las acciones de lo que está en pantalla ahora. */
export function useAccionesActuales(): readonly Accion[] {
  return useSyncExternalStore(
    (f) => {
      escuchas.add(f);
      return () => escuchas.delete(f);
    },
    () => actuales,
    () => actuales,
  );
}
