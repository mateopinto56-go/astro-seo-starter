import { test } from "node:test";
import assert from "node:assert/strict";
import { parsearHorario } from "../src/index.js";

const U = (d) => `https://schema.org/${d}`;
const L_V = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(U);

test("Lun a Vie 9-18", () => {
  assert.deepEqual(parsearHorario("Lun a Vie 9-18"), [
    { "@type": "OpeningHoursSpecification", dayOfWeek: L_V, opens: "09:00", closes: "18:00" },
  ]);
});

test("Sáb 9:30-13:00 con acento y minutos", () => {
  const [h] = parsearHorario("Sáb 9:30-13:00");
  assert.deepEqual(h.dayOfWeek, [U("Saturday")]);
  assert.equal(h.opens, "09:30");
  assert.equal(h.closes, "13:00");
});

test("L-V 8 a 14 y 16 a 20 genera dos tramos", () => {
  const r = parsearHorario("L-V 8 a 14 y 16 a 20");
  assert.equal(r.length, 2);
  assert.deepEqual(r.map((x) => [x.opens, x.closes]), [["08:00", "14:00"], ["16:00", "20:00"]]);
  assert.deepEqual(r[0].dayOfWeek, L_V);
});

test("Domingo cerrado usa 00:00-00:00 (Google)", () => {
  const [h] = parsearHorario("Domingo cerrado");
  assert.deepEqual(h.dayOfWeek, [U("Sunday")]);
  assert.equal(h.opens, "00:00");
  assert.equal(h.closes, "00:00");
});

test("24 horas usa 00:00-23:59 en los siete días", () => {
  const [h] = parsearHorario("24 horas");
  assert.equal(h.dayOfWeek.length, 7);
  assert.equal(h.opens, "00:00");
  assert.equal(h.closes, "23:59");
});

test("varios grupos separados por punto y coma", () => {
  const r = parsearHorario("Lun a Vie 9-18; Sáb 9:30-13:00; Domingo cerrado");
  assert.equal(r.length, 3);
});

test("días sueltos con coma y con «y»", () => {
  assert.deepEqual(parsearHorario("Lun, Mié y Vie 10-14")[0].dayOfWeek, [U("Monday"), U("Wednesday"), U("Friday")]);
});

test("rango que cruza el fin de semana (Vie a Lun)", () => {
  assert.equal(parsearHorario("Vie a Lun 10-20")[0].dayOfWeek.length, 4);
});

test("cierre pasada la medianoche se conserva (18-3)", () => {
  const [h] = parsearHorario("Sáb 18-3");
  assert.equal(h.opens, "18:00");
  assert.equal(h.closes, "03:00");
});

test("sin días significa todos los días; formato 9.30h", () => {
  assert.equal(parsearHorario("9-17")[0].dayOfWeek.length, 7);
  assert.equal(parsearHorario("Lun 9.30h-14h")[0].opens, "09:30");
});

test("error: día desconocido nombra el día y el grupo", () => {
  assert.throws(() => parsearHorario("Funes 9-18"), /No se entiende el día «funes» en «Funes 9-18»/);
});

test("error: hora o minutos fuera de rango", () => {
  assert.throws(() => parsearHorario("Lun 9-25"), /Hora fuera de rango «9-25»/);
  assert.throws(() => parsearHorario("Lun 9:75-18"), /fuera de rango/);
  assert.deepEqual(parsearHorario("MIÉRCOLES 7-15")[0].dayOfWeek, [U("Wednesday")]);
});

test("error: falta la hora", () => {
  assert.throws(() => parsearHorario("Lun a Vie"), /Falta la hora o «cerrado» en «Lun a Vie»/);
});

test("error: rango de horas mal escrito", () => {
  assert.throws(() => parsearHorario("Lun 9 hasta 18"), /No se entiende el rango de horas/);
});

test("error: texto vacío", () => {
  assert.throws(() => parsearHorario("  "), /vacío/);
  assert.throws(() => parsearHorario(undefined), /vacío/);
});

test("error en el segundo grupo señala ese grupo", () => {
  assert.throws(() => parsearHorario("Lun 9-18; Xyz 9-18"), /«Xyz 9-18»/);
});

test("un día abierto y cerrado, y un nombre que no es un día", () => {
  assert.throws(() => parsearHorario("Lun a Dom 9-18; Domingo cerrado"), /abierto y cerrado/);
  assert.throws(() => parsearHorario("Lun a constructor 9-18"), /No se entiende el día/);
});
