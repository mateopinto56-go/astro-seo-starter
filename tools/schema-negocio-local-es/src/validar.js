import { TIPOS_LOCALBUSINESS } from "./tipos.js";

/**
 * Valida un JSON-LD de negocio local y devuelve una lista de problemas en español.
 * Lista vacía = sin problemas. Cada mensaje empieza por su gravedad:
 * «Requerido», «Recomendado» o «Error».
 *
 * Reglas (no se inventa ninguna):
 * - Requeridos address y name; recomendados geo, openingHoursSpecification, priceRange,
 *   telephone y url, según
 *   https://developers.google.com/search/docs/appearance/structured-data/local-business
 * - geo.latitude y geo.longitude: Google pide al menos 5 decimales; rango -90..90 y -180..180 (WGS 84,
 *   https://schema.org/latitude).
 * - priceRange: Google no lo muestra si tiene 100 caracteres o más.
 * - opens/closes en hh:mm o hh:mm:ss y dayOfWeek con las URL de https://schema.org/DayOfWeek
 *   (https://schema.org/OpeningHoursSpecification).
 * - telephone en E.164 y URL absolutas (url, menu): regla de esta librería; Google pide
 *   código de país y de área, y URL completa («fully-qualified»).
 * - @type debe ser LocalBusiness o un subtipo (https://schema.org/LocalBusiness,
 *   https://schema.org/MedicalClinic).
 *
 * @param {object} jsonld
 * @returns {string[]}
 */
export function validar(jsonld) {
  const p = [];
  if (!jsonld || typeof jsonld !== "object" || Array.isArray(jsonld)) {
    return ["Error: el JSON-LD debe ser un objeto."];
  }
  const ctx = [].concat(jsonld["@context"] ?? []).join(" ");
  if (!/^https?:\/\/schema\.org\/?$/.test(ctx.trim())) {
    p.push("Error: «@context» debe ser «https://schema.org».");
  }
  const tipos = [].concat(jsonld["@type"] ?? []);
  if (!tipos.length) p.push("Error: falta «@type».");
  for (const t of tipos) {
    if (!TIPOS_LOCALBUSINESS.has(t)) {
      p.push(`Error: «@type» «${t}» no es LocalBusiness ni un subtipo en schema.org.`);
    }
  }
  if (!jsonld.name) p.push("Requerido: falta «name» (nombre del negocio).");
  if (!jsonld.address) p.push("Requerido: falta «address» (PostalAddress).");
  else if (typeof jsonld.address !== "object") {
    p.push("Error: «address» debe ser un objeto PostalAddress.");
  } else if (!["streetAddress", "addressLocality", "addressRegion", "postalCode", "addressCountry"].some((k) => jsonld.address[k])) {
    p.push("Requerido: «address» está vacío.");
  }
  for (const campo of ["geo", "openingHoursSpecification", "priceRange", "telephone", "url"]) {
    if (jsonld[campo] === undefined) p.push(`Recomendado: falta «${campo}».`);
  }
  if (jsonld.telephone !== undefined && !/^\+[1-9]\d{6,14}$/.test(String(jsonld.telephone))) {
    p.push(`Error: «telephone» «${jsonld.telephone}» no está en formato E.164 (p. ej. +525500000000).`);
  }
  for (const campo of ["url", "menu"]) {
    if (jsonld[campo] !== undefined && !/^https?:\/\/[^\s/]+/.test(String(jsonld[campo]))) {
      p.push(`Error: «${campo}» debe ser una URL absoluta (http:// o https://).`);
    }
  }
  if (jsonld.priceRange !== undefined && String(jsonld.priceRange).length >= 100) {
    p.push("Error: «priceRange» debe tener menos de 100 caracteres o Google no lo mostrará.");
  }
  if (jsonld.geo !== undefined) validarGeo(jsonld.geo, p);
  if (jsonld.openingHoursSpecification !== undefined) {
    for (const h of [].concat(jsonld.openingHoursSpecification)) validarHorario(h, p);
  }
  return p;
}

function validarGeo(geo, p) {
  for (const [campo, max] of [["latitude", 90], ["longitude", 180]]) {
    const v = geo?.[campo];
    if (v === undefined || v === "" || Number.isNaN(Number(v))) {
      p.push(`Error: «geo.${campo}» falta o no es un número.`);
    } else if (Math.abs(Number(v)) > max) {
      p.push(`Error: «geo.${campo}» ${v} fuera de rango (-${max} a ${max}).`);
    } else if ((String(v).split(".")[1] || "").length < (typeof v === "number" ? 4 : 5)) { // un número pierde el cero final: 19.43260 llega como 19.4326
      p.push(`Recomendado: «geo.${campo}» debería tener al menos 5 decimales.`);
    }
  }
}

const DIAS_URL = new Set(
  ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
    (d) => `https://schema.org/${d}`,
  ),
);

function validarHorario(h, p) {
  if (!h || typeof h !== "object") return p.push("Error: «openingHoursSpecification» inválido.");
  for (const campo of ["opens", "closes"]) {
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(h[campo] ?? ""))) {
      p.push(`Error: «${campo}» «${h[campo]}» debe tener formato hh:mm o hh:mm:ss.`);
    }
  }
  for (const d of [].concat(h.dayOfWeek ?? [])) {
    const nombre = String(d).replace(/^https?:\/\/schema\.org\//, "https://schema.org/");
    if (!DIAS_URL.has(nombre) && !DIAS_URL.has(`https://schema.org/${d}`)) {
      p.push(`Error: «dayOfWeek» «${d}» no es un día válido de schema.org.`);
    }
  }
}
