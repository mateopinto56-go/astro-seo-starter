import { parsearHorario } from "./horario.js";

/**
 * Genera el JSON-LD de un negocio local.
 * Propiedades usadas, todas de https://schema.org/LocalBusiness y
 * https://developers.google.com/search/docs/appearance/structured-data/local-business :
 * name, address (PostalAddress), telephone, url, image, priceRange, geo (GeoCoordinates),
 * openingHoursSpecification. Para MedicalClinic y Physician se añade medicalSpecialty
 * (https://schema.org/MedicalClinic , https://schema.org/Physician).
 *
 * @param {object} datos
 * @param {string} [datos.tipo="LocalBusiness"] Tipo schema.org (p. ej. MedicalClinic, Physician).
 * @param {string} datos.nombre
 * @param {{calle?:string, localidad?:string, region?:string, codigoPostal?:string, pais?:string}} [datos.direccion]
 * @param {string} [datos.telefono] En formato E.164, p. ej. +525500000000.
 * @param {string} [datos.url]
 * @param {string|string[]} [datos.imagen]
 * @param {string} [datos.precio] Va a priceRange.
 * @param {{lat:number, lng:number}} [datos.geo]
 * @param {string} [datos.horario] Texto en español, ver parsearHorario.
 * @param {string} [datos.especialidad] Solo MedicalClinic/Physician (medicalSpecialty).
 * @returns {object} JSON-LD listo para un script application/ld+json.
 */
export function generar(datos) {
  if (!datos || typeof datos !== "object") throw new Error("Faltan los datos del negocio.");
  const out = { "@context": "https://schema.org", "@type": datos.tipo || "LocalBusiness" };
  if (datos.nombre) out.name = datos.nombre;
  const d = datos.direccion;
  if (d) {
    out.address = {
      "@type": "PostalAddress",
      ...(d.calle && { streetAddress: d.calle }),
      ...(d.localidad && { addressLocality: d.localidad }),
      ...(d.region && { addressRegion: d.region }),
      ...(d.codigoPostal && { postalCode: d.codigoPostal }),
      ...(d.pais && { addressCountry: d.pais }),
    };
  }
  if (datos.telefono) out.telephone = datos.telefono;
  if (datos.url) out.url = datos.url;
  if (datos.imagen) out.image = datos.imagen;
  if (datos.precio) out.priceRange = datos.precio;
  if (datos.geo) {
    out.geo = { "@type": "GeoCoordinates", latitude: datos.geo.lat, longitude: datos.geo.lng };
  }
  if (datos.horario) out.openingHoursSpecification = parsearHorario(datos.horario);
  if (datos.especialidad) out.medicalSpecialty = datos.especialidad;
  return out;
}
