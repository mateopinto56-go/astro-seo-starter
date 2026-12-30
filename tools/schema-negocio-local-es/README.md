# schema-negocio-local-es

Zero-dependency JS library and CLI that generates and validates schema.org JSON-LD for `LocalBusiness`, `MedicalClinic` and `Physician`, with opening hours written in Spanish. [Leer en español](README.es.md).

## See it

![Terminal: structured data for a café is generated and has no problems; with a phone number without its country code, the check fails, exit 1](docs/demo.gif)

## Install and use

```sh
git clone https://github.com/mateopinto56-go/astro-seo-starter.git && cd astro-seo-starter/tools
cd schema-negocio-local-es
node bin/schema-local.js generar ejemplos/clinica.json > ld.json
node bin/schema-local.js validar ld.json                 # exit 0 = no problems, 1 = problems
```

To import it from your project, run `npm install` with the path of this folder.

```js
import { parsearHorario, generar, validar } from "schema-negocio-local-es";

parsearHorario("L-V 8 a 14 y 16 a 20");
// [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["https://schema.org/Monday", ...], opens: "08:00", closes: "14:00" }, ...]
```

Examples of schedules it reads (groups separated by `;`): `Lun a Vie 9-18`, `Sáb 9:30-13:00`, `L-V 8 a 14 y 16 a 20`, `Lun, Mié y Vie 10-14`, `Domingo cerrado`, `24 horas`. If it cannot read a part, it throws an error in Spanish that names it.

## Rules applied (from the sources, nothing invented)

- Required: `name`, `address`. Recommended: `geo`, `openingHoursSpecification`, `priceRange`, `telephone`, `url`.
- `geo` latitude/longitude need at least 5 decimals, as Google asks (a number with 4 also passes: the last one can be a zero that JavaScript drops), and a valid range. `priceRange` under 100 characters.
- 24 hours = `00:00`-`23:59`; closed all day = `00:00`-`00:00` (Google guide). If `closes` < `opens` the range spans into the next day (schema.org).
- Library-specific checks: `telephone` in E.164, `url` and `menu` absolute, `@type` must be `LocalBusiness` or a subtype (list extracted from the schema.org vocabulary V30.1).

## Sources

- https://developers.google.com/search/docs/appearance/structured-data/local-business
- https://schema.org/OpeningHoursSpecification
- https://schema.org/MedicalClinic
- https://schema.org/Physician
- https://schema.org/version/latest/schemaorg-current-https.jsonld

## Tests

`node --test`. Examples use fictional data only.

## License

MIT, Mateo Pinto.
