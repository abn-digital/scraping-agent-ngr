import { teclasDe } from "@/lib/atajos";
import { cn } from "@/lib/cn";

// Un atajo como se ve: cada tecla en su chip, con ⌘ en una Mac y Ctrl en el
// resto. Un <kbd> adentro de otro es cómo HTML dice "estas teclas juntas".
// `hundida` cuando va sobre papel hundido (la opción activa de una lista): ahí
// el chip sube al papel de arriba para no desaparecer.
export function Tecla({
  combinacion,
  hundida = false,
  className,
}: {
  combinacion: string;
  hundida?: boolean;
  className?: string;
}) {
  return (
    <kbd className={cn("inline-flex shrink-0 items-center gap-1 font-sans", className)}>
      {teclasDe(combinacion).map((t, i) => (
        <kbd
          key={i}
          className={cn(
            "min-w-5 rounded-chip px-1.5 py-px text-center font-mono text-micro text-ink-2",
            hundida ? "bg-paper-raised" : "bg-paper-sunken",
          )}
        >
          {t}
        </kbd>
      ))}
    </kbd>
  );
}
