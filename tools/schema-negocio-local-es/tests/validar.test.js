import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { generar, validar } from "../src/index.js";

const raiz = (r) => fileURLToPath(new URL(`../${r}`, import.meta.url));
const ejemplo = JSON.parse(readFileSync(raiz("ejemplos/clinica.json"), "utf8"));

test("generar produce JSON-LD sin problemas en el validador", () => {
  const ld = generar(ejemplo);
  assert.equal(ld["@type"], "MedicalClinic");
  assert.equal(ld.openingHoursSpecification.length, 3);
  assert.deepEqual(validar(ld), []);
});

test("generar usa LocalBusiness por defecto y Physician se acepta", () => {
  assert.equal(generar({ nombre: "X" })["@type"], "LocalBusiness");
  assert.deepEqual(validar(generar({ ...ejemplo, tipo: "Physician" })), []);
});

test("validar: faltan name y address (requeridos)", () => {
  const p = validar({ "@context": "https://schema.org", "@type": "LocalBusiness" });
  assert.ok(p.some((x) => x.startsWith("Requerido") && x.includes("name")));
  assert.ok(p.some((x) => x.startsWith("Requerido") && x.includes("address")));
});

test("validar: recomendados ausentes", () => {
  const p = validar({ "@context": "https://schema.org", "@type": "Bakery", name: "A", address: {} });
  for (const c of ["geo", "openingHoursSpecification", "priceRange", "telephone", "url"]) {
    assert.ok(p.some((x) => x.startsWith("Recomendado") && x.includes(`«${c}»`)), c);
  }
});

test("validar: @type inexistente", () => {
  const p = validar({ ...generar(ejemplo), "@type": "Panaderia" });
  assert.ok(p.some((x) => x.includes("«Panaderia»")));
});

test("validar: telephone no E.164", () => {
  const p = validar({ ...generar(ejemplo), telephone: "55 0000 0000" });
  assert.ok(p.some((x) => x.includes("E.164")));
});

test("validar: URL relativa", () => {
  const p = validar({ ...generar(ejemplo), url: "/clinica" });
  assert.ok(p.some((x) => x.includes("URL absoluta")));
});

test("validar: geo fuera de rango", () => {
  const p = validar({ ...generar(ejemplo), geo: { "@type": "GeoCoordinates", latitude: 91.12345, longitude: -200.12345 } });
  assert.equal(p.filter((x) => x.includes("fuera de rango")).length, 2);
});

test("validar: geo con pocos decimales", () => {
  const p = validar({ ...generar(ejemplo), geo: { latitude: 19.4, longitude: -99.1 } });
  assert.equal(p.filter((x) => x.includes("5 decimales")).length, 2);
});

test("validar: hora y día inválidos en horario", () => {
  const p = validar({
    ...generar(ejemplo),
    openingHoursSpecification: [{ dayOfWeek: ["Lunes"], opens: "9am", closes: "18:00" }],
  });
  assert.ok(p.some((x) => x.includes("«opens»")));
  assert.ok(p.some((x) => x.includes("«Lunes»")));
});

test("validar: entrada que no es objeto", () => {
  assert.deepEqual(validar(null), ["Error: el JSON-LD debe ser un objeto."]);
});

test("CLI: generar y validar salen con 0", () => {
  const cli = raiz("bin/schema-local.js");
  const salida = execFileSync("node", [cli, "generar", raiz("ejemplos/clinica.json")], { encoding: "utf8" });
  assert.equal(JSON.parse(salida)["@type"], "MedicalClinic");
  const r = spawnSync("node", [cli, "validar", raiz("ejemplos/clinica.json")], { encoding: "utf8" });
  assert.equal(r.status, 1, "los datos de entrada no son JSON-LD: debe fallar");
});

test("CLI: validar JSON-LD generado sale 0; horario roto sale 1", (t) => {
  const cli = raiz("bin/schema-local.js");
  const ld = execFileSync("node", [cli, "generar", raiz("ejemplos/clinica.json")], { encoding: "utf8" });
  const dir = mkdtempSync(join(tmpdir(), "schema-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const archivo = join(dir, "x.json");
  writeFileSync(archivo, ld);
  const r = spawnSync("node", [cli, "validar", archivo], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  writeFileSync(archivo, JSON.stringify({ nombre: "X", horario: "Funes 9-18" }));
  const malo = spawnSync("node", [cli, "generar", archivo], { encoding: "utf8" });
  assert.equal(malo.status, 1);
  assert.match(malo.stderr, /No se entiende el día/);
});

test("dirección vacía es un problema; un número con cero final, no", () => {
  const base = { "@context": "https://schema.org", "@type": "LocalBusiness", name: "X" };
  assert.ok(validar({ ...base, address: { "@type": "PostalAddress" } }).some((x) => /«address» está vacío/.test(x)));
  assert.ok(!validar({ ...base, geo: { latitude: 19.4326, longitude: -99.1332 } }).some((x) => /decimales/.test(x)));
});
