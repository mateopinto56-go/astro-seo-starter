# schema-negocio-local-es

Librería y CLI en JS, sin dependencias, que genera y valida JSON-LD de schema.org para `LocalBusiness`, `MedicalClinic` y `Physician`, con horarios escritos en español. [Read in English](README.md).

## Míralo

![Terminal: se generan los datos de una cafetería y no hay problemas; con un teléfono sin prefijo de país, la comprobación falla, sale 1](docs/demo.gif)

## Uso

```sh
git clone https://github.com/mateopinto56-go/astro-seo-starter.git && cd astro-seo-starter/tools
cd schema-negocio-local-es
node bin/schema-local.js generar ejemplos/clinica.json > ld.json
node bin/schema-local.js validar ld.json                 # salida 0 = sin problemas, 1 = hay problemas
```

Para importarla en tu proyecto, ejecuta `npm install` con la ruta de esta carpeta.

```js
import { parsearHorario, generar, validar } from "schema-negocio-local-es";

parsearHorario("L-V 8 a 14 y 16 a 20");
// [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["https://schema.org/Monday", ...], opens: "08:00", closes: "14:00" }, ...]
```

Ejemplos de horarios que lee (grupos separados por `;`): `Lun a Vie 9-18`, `Sáb 9:30-13:00`, `L-V 8 a 14 y 16 a 20`, `Lun, Mié y Vie 10-14`, `Domingo cerrado`, `24 horas`. Si algo no se entiende, lanza un error en español que indica la parte que falló.

## Reglas aplicadas (salen de las fuentes, sin inventar)

- Requeridos: `name`, `address`. Recomendados: `geo`, `openingHoursSpecification`, `priceRange`, `telephone`, `url`.
- `geo` pide al menos 5 decimales, como Google (un número con 4 también pasa: el quinto puede ser un cero que JavaScript quita), y rango válido. `priceRange` con menos de 100 caracteres.
- 24 horas = `00:00`-`23:59`; cerrado todo el día = `00:00`-`00:00` (guía de Google). Si `closes` < `opens`, el tramo pasa al día siguiente (schema.org).
- Comprobaciones propias de la librería: `telephone` en E.164, `url` y `menu` absolutas y `@type` igual a `LocalBusiness` o un subtipo (lista extraída del vocabulario de schema.org V30.1).

## Fuentes

- https://developers.google.com/search/docs/appearance/structured-data/local-business
- https://schema.org/OpeningHoursSpecification
- https://schema.org/MedicalClinic
- https://schema.org/Physician
- https://schema.org/version/latest/schemaorg-current-https.jsonld

## Pruebas

`node --test`. Los ejemplos usan solo datos ficticios.

## Licencia

MIT, Mateo Pinto.
