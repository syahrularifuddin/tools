// Unit data and conversion. Linear units carry a factor to the family's base unit;
// temperature uses offset functions. All factors are exact definitions where one exists.

export interface Unit { id: string; name: string; symbol: string; factor?: number; toBase?: (v: number) => number; fromBase?: (v: number) => number; group?: string; imperial?: boolean }
export interface Family { id: string; name: string; base: string; units: Unit[]; defaultFrom: string; defaultTo: string; imperialFrom?: string; imperialTo?: string }

const IN = 0.0254, FT = 0.3048, YD = 0.9144, MI = 1609.344, LB = 0.45359237;
const USGAL = 3.785411784e-3, IMPGAL = 4.54609e-3; // m³

export const families: Family[] = [
  { id: 'length', name: 'Length', base: 'm', defaultFrom: 'km', defaultTo: 'mi', imperialFrom: 'mi', imperialTo: 'km', units: [
    { id: 'nm', name: 'Nanometre', symbol: 'nm', factor: 1e-9 },
    { id: 'um', name: 'Micrometre', symbol: 'µm', factor: 1e-6 },
    { id: 'mm', name: 'Millimetre', symbol: 'mm', factor: 1e-3 },
    { id: 'cm', name: 'Centimetre', symbol: 'cm', factor: 1e-2 },
    { id: 'm', name: 'Metre', symbol: 'm', factor: 1 },
    { id: 'km', name: 'Kilometre', symbol: 'km', factor: 1e3 },
    { id: 'in', name: 'Inch', symbol: 'in', factor: IN, imperial: true },
    { id: 'ft', name: 'Foot', symbol: 'ft', factor: FT, imperial: true },
    { id: 'yd', name: 'Yard', symbol: 'yd', factor: YD, imperial: true },
    { id: 'mi', name: 'Mile', symbol: 'mi', factor: MI, imperial: true },
    { id: 'nmi', name: 'Nautical mile', symbol: 'nmi', factor: 1852 },
  ] },
  { id: 'mass', name: 'Weight / mass', base: 'kg', defaultFrom: 'kg', defaultTo: 'lb', imperialFrom: 'lb', imperialTo: 'kg', units: [
    { id: 'mg', name: 'Milligram', symbol: 'mg', factor: 1e-6 },
    { id: 'g', name: 'Gram', symbol: 'g', factor: 1e-3 },
    { id: 'kg', name: 'Kilogram', symbol: 'kg', factor: 1 },
    { id: 't', name: 'Tonne', symbol: 't', factor: 1e3 },
    { id: 'oz', name: 'Ounce', symbol: 'oz', factor: LB / 16, imperial: true },
    { id: 'lb', name: 'Pound', symbol: 'lb', factor: LB, imperial: true },
    { id: 'st', name: 'Stone', symbol: 'st', factor: LB * 14, imperial: true },
    { id: 'ust', name: 'US ton (short)', symbol: 'ton', factor: LB * 2000, imperial: true },
    { id: 'ukt', name: 'UK ton (long)', symbol: 'LT', factor: LB * 2240 },
    { id: 'ct', name: 'Carat', symbol: 'ct', factor: 2e-4 },
  ] },
  { id: 'temperature', name: 'Temperature', base: 'C', defaultFrom: 'C', defaultTo: 'F', imperialFrom: 'F', imperialTo: 'C', units: [
    { id: 'C', name: 'Celsius', symbol: '°C', toBase: (v) => v, fromBase: (v) => v },
    { id: 'F', name: 'Fahrenheit', symbol: '°F', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32, imperial: true },
    { id: 'K', name: 'Kelvin', symbol: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    { id: 'R', name: 'Rankine', symbol: '°R', toBase: (v) => ((v - 491.67) * 5) / 9, fromBase: (v) => ((v + 273.15) * 9) / 5 },
  ] },
  { id: 'speed', name: 'Speed', base: 'm/s', defaultFrom: 'kmh', defaultTo: 'mph', imperialFrom: 'mph', imperialTo: 'kmh', units: [
    { id: 'ms', name: 'Metres per second', symbol: 'm/s', factor: 1 },
    { id: 'kmh', name: 'Kilometres per hour', symbol: 'km/h', factor: 1 / 3.6 },
    { id: 'mph', name: 'Miles per hour', symbol: 'mph', factor: MI / 3600, imperial: true },
    { id: 'fts', name: 'Feet per second', symbol: 'ft/s', factor: FT, imperial: true },
    { id: 'kn', name: 'Knot', symbol: 'kn', factor: 1852 / 3600 },
  ] },
  { id: 'area', name: 'Area', base: 'm²', defaultFrom: 'm2', defaultTo: 'ft2', imperialFrom: 'ft2', imperialTo: 'm2', units: [
    { id: 'mm2', name: 'Square millimetre', symbol: 'mm²', factor: 1e-6 },
    { id: 'cm2', name: 'Square centimetre', symbol: 'cm²', factor: 1e-4 },
    { id: 'm2', name: 'Square metre', symbol: 'm²', factor: 1 },
    { id: 'ha', name: 'Hectare', symbol: 'ha', factor: 1e4 },
    { id: 'km2', name: 'Square kilometre', symbol: 'km²', factor: 1e6 },
    { id: 'in2', name: 'Square inch', symbol: 'in²', factor: IN * IN, imperial: true },
    { id: 'ft2', name: 'Square foot', symbol: 'ft²', factor: FT * FT, imperial: true },
    { id: 'yd2', name: 'Square yard', symbol: 'yd²', factor: YD * YD, imperial: true },
    { id: 'ac', name: 'Acre', symbol: 'ac', factor: 4046.8564224, imperial: true },
    { id: 'mi2', name: 'Square mile', symbol: 'mi²', factor: MI * MI, imperial: true },
  ] },
  { id: 'volume', name: 'Volume', base: 'm³', defaultFrom: 'l', defaultTo: 'usgal', imperialFrom: 'usgal', imperialTo: 'l', units: [
    { id: 'ml', name: 'Millilitre', symbol: 'mL', factor: 1e-6 },
    { id: 'l', name: 'Litre', symbol: 'L', factor: 1e-3 },
    { id: 'm3', name: 'Cubic metre', symbol: 'm³', factor: 1 },
    { id: 'cm3', name: 'Cubic centimetre', symbol: 'cm³', factor: 1e-6 },
    { id: 'tsp', name: 'Teaspoon (US)', symbol: 'tsp', factor: USGAL / 768, group: 'US', imperial: true },
    { id: 'tbsp', name: 'Tablespoon (US)', symbol: 'tbsp', factor: USGAL / 256, group: 'US', imperial: true },
    { id: 'usfloz', name: 'Fluid ounce (US)', symbol: 'fl oz', factor: USGAL / 128, group: 'US', imperial: true },
    { id: 'cup', name: 'Cup (US)', symbol: 'cup', factor: USGAL / 16, group: 'US', imperial: true },
    { id: 'uspt', name: 'Pint (US)', symbol: 'pt', factor: USGAL / 8, group: 'US', imperial: true },
    { id: 'usqt', name: 'Quart (US)', symbol: 'qt', factor: USGAL / 4, group: 'US', imperial: true },
    { id: 'usgal', name: 'Gallon (US)', symbol: 'gal', factor: USGAL, group: 'US', imperial: true },
    { id: 'impfloz', name: 'Fluid ounce (UK)', symbol: 'fl oz UK', factor: IMPGAL / 160, group: 'UK' },
    { id: 'imppt', name: 'Pint (UK)', symbol: 'pt UK', factor: IMPGAL / 8, group: 'UK' },
    { id: 'impgal', name: 'Gallon (UK)', symbol: 'gal UK', factor: IMPGAL, group: 'UK' },
    { id: 'in3', name: 'Cubic inch', symbol: 'in³', factor: IN ** 3, imperial: true },
    { id: 'ft3', name: 'Cubic foot', symbol: 'ft³', factor: FT ** 3, imperial: true },
  ] },
  { id: 'data', name: 'Data size', base: 'byte', defaultFrom: 'GB', defaultTo: 'GiB', units: [
    { id: 'bit', name: 'Bit', symbol: 'bit', factor: 1 / 8, group: 'Bits' },
    { id: 'kbit', name: 'Kilobit', symbol: 'kbit', factor: 1e3 / 8, group: 'Bits' },
    { id: 'Mbit', name: 'Megabit', symbol: 'Mbit', factor: 1e6 / 8, group: 'Bits' },
    { id: 'Gbit', name: 'Gigabit', symbol: 'Gbit', factor: 1e9 / 8, group: 'Bits' },
    { id: 'Tbit', name: 'Terabit', symbol: 'Tbit', factor: 1e12 / 8, group: 'Bits' },
    { id: 'B', name: 'Byte', symbol: 'B', factor: 1, group: 'Decimal (SI)' },
    { id: 'kB', name: 'Kilobyte', symbol: 'kB', factor: 1e3, group: 'Decimal (SI)' },
    { id: 'MB', name: 'Megabyte', symbol: 'MB', factor: 1e6, group: 'Decimal (SI)' },
    { id: 'GB', name: 'Gigabyte', symbol: 'GB', factor: 1e9, group: 'Decimal (SI)' },
    { id: 'TB', name: 'Terabyte', symbol: 'TB', factor: 1e12, group: 'Decimal (SI)' },
    { id: 'PB', name: 'Petabyte', symbol: 'PB', factor: 1e15, group: 'Decimal (SI)' },
    { id: 'KiB', name: 'Kibibyte', symbol: 'KiB', factor: 2 ** 10, group: 'Binary (IEC)' },
    { id: 'MiB', name: 'Mebibyte', symbol: 'MiB', factor: 2 ** 20, group: 'Binary (IEC)' },
    { id: 'GiB', name: 'Gibibyte', symbol: 'GiB', factor: 2 ** 30, group: 'Binary (IEC)' },
    { id: 'TiB', name: 'Tebibyte', symbol: 'TiB', factor: 2 ** 40, group: 'Binary (IEC)' },
    { id: 'PiB', name: 'Pebibyte', symbol: 'PiB', factor: 2 ** 50, group: 'Binary (IEC)' },
  ] },
  { id: 'time', name: 'Time', base: 's', defaultFrom: 'h', defaultTo: 'min', units: [
    { id: 'ns', name: 'Nanosecond', symbol: 'ns', factor: 1e-9 },
    { id: 'us', name: 'Microsecond', symbol: 'µs', factor: 1e-6 },
    { id: 'ms', name: 'Millisecond', symbol: 'ms', factor: 1e-3 },
    { id: 's', name: 'Second', symbol: 's', factor: 1 },
    { id: 'min', name: 'Minute', symbol: 'min', factor: 60 },
    { id: 'h', name: 'Hour', symbol: 'h', factor: 3600 },
    { id: 'd', name: 'Day', symbol: 'd', factor: 86400 },
    { id: 'wk', name: 'Week', symbol: 'wk', factor: 604800 },
    { id: 'mo', name: 'Month (average)', symbol: 'mo', factor: 2629746 },
    { id: 'yr', name: 'Year (average, 365.2425 d)', symbol: 'yr', factor: 31556952 },
  ] },
  { id: 'pressure', name: 'Pressure', base: 'Pa', defaultFrom: 'bar', defaultTo: 'psi', imperialFrom: 'psi', imperialTo: 'bar', units: [
    { id: 'Pa', name: 'Pascal', symbol: 'Pa', factor: 1 },
    { id: 'hPa', name: 'Hectopascal', symbol: 'hPa', factor: 100 },
    { id: 'kPa', name: 'Kilopascal', symbol: 'kPa', factor: 1e3 },
    { id: 'MPa', name: 'Megapascal', symbol: 'MPa', factor: 1e6 },
    { id: 'bar', name: 'Bar', symbol: 'bar', factor: 1e5 },
    { id: 'mbar', name: 'Millibar', symbol: 'mbar', factor: 100 },
    { id: 'atm', name: 'Atmosphere', symbol: 'atm', factor: 101325 },
    { id: 'psi', name: 'Pound per square inch', symbol: 'psi', factor: (LB * 9.80665) / (IN * IN), imperial: true },
    { id: 'torr', name: 'Torr', symbol: 'Torr', factor: 101325 / 760 },
    { id: 'mmHg', name: 'Millimetre of mercury', symbol: 'mmHg', factor: 133.322387415 },
    { id: 'inHg', name: 'Inch of mercury', symbol: 'inHg', factor: 3386.389, imperial: true },
  ] },
  { id: 'energy', name: 'Energy', base: 'J', defaultFrom: 'kcal', defaultTo: 'kJ', units: [
    { id: 'J', name: 'Joule', symbol: 'J', factor: 1 },
    { id: 'kJ', name: 'Kilojoule', symbol: 'kJ', factor: 1e3 },
    { id: 'MJ', name: 'Megajoule', symbol: 'MJ', factor: 1e6 },
    { id: 'cal', name: 'Calorie (thermochemical)', symbol: 'cal', factor: 4.184 },
    { id: 'kcal', name: 'Kilocalorie (food Calorie)', symbol: 'kcal', factor: 4184 },
    { id: 'Wh', name: 'Watt-hour', symbol: 'Wh', factor: 3600 },
    { id: 'kWh', name: 'Kilowatt-hour', symbol: 'kWh', factor: 3.6e6 },
    { id: 'BTU', name: 'British thermal unit (IT)', symbol: 'BTU', factor: 1055.05585262, imperial: true },
    { id: 'eV', name: 'Electronvolt', symbol: 'eV', factor: 1.602176634e-19 },
    { id: 'ftlbf', name: 'Foot-pound force', symbol: 'ft·lbf', factor: FT * LB * 9.80665, imperial: true },
  ] },
];

export const familyById = Object.fromEntries(families.map((f) => [f.id, f])) as Record<string, Family>;

export function unitIn(f: Family, id: string): Unit | undefined {
  return f.units.find((u) => u.id === id);
}

export function toBase(u: Unit, v: number): number {
  return u.toBase ? u.toBase(v) : v * (u.factor as number);
}

export function fromBase(u: Unit, v: number): number {
  return u.fromBase ? u.fromBase(v) : v / (u.factor as number);
}

/** Convert v from one unit to another in the same family. Rounded to 15 significant digits. */
export function convert(f: Family, from: string, to: string, v: number): number {
  const a = unitIn(f, from), b = unitIn(f, to);
  if (!a || !b || !Number.isFinite(v)) return NaN;
  if (a === b) return v;
  const r = fromBase(b, toBase(a, v));
  return Number.isFinite(r) ? Number(r.toPrecision(15)) : NaN;
}

/** Temperatures below absolute zero are not physical. */
export function belowAbsoluteZero(f: Family, unit: string, v: number): boolean {
  if (f.id !== 'temperature') return false;
  const u = unitIn(f, unit);
  return !!u && toBase(u, v) < -273.15 - 1e-9;
}
