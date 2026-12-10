import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Dialog as D } from "radix-ui";
import { Search } from "lucide-react";
import { useFocoDeVuelta } from "@/hooks/useFocoDeVuelta";
import { cn } from "@/lib/cn";
import { filtrar, POR_GRUPO, type OpcionDePaleta } from "@/lib/paleta";
import { plural } from "@/lib/plural";
import { Tecla } from "./Tecla";

/**
 * La paleta de ⌘K: un campo arriba de la pantalla y la lista de lo que se
 * puede hacer o adónde ir, que se filtra mientras se escribe. Es un combobox:
 * el foco se queda en el campo y las flechas mueven la opción activa.
 *
 * `onElegir` corre cuando la paleta ya cerró y el foco volvió a donde estaba:
 * así una acción que abre otra hoja no pelea por el foco con esta, y al
 * cambiar de pantalla el Shell lleva el foco al contenido nuevo.
 */
export function Paleta<T extends OpcionDePaleta>({
  open,
  onOpenChange,
  titulo,
  placeholder,
  opciones,
  onElegir,
  porGrupo = POR_GRUPO,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** Lo que lee el lector de pantalla al abrirla. */
  titulo: string;
  placeholder: string;
  opciones: readonly T[];
  onElegir: (opcion: T) => void;
  /** Cuántas opciones de cada grupo, como mucho. */
  porGrupo?: number;
}) {
  const foco = useFocoDeVuelta();
  const elegida = useRef<T | null>(null);

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-ink/45 backdrop-blur-[2px] data-[state=open]:animate-fade data-[state=closed]:animate-fade-out" />
        <D.Content
          aria-describedby={undefined}
          onOpenAutoFocus={foco.onOpenAutoFocus}
          onCloseAutoFocus={(e) => {
            foco.onCloseAutoFocus(e);
            const o = elegida.current;
            elegida.current = null;
            if (o) onElegir(o);
          }}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-2rem)] max-w-[620px] -translate-x-1/2
            overflow-hidden rounded-sheet border border-rule-strong bg-paper-raised shadow-sheet focus:outline-hidden
            data-[state=open]:animate-paleta-in data-[state=closed]:animate-paleta-out"
        >
          <D.Title className="sr-only">{titulo}</D.Title>
          <Contenido
            placeholder={placeholder}
            opciones={opciones}
            porGrupo={porGrupo}
            onElegir={(o) => {
              elegida.current = o;
              onOpenChange(false);
            }}
          />
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

function Contenido<T extends OpcionDePaleta>({
  placeholder,
  opciones,
  porGrupo,
  onElegir,
}: {
  placeholder: string;
  opciones: readonly T[];
  porGrupo: number;
  onElegir: (opcion: T) => void;
}) {
  const [consulta, setConsulta] = useState("");
  const [activa, setActiva] = useState(0);
  const id = useId();
  const visibles = useMemo(
    () => filtrar(opciones, consulta, porGrupo),
    [opciones, consulta, porGrupo],
  );
  const indice = Math.min(activa, Math.max(0, visibles.length - 1));
  const actual = visibles[indice];
  const grupos = [...new Set(visibles.map((o) => o.grupo))];

  // Con las flechas, la opción activa no puede quedar fuera de la vista.
  useEffect(() => {
    document.getElementById(`${id}-${indice}`)?.scrollIntoView({ block: "nearest" });
  }, [id, indice]);

  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (visibles.length === 0) return;
      const paso = e.key === "ArrowDown" ? 1 : -1;
      setActiva((indice + paso + visibles.length) % visibles.length);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (actual) onElegir(actual);
    }
  };

  return (
    <>
      <div className="relative border-b border-rule">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4"
        />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={actual ? `${id}-${indice}` : undefined}
          aria-label={placeholder}
          placeholder={placeholder}
          value={consulta}
          onChange={(e) => {
            setConsulta(e.target.value);
            setActiva(0);
          }}
          onKeyDown={alTeclear}
          autoComplete="off"
          spellCheck={false}
          className="h-14 w-full bg-transparent pl-12 pr-5 text-lede text-ink outline-hidden placeholder:text-ink-4"
        />
      </div>

      <div
        id={`${id}-lista`}
        role="listbox"
        aria-label="Resultados"
        className="scrollbar-thin max-h-[min(56vh,480px)] overflow-y-auto py-2"
      >
        {visibles.length === 0 ? (
          <p className="px-5 py-6 text-base text-ink-3">Nada coincide con “{consulta.trim()}”.</p>
        ) : (
          grupos.map((g, ig) => (
            <div key={g} role="group" aria-labelledby={`${id}-g${ig}`} className="py-1">
              <p id={`${id}-g${ig}`} className="label px-5 pb-1 pt-2">
                {g}
              </p>
              {visibles.map((o, i) =>
                o.grupo !== g ? null : (
                  <div
                    key={o.id}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={i === indice}
                    onMouseMove={() => i !== indice && setActiva(i)}
                    onClick={() => onElegir(o)}
                    className={cn(
                      "mx-2 flex cursor-pointer items-center gap-3 rounded-control px-3 py-2",
                      i === indice ? "bg-paper-sunken text-ink" : "text-ink-2",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate text-base">{o.etiqueta}</span>
                    {o.detalle && (
                      <span className="max-w-[45%] shrink-0 truncate text-meta text-ink-3">
                        {o.detalle}
                      </span>
                    )}
                    {o.tecla && <Tecla combinacion={o.tecla} hundida={i === indice} />}
                  </div>
                ),
              )}
            </div>
          ))
        )}
      </div>

      <footer className="hidden items-center gap-5 border-t border-rule px-5 py-2.5 text-meta text-ink-3 md:flex">
        <span className="flex items-center gap-1.5">
          <Tecla combinacion="arrowup" />
          <Tecla combinacion="arrowdown" />
          moverse
        </span>
        <span className="flex items-center gap-1.5">
          <Tecla combinacion="enter" />
          elegir
        </span>
        <span className="flex items-center gap-1.5">
          <Tecla combinacion="escape" />
          cerrar
        </span>
      </footer>

      <p aria-live="polite" className="sr-only">
        {consulta.trim() ? plural(visibles.length, "resultado") : ""}
      </p>
    </>
  );
}
