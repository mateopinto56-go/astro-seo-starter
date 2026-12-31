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

test("validar: el último valor bueno y el primero malo de cada límite", () => {
  const dice = (cambio) => validar({ ...generar(ejemplo), ...cambio });
  const geo = (latitude, longitude) => ({ geo: { latitude, longitude } });
  const horario = (opens, closes) => ({ openingHoursSpecification: { opens, closes } });
  for (const bueno of [{ telephone: "+1234567" }, { telephone: "+123456789012345" }, { priceRange: "x".repeat(99) }, geo("90.00000", "-180.00000"), geo("-90.00000", "180.00000"), geo("0.00000", "0.00000"), horario("00:00", "23:59"), horario("09:05:59", "19:30:00"), horario("20:10", "03:45")])
    assert.deepEqual(dice(bueno), [], JSON.stringify(bueno));
  for (const [malo, texto] of [[{ telephone: "+123456" }, /E\.164/], [{ telephone: "+1234567890123456" }, /E\.164/], [{ telephone: "+0234567" }, /E\.164/], [{ priceRange: "x".repeat(100) }, /100 caracteres/],
    [geo("90.00001", "0.00000"), /latitude.*fuera de rango/], [geo("0.00000", "-180.00001"), /longitude.*fuera de rango/], [geo("0.0000", "0.00000"), /latitude.*5 decimales/],
    [geo("", "0.00000"), /latitude.*no es un número/], [geo("norte", "0.00000"), /latitude.*no es un número/], [{ geo: "19.4, -99.1" }, /latitude.*no es un número/],
    [horario("24:00", "03:00"), /«opens»/], [horario("09:00", "18:60"), /«closes»/], [horario("9:00", "18:00"), /«opens»/], [horario("09:00", "18:00:60"), /«closes»/], [{ openingHoursSpecification: "9-18" }, /inválido/], [{ openingHoursSpecification: [null] }, /inválido/]])
    assert.match(dice(malo).join("\n"), texto, JSON.stringify(malo));
  for (const nada of [[], "texto", undefined]) assert.deepEqual(validar(nada), ["Error: el JSON-LD debe ser un objeto."]);
  assert.deepEqual(validar({ "@context": "https://schema.org", "@type": "Store", name: "X", address: { addressCountry: "CO" } }).filter((x) => !x.startsWith("Recomendado")), []);
});

test("generar: de la dirección sale solo lo que se da, y sin datos se dice", () => {
  const campos = { calle: "streetAddress", localidad: "addressLocality", region: "addressRegion", codigoPostal: "postalCode", pais: "addressCountry" };
  for (const [campo, propiedad] of Object.entries(campos)) assert.deepEqual(generar({ direccion: { [campo]: "a" } }).address, { "@type": "PostalAddress", [propiedad]: "a" });
  for (const nada of [undefined, null, "texto"]) assert.throws(() => generar(nada), /Faltan los datos/);
});

test("CLI: sin orden, con otra orden o sin archivo dice cómo se usa y sale con 1", () => {
  for (const args of [[], ["generar"], ["otra", "x.json"]]) {
    const r = spawnSync("node", [raiz("bin/schema-local.js"), ...args], { encoding: "utf8" });
    assert.deepEqual([r.status, r.stdout, r.stderr.split("\n")[0]], [1, "", "Uso:"], args.join(" "));
  }
});
