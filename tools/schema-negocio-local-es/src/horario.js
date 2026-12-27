/**
 * Parser de horarios escritos en español a OpeningHoursSpecification.
 *
 * Fuentes:
 * - https://schema.org/OpeningHoursSpecification (dayOfWeek, opens, closes; si closes < opens
 *   el rango se asume que pasa al día siguiente)
 * - https://developers.google.com/search/docs/appearance/structured-data/local-business
 *   (24 horas = opens "00:00" y closes "23:59"; cerrado todo el día = ambos "00:00")
 */

const DIAS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const ALIAS = {
  lun: 0, lunes: 0, l: 0,
  mar: 1, martes: 1, m: 1,
  mie: 2, miercoles: 2, x: 2,
  jue: 3, jueves: 3, j: 3,
  vie: 4, viernes: 4, v: 4,
  sab: 5, sabado: 5, s: 5,
  dom: 6, domingo: 6, d: 6,
};

const sinAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function indiceDia(token, grupo) {
  const clave = token.replace(/\./g, "");
  if (!Object.hasOwn(ALIAS, clave)) {
    throw new Error(`No se entiende el día «${token}» en «${grupo}».`);
  }
  return ALIAS[clave];
}

function parsearDias(texto, grupo) {
  if (!texto) return [0, 1, 2, 3, 4, 5, 6];
  const dias = [];
  for (const parte of texto.split(/\s+y\s+|,/).map((p) => p.trim()).filter(Boolean)) {
    const rango = parte.match(/^(\S+?)\s*(?:-|\sa\s)\s*(\S+)$/);
    if (rango) {
      let i = indiceDia(rango[1], grupo);
      const fin = indiceDia(rango[2], grupo);
      dias.push(i);
      while (i !== fin) {
        i = (i + 1) % 7;
        dias.push(i);
      }
    } else {
      dias.push(indiceDia(parte, grupo));
    }
  }
  return [...new Set(dias)];
}

function hora(h, m, original, grupo) {
  const hh = Number(h);
  const mm = m === undefined ? 0 : Number(m);
  if (hh > 23 || mm > 59) {
    throw new Error(`Hora fuera de rango «${original}» en «${grupo}» (use 0-23 y minutos 0-59).`);
  }
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function parsearRango(texto, grupo) {
  const m = texto.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*h?\s*(?:-|a)\s*(\d{1,2})(?:[:.](\d{2}))?\s*h?$/);
  if (!m) throw new Error(`No se entiende el rango de horas «${texto}» en «${grupo}».`);
  return { opens: hora(m[1], m[2], texto, grupo), closes: hora(m[3], m[4], texto, grupo) };
}

/**
 * Convierte un horario en español en una lista de OpeningHoursSpecification.
 * Grupos separados por «;». Ejemplos: «Lun a Vie 9-18; Sáb 9:30-13:00», «L-V 8 a 14 y 16 a 20»,
 * «Domingo cerrado», «24 horas».
 * @param {string} texto
 * @returns {Array<{"@type": string, dayOfWeek: string[], opens: string, closes: string}>}
 * @throws {Error} en español, indicando qué parte no se entendió.
 */
export function parsearHorario(texto) {
  if (typeof texto !== "string" || !texto.trim()) {
    throw new Error("El horario está vacío: escriba por ejemplo «Lun a Vie 9-18».");
  }
  const resultado = [], visto = {};
  for (const original of texto.split(";").map((g) => g.trim()).filter(Boolean)) {
    const grupo = sinAcentos(original.toLowerCase()).replace(/\s+/g, " ");
    const corte = grupo.search(/\d|cerrad/);
    if (corte === -1) throw new Error(`Falta la hora o «cerrado» en «${original}».`);
    const dias = parsearDias(grupo.slice(0, corte).trim(), original);
    const resto = grupo.slice(corte).trim();
    let rangos;
    if (/^24\s*(h|horas)$/.test(resto)) rangos = [{ opens: "00:00", closes: "23:59" }];
    else if (/^cerrad[oa]s?$/.test(resto)) rangos = [{ opens: "00:00", closes: "00:00" }];
    else rangos = resto.split(/\s+y\s+|,/).map((r) => parsearRango(r.trim(), original));
    const cierra = /^cerrad/.test(resto);
    for (const i of dias) if ((visto[i] ??= cierra) !== cierra) throw new Error(`Un día sale abierto y cerrado en «${texto}».`);
    const dayOfWeek = dias.map((i) => `https://schema.org/${DIAS[i]}`);
    for (const { opens, closes } of rangos) {
      resultado.push({ "@type": "OpeningHoursSpecification", dayOfWeek, opens, closes });
    }
  }
  return resultado;
}
