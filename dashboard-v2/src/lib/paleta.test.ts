import { describe, expect, it } from "vitest";
import { filtrar, plegar, type OpcionDePaleta } from "./paleta";

const opcion = (
  id: string,
  grupo: string,
  etiqueta: string,
  extra: Partial<OpcionDePaleta> = {},
): OpcionDePaleta => ({
  id,
  grupo,
  etiqueta,
  ...extra,
});

describe("plegar", () => {
  it("saca tildes y mayúsculas, y deja la ñ como n", () => {
    expect(plegar("Acción Rápida")).toBe("accion rapida");
    expect(plegar("Campaña")).toBe("campana");
  });
});

describe("filtrar", () => {
  const opciones = [
    opcion("nueva", "Acciones", "Nueva nota", { tecla: "n" }),
    opcion("atajos", "Acciones", "Atajos de teclado", { palabras: "ayuda teclas" }),
    opcion("inicio", "Ir a", "Inicio"),
    opcion("uso", "Ir a", "Uso", { detalle: "Gasto de IA" }),
  ];

  it("sin escribir nada, todas, en el orden de sus grupos", () => {
    expect(filtrar(opciones, "  ").map((o) => o.id)).toEqual(["nueva", "atajos", "inicio", "uso"]);
  });

  it("todas las palabras, en cualquier orden, sin tildes", () => {
    expect(filtrar(opciones, "NOTA nueva").map((o) => o.id)).toEqual(["nueva"]);
    expect(filtrar(opciones, "gasto").map((o) => o.id)).toEqual(["uso"]);
    expect(filtrar(opciones, "ayuda").map((o) => o.id)).toEqual(["atajos"]);
  });

  it("nada que coincida es una lista vacía", () => {
    expect(filtrar(opciones, "zzz")).toEqual([]);
  });

  it("pocas por grupo", () => {
    const muchas = Array.from({ length: 12 }, (_, i) => opcion(`n${i}`, "Notas", `Nota ${i}`));
    expect(
      filtrar([...muchas, ...opciones], "", 8).filter((o) => o.grupo === "Notas"),
    ).toHaveLength(8);
  });
});
