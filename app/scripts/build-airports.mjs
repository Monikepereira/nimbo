// Gera src/data/airports.json a partir do airports.csv da OurAirports (domínio público).
// Uso: node scripts/build-airports.mjs /caminho/para/airports.csv
// Fonte: https://ourairports.com/data/ (crédito no "About the demo").
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const csvPath = process.argv[2]
if (!csvPath) {
  console.error('Uso: node scripts/build-airports.mjs /caminho/para/airports.csv')
  process.exit(1)
}

// Leitor de CSV simples (campos entre aspas, vírgulas e aspas duplas dentro).
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (ch !== '\r') field += ch
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  const [header, ...data] = rows
  return data.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

// Fuso horário por país (Europa). Exceções por região logo abaixo.
const COUNTRY_TZ = {
  AL: 'Europe/Tirane', AT: 'Europe/Vienna', BA: 'Europe/Sarajevo', BE: 'Europe/Brussels', BG: 'Europe/Sofia',
  CH: 'Europe/Zurich', CY: 'Asia/Nicosia', CZ: 'Europe/Prague', DE: 'Europe/Berlin', DK: 'Europe/Copenhagen',
  EE: 'Europe/Tallinn', ES: 'Europe/Madrid', FI: 'Europe/Helsinki', FO: 'Atlantic/Faroe', FR: 'Europe/Paris',
  GB: 'Europe/London', GG: 'Europe/Guernsey', GI: 'Europe/Gibraltar', GR: 'Europe/Athens', HR: 'Europe/Zagreb',
  HU: 'Europe/Budapest', IE: 'Europe/Dublin', IM: 'Europe/Isle_of_Man', IS: 'Atlantic/Reykjavik', IT: 'Europe/Rome',
  JE: 'Europe/Jersey', LT: 'Europe/Vilnius', LU: 'Europe/Luxembourg', LV: 'Europe/Riga', MD: 'Europe/Chisinau',
  ME: 'Europe/Podgorica', MK: 'Europe/Skopje', MT: 'Europe/Malta', NL: 'Europe/Amsterdam', NO: 'Europe/Oslo',
  PL: 'Europe/Warsaw', PT: 'Europe/Lisbon', RO: 'Europe/Bucharest', RS: 'Europe/Belgrade', SE: 'Europe/Stockholm',
  SI: 'Europe/Ljubljana', SK: 'Europe/Bratislava', TR: 'Europe/Istanbul', XK: 'Europe/Belgrade',
}
const REGION_TZ = { 'ES-CN': 'Atlantic/Canary', 'PT-20': 'Atlantic/Azores' }

// Fora: Rússia e Belarus (sem voos da Europa por sanções) e Ucrânia (espaço aéreo fechado).
const EXCLUDED_COUNTRIES = new Set(['RU', 'BY', 'UA'])
// Dentro mesmo fora do continente "EU" na lista: Canárias (AF) e Chipre (AS).
const EXTRA_REGIONS = new Set(['ES-CN'])
const EXTRA_COUNTRIES = new Set(['CY'])

// As ~25 cidades fora da Europa (decisão 12/12), com fuso.
const WORLD = {
  JFK: 'America/New_York', BOS: 'America/New_York', IAD: 'America/New_York', MIA: 'America/New_York',
  ORD: 'America/Chicago', LAX: 'America/Los_Angeles', SFO: 'America/Los_Angeles',
  GRU: 'America/Sao_Paulo', GIG: 'America/Sao_Paulo', BSB: 'America/Sao_Paulo', POA: 'America/Sao_Paulo',
  SSA: 'America/Bahia', REC: 'America/Recife', FOR: 'America/Fortaleza',
  HND: 'Asia/Tokyo', KIX: 'Asia/Tokyo', SYD: 'Australia/Sydney', MEL: 'Australia/Melbourne',
  SIN: 'Asia/Singapore', BKK: 'Asia/Bangkok', ICN: 'Asia/Seoul', HKG: 'Asia/Hong_Kong', DXB: 'Asia/Dubai',
  DEL: 'Asia/Kolkata',
}

// Nome da cidade em inglês, como a pessoa procura (a lista traz subúrbio ou nome local).
// Aeroportos da mesma cidade com o mesmo nome viram "London (All airports)".
const CITY = {
  ACE: 'Lanzarote', ACI: 'Alderney', AOI: 'Ancona', AOK: 'Karpathos', ATH: 'Athens', BAY: 'Baia Mare', BBU: 'Bucharest',
  BDU: 'Bardufoss', BEB: 'Benbecula', BGY: 'Milan', BNX: 'Banja Luka', BRR: 'Barra', BRU: 'Brussels', BSL: 'Basel',
  BWK: 'Brač', CDT: 'Castellón', CFU: 'Corfu', CGN: 'Cologne', CHQ: 'Chania', CRV: 'Crotone', CUF: 'Cuneo',
  EAS: 'San Sebastián', EBA: 'Elba', EDI: 'Edinburgh', EMA: 'East Midlands', ETZ: 'Metz', FAE: 'Faroe Islands',
  FCN: 'Cuxhaven', FKB: 'Karlsruhe', FLR: 'Florence', FLW: 'Flores', FMO: 'Münster', FNI: 'Nîmes', FUE: 'Fuerteventura',
  GCI: 'Guernsey', GOA: 'Genoa', GOT: 'Gothenburg', GRW: 'Graciosa', GRY: 'Grímsey', GRZ: 'Graz', HAU: 'Haugesund',
  HDF: 'Heringsdorf', HHN: 'Hahn', HOV: 'Ørsta-Volda', HUY: 'Humberside', IAS: 'Iași', IEG: 'Zielona Góra',
  IOM: 'Isle of Man', JER: 'Jersey', JKH: 'Chios', JMK: 'Mykonos', JSH: 'Sitia', JTR: 'Santorini', JYV: 'Jyväskylä',
  KEM: 'Kemi', KIR: 'Kerry', KLU: 'Klagenfurt', KOK: 'Kokkola', KRF: 'Kramfors', KRK: 'Kraków', KSF: 'Kassel',
  KSU: 'Kristiansund', KUO: 'Kuopio', LCG: 'A Coruña', LDE: 'Lourdes', LEJ: 'Leipzig', LEN: 'León',
  LEU: 'Andorra', LGG: 'Liège', LIG: 'Limoges', LIL: 'Lille', LIN: 'Milan', LJU: 'Ljubljana', LPA: 'Gran Canaria',
  LTN: 'London', LUG: 'Lugano', LYS: 'Lyon', MAH: 'Menorca', MLA: 'Malta', MME: 'Teesside', MOL: 'Molde',
  MPL: 'Montpellier', MRS: 'Marseille', MXP: 'Milan', NAP: 'Naples', NOC: 'Knock', NRN: 'Weeze', OSR: 'Ostrava',
  OTP: 'Bucharest', OUL: 'Oulu', OVD: 'Asturias', PAD: 'Paderborn', PGF: 'Perpignan', PIS: 'Poitiers', PIX: 'Pico',
  PRN: 'Pristina', PUF: 'Pau', PXO: 'Porto Santo', RDZ: 'Rodez', RMU: 'Murcia', RNS: 'Rennes', RZE: 'Rzeszów',
  SCR: 'Sälen', SDL: 'Sundsvall', SEN: 'London', SJZ: 'São Jorge', SKN: 'Stokmarknes', SKP: 'Skopje',
  SMA: 'Santa Maria', SMI: 'Samos', SOB: 'Hévíz-Balaton', SPC: 'La Palma', SRP: 'Stord', SSJ: 'Sandnessjøen',
  STN: 'London', TEQ: 'Tekirdağ', TER: 'Terceira', TGM: 'Târgu Mureș', TIA: 'Tirana', TLN: 'Toulon', TLS: 'Toulouse',
  TMP: 'Tampere', TRE: 'Tiree', TRN: 'Turin', TRS: 'Trieste', TZL: 'Tuzla', VBS: 'Brescia', VCE: 'Venice',
  VDE: 'El Hierro', VIT: 'Vitoria', VOL: 'Volos', VRN: 'Verona', VST: 'Västerås', WMI: 'Warsaw', XCR: 'Châlons',
  ZAG: 'Zagreb', IAD: 'Washington', GIG: 'Rio de Janeiro', DEL: 'Delhi',
}
// Fora: Ercan (norte de Chipre), sem voos diretos da Europa.
const EXCLUDED_AIRPORTS = new Set(['ECN'])
const cleanCity = (s) => s.split('(')[0].split(',')[0].trim()

const rows = parseCsv(readFileSync(csvPath, 'utf8'))
const isEurope = (a) =>
  !EXCLUDED_COUNTRIES.has(a.iso_country) &&
  (a.continent === 'EU' || EXTRA_REGIONS.has(a.iso_region) || EXTRA_COUNTRIES.has(a.iso_country))

const out = []
const missing = new Set()
for (const a of rows) {
  if (!a.iata_code || a.scheduled_service !== 'yes' || EXCLUDED_AIRPORTS.has(a.iata_code)) continue
  const world = WORLD[a.iata_code]
  const europe = (a.type === 'large_airport' || a.type === 'medium_airport') && isEurope(a)
  if (!world && !europe) continue
  const tz = world ?? REGION_TZ[a.iso_region] ?? COUNTRY_TZ[a.iso_country]
  if (!tz) {
    missing.add(a.iso_country)
    continue
  }
  out.push({
    code: a.iata_code,
    name: a.name,
    city: CITY[a.iata_code] ?? cleanCity(a.municipality || a.name),
    country: a.iso_country,
    lat: Math.round(Number(a.latitude_deg) * 1000) / 1000,
    lon: Math.round(Number(a.longitude_deg) * 1000) / 1000,
    tz,
    size: a.type === 'large_airport' ? 'large' : 'medium',
    region: world ? 'world' : 'europe',
  })
}

if (missing.size) {
  console.error('Países sem fuso definido:', [...missing].join(', '))
  process.exit(1)
}
const lostWorld = Object.keys(WORLD).filter((c) => !out.some((a) => a.code === c))
if (lostWorld.length) {
  console.error('Cidades de fora não encontradas:', lostWorld.join(', '))
  process.exit(1)
}

out.sort((x, y) => x.code.localeCompare(y.code))
const here = dirname(fileURLToPath(import.meta.url))
const target = join(here, '..', 'src', 'data', 'airports.json')
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, JSON.stringify(out) + '\n')
console.log(`${out.length} aeroportos (${out.filter((a) => a.region === 'world').length} fora da Europa) em src/data/airports.json`)
