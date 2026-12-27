#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { generar, validar } from "../src/index.js";

const USO = `Uso:
  schema-local generar datos.json    imprime el JSON-LD (salida 1 si el horario no se entiende)
  schema-local validar archivo.json  imprime los problemas (salida 1 si hay alguno)`;

const [orden, archivo] = process.argv.slice(2);
if (!["generar", "validar"].includes(orden) || !archivo) {
  console.error(USO);
  process.exit(1);
}

try {
  const json = JSON.parse(readFileSync(archivo, "utf8"));
  if (orden === "generar") {
    console.log(JSON.stringify(generar(json), null, 2));
  } else {
    const problemas = validar(json);
    if (problemas.length) {
      for (const p of problemas) console.log(`- ${p}`);
      process.exit(1);
    }
    console.log("Sin problemas.");
  }
} catch (e) {
  console.error(`Error: ${e instanceof SyntaxError ? `JSON inválido en ${archivo}: ${e.message}` : e.message}`);
  process.exit(1);
}
