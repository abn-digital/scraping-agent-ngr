import { describe, expect, it } from "vitest";
import { combinacionDe, esCampo, teclasDe } from "./atajos";

const tecla = (key: string, extra: Partial<Parameters<typeof combinacionDe>[0]> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
});

describe("combinacionDe", () => {
  it("Ctrl y ⌘ son la misma tecla de comando", () => {
    expect(combinacionDe(tecla("k", { ctrlKey: true }))).toBe("mod+k");
    expect(combinacionDe(tecla("k", { metaKey: true }))).toBe("mod+k");
    expect(combinacionDe(tecla("K", { metaKey: true, shiftKey: true }))).toBe("mod+shift+k");
  });

  it("un signo se nombra por lo que escribe, con Shift o sin él", () => {
    expect(combinacionDe(tecla("?", { shiftKey: true }))).toBe("?");
    expect(combinacionDe(tecla("?"))).toBe("?");
    expect(combinacionDe(tecla("/"))).toBe("/");
  });

  it("una letra con Shift es otra combinación", () => {
    expect(combinacionDe(tecla("n"))).toBe("n");
    expect(combinacionDe(tecla("N", { shiftKey: true }))).toBe("shift+n");
  });

  it("las teclas con nombre van en minúscula", () => {
    expect(combinacionDe(tecla("Enter", { metaKey: true }))).toBe("mod+enter");
    expect(combinacionDe(tecla("ArrowDown"))).toBe("arrowdown");
  });

  it("Alt, una tecla muerta o un modificador solo no son atajos", () => {
    expect(combinacionDe(tecla("ñ", { altKey: true }))).toBeNull();
    expect(combinacionDe(tecla("Dead"))).toBeNull();
    expect(combinacionDe(tecla("Meta", { metaKey: true }))).toBeNull();
    expect(combinacionDe(tecla("Shift", { shiftKey: true }))).toBeNull();
  });
});

describe("esCampo", () => {
  it("donde se escribe es un campo", () => {
    expect(esCampo(document.createElement("textarea"))).toBe(true);
    expect(esCampo(document.createElement("input"))).toBe(true);
    const fecha = document.createElement("input");
    fecha.type = "date";
    expect(esCampo(fecha)).toBe(true);
  });

  it("un botón, una casilla o nada no son campos", () => {
    expect(esCampo(document.createElement("button"))).toBe(false);
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    expect(esCampo(casilla)).toBe(false);
    expect(esCampo(null)).toBe(false);
  });

  it("un combobox elige por letra: es un campo", () => {
    const select = document.createElement("button");
    select.setAttribute("role", "combobox");
    expect(esCampo(select)).toBe(true);
  });

  it("un texto editable es un campo", () => {
    const div = document.createElement("div");
    div.contentEditable = "true";
    // jsdom no calcula isContentEditable.
    Object.defineProperty(div, "isContentEditable", { value: true });
    expect(esCampo(div)).toBe(true);
  });
});

describe("teclasDe", () => {
  it("en una Mac, ⌘ y ⇧", () => {
    expect(teclasDe("mod+k", "MacIntel")).toEqual(["⌘", "K"]);
    expect(teclasDe("mod+shift+z", "MacIntel")).toEqual(["⌘", "⇧", "Z"]);
  });

  it("en el resto, Ctrl y Shift", () => {
    expect(teclasDe("mod+k", "Win32")).toEqual(["Ctrl", "K"]);
    expect(teclasDe("mod+shift+z", "Linux x86_64")).toEqual(["Ctrl", "Shift", "Z"]);
  });

  it("los signos y las flechas se muestran como son", () => {
    expect(teclasDe("?", "Win32")).toEqual(["?"]);
    expect(teclasDe("arrowup", "Win32")).toEqual(["↑"]);
    expect(teclasDe("mod++", "MacIntel")).toEqual(["⌘", "+"]);
  });
});
