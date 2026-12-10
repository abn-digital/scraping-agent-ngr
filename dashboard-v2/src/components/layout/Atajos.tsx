import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Paleta } from "@/components/ui/Paleta";
import { Sheet } from "@/components/ui/Sheet";
import { Tecla } from "@/components/ui/Tecla";
import { useAccionesActuales } from "@/hooks/useAcciones";
import { combinacionDe, esCampo } from "@/lib/atajos";
import { POR_GRUPO, type OpcionDePaleta } from "@/lib/paleta";
import type { ItemDeNavegacion } from "@/navegacion";

// Todas las teclas que valen en cualquier pantalla viven acá, en un solo
// lugar, y las de cada pantalla llegan por useAcciones:
//
//   ⌘K / Ctrl+K   la paleta: buscar una sección o una acción e ir. Anda
//                 también con el foco en un campo, como en cualquier app.
//   ?             "Atajos de teclado".
//   /             la búsqueda de la pantalla (el CampoBusqueda que haya).
//   [             achicar o expandir el riel.
//
// Fuera de ⌘K, ninguna se dispara con el foco en un campo, y ninguna con un
// diálogo o un menú de la pantalla abierto: ahí las teclas son de quien está
// escribiendo o eligiendo.

/**
 * Un lugar al que se llega por un contexto y no por el riel: la comparativa de
 * cada marca, por ejemplo. Sale en la paleta bajo su `grupo`, después de las
 * secciones.
 */
export interface DestinoDePaleta {
  to: string;
  etiqueta: string;
  grupo: string;
  detalle?: string;
  palabras?: string;
}

type Opcion = OpcionDePaleta & { ir?: string; hacer?: () => void };

// Lo que se está cerrando todavía está en el DOM mientras dura su animación,
// con data-state="closed": eso ya no cuenta como abierto.
const hayAlgoAbierto = () =>
  document.querySelector(
    ':is([role="dialog"], [role="alertdialog"], [role="menu"]):not([data-state="closed"])',
  ) !== null;

export function Atajos({
  onRiel,
  nav,
  destinos = [],
}: {
  onRiel: () => void;
  /** Las secciones del riel, ya recortadas a lo que la cuenta puede ver. */
  nav: ItemDeNavegacion[];
  destinos?: DestinoDePaleta[];
}) {
  const navigate = useNavigate();
  const acciones = useAccionesActuales();
  const [paleta, setPaleta] = useState(false);
  const [ayuda, setAyuda] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const c = combinacionDe(e);
      if (!c) return;
      if (c === "mod+k") {
        // Encima de un diálogo de la pantalla (una confirmación, una hoja) no:
        // primero se termina lo que se estaba haciendo ahí.
        if (!paleta && !ayuda && hayAlgoAbierto()) return;
        e.preventDefault();
        setAyuda(false);
        setPaleta((v) => !v);
        return;
      }
      if (esCampo(document.activeElement) || hayAlgoAbierto()) return;
      if (c === "?") {
        e.preventDefault();
        setAyuda(true);
      } else if (c === "/") {
        // Sin búsqueda en la pantalla, "/" queda para el navegador (en
        // Firefox busca en la página).
        const campo = document.querySelector<HTMLElement>("#contenido [data-busqueda]");
        if (!campo) return;
        e.preventDefault();
        campo.focus();
      } else if (c === "[") {
        e.preventDefault();
        onRiel();
      } else {
        const accion = acciones.find((a) => a.tecla === c);
        if (!accion) return;
        e.preventDefault();
        accion.hacer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [acciones, onRiel, paleta, ayuda]);

  const deLaPantalla: Opcion[] = acciones.map((a) => ({
    id: `accion:${a.id}`,
    grupo: a.grupo ?? "Acciones",
    etiqueta: a.etiqueta,
    detalle: a.detalle,
    palabras: a.palabras,
    tecla: a.tecla,
    hacer: a.hacer,
  }));
  // Primero las acciones, después las secciones y al final los grupos propios
  // (las marcas, los registros de una lista): si no, una pantalla con muchos
  // dejaba las secciones fuera de la vista al abrir.
  const opciones: Opcion[] = [
    ...deLaPantalla.filter((o) => o.grupo === "Acciones"),
    {
      id: "riel",
      grupo: "Acciones",
      etiqueta: "Achicar o expandir el riel",
      palabras: "navegacion menu lateral",
      tecla: "[",
      hacer: onRiel,
    },
    {
      id: "atajos",
      grupo: "Acciones",
      etiqueta: "Atajos de teclado",
      palabras: "ayuda teclas",
      tecla: "?",
      hacer: () => setAyuda(true),
    },
    // El grupo del riel va como detalle: en la paleta las secciones son una
    // sola lista, pero "Datos" o "Administración" siguen sirviendo para buscar.
    ...nav.map((n) => ({
      id: `ir:${n.to}`,
      grupo: "Ir a",
      etiqueta: n.label,
      detalle: n.grupo,
      palabras: "ir seccion",
      ir: n.to,
    })),
    ...destinos.map((d) => ({
      id: `ir:${d.to}`,
      grupo: d.grupo,
      etiqueta: d.etiqueta,
      detalle: d.detalle,
      palabras: d.palabras,
      ir: d.to,
    })),
    ...deLaPantalla.filter((o) => o.grupo !== "Acciones"),
  ];

  const conTecla = acciones.flatMap((a) => (a.tecla ? [{ ...a, tecla: a.tecla }] : []));
  // La lista se arma al abrirla: "/" aparece solo si esta pantalla tiene una búsqueda.
  const conBusqueda = ayuda && document.querySelector("#contenido [data-busqueda]") !== null;

  return (
    <>
      <Paleta
        open={paleta}
        onOpenChange={setPaleta}
        titulo="Buscar e ir"
        placeholder="Buscar una sección o una acción"
        opciones={opciones}
        // Ninguna sección puede quedar afuera de "Ir a", aunque sean más de 8.
        porGrupo={Math.max(POR_GRUPO, nav.length)}
        onElegir={(o) => {
          if (o.ir) void navigate(o.ir);
          else o.hacer?.();
        }}
      />

      <Sheet open={ayuda} onOpenChange={setAyuda} title="Atajos de teclado" width="sm">
        <div className="space-y-6">
          <Grupo titulo="En cualquier pantalla">
            <Fila tecla="mod+k">Buscar una sección o una acción e ir</Fila>
            {conBusqueda && <Fila tecla="/">Ir a la búsqueda de la pantalla</Fila>}
            <Fila tecla="[">Achicar o expandir el riel</Fila>
            <Fila tecla="?">Ver estos atajos</Fila>
          </Grupo>
          {conTecla.length > 0 && (
            <Grupo titulo="En esta pantalla">
              {conTecla.map((a) => (
                <Fila key={a.id} tecla={a.tecla}>
                  {a.etiqueta}
                </Fila>
              ))}
            </Grupo>
          )}
          {/* Las de la plantilla para editar en el lugar y guardar un texto
              largo no van: ninguna pantalla de la app tiene esos campos. */}
          <Grupo titulo="Con algo abierto">
            <Fila tecla="escape">Cerrar la hoja, el menú o el diálogo</Fila>
          </Grupo>
        </div>
      </Sheet>
    </>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="label">{titulo}</h3>
      <dl className="mt-2 divide-y divide-rule">{children}</dl>
    </section>
  );
}

function Fila({ tecla, children }: { tecla: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-base text-ink-2">{children}</dt>
      <dd>
        <Tecla combinacion={tecla} />
      </dd>
    </div>
  );
}
