const PLAIN = /^-?\d+(\.\d+)?$/;

/** "12.50" at scale 2 becomes 1250. Works on the digits, never on floats; rounds half away from zero. */
export function decimalToInt(value: string, scale: number): number {
  const s = value.trim();
  if (!PLAIN.test(s)) throw new Error(`not a decimal: "${value}"`);
  const neg = s.startsWith("-");
  const [whole, frac = ""] = (neg ? s.slice(1) : s).split(".");
  const padded = frac.padEnd(scale + 1, "0");
  let n = Number(whole + padded.slice(0, scale));
  if (padded.charCodeAt(scale) >= 53) n += 1; // next digit is 5 or more
  return neg ? -n : n;
}

/** 1250 at scale 2 becomes "12.50", always with `scale` decimals, as Postgres numeric prints it. */
export function intToDecimal(value: number, scale: number): string {
  const neg = value < 0;
  const digits = String(Math.abs(Math.trunc(value))).padStart(scale + 1, "0");
  const body = scale === 0 ? digits : `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
  return neg ? `-${body}` : body;
}
