import { check } from "./common.mjs";
export const units = {
  Length: {
    m: 1,
    km: 1000,
    cm: 0.01,
    mm: 0.001,
    mi: 1609.344,
    ft: 0.3048,
    in: 0.0254,
    yd: 0.9144,
  },
  Weight: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523125 },
  Temperature: { "°C": 1, "°F": 1, K: 1 },
  Volume: { L: 1, mL: 0.001, "m³": 1000, "US gal": 3.785411784 },
  Area: {
    "m²": 1,
    "km²": 1e6,
    "ft²": 0.09290304,
    ha: 10000,
    acre: 4046.8564224,
  },
  Speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knots: 1852 / 3600 },
  Storage: {
    bytes: 1,
    KB: 1e3,
    MB: 1e6,
    GB: 1e9,
    KiB: 1024,
    MiB: 1048576,
    GiB: 1073741824,
  },
};
export function convert(x, kind, from, to) {
  const u = units[kind];
  if (kind !== "Temperature") return (x * u[from]) / u[to];
  const c = from === "°F" ? ((x - 32) * 5) / 9 : from === "K" ? x - 273.15 : x;
  return to === "K" ? c + 273.15 : to === "°F" ? (c * 9) / 5 + 32 : c;
}
export function random(a, b) {
  const n = b - a + 1;
  check(
    Number.isSafeInteger(a) &&
      Number.isSafeInteger(b) &&
      n > 0 &&
      n <= 4294967296,
    "Choose integers with minimum ≤ maximum and range ≤ 2³².",
  );
  const limit = Math.floor(4294967296 / n) * n;
  let r;
  do {
    r = crypto.getRandomValues(new Uint32Array(1))[0];
  } while (r >= limit);
  return a + (r % n);
}
export function password(v) {
  const sets = [
    v.upper && "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    v.lower && "abcdefghijklmnopqrstuvwxyz",
    v.numbers && "0123456789",
    v.symbols && "!@#$%^&*()-_=+?",
  ].filter(Boolean);
  check(sets.length, "Select at least one character group.");
  const chars = sets.join(""),
    pick = (s) => s[random(0, s.length - 1)],
    list = sets.map(pick);
  while (list.length < v.length) list.push(pick(chars));
  for (let i = list.length - 1; i > 0; i--) {
    const j = random(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  const estimate = v.length * Math.log2(chars.length);
  return [
    list.join(""),
    estimate < 50 ? "Weak" : estimate < 80 ? "Moderate" : "Strong",
  ];
}
export function calculate(a, op, b) {
  const n =
    op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b;
  check(
    Number.isFinite(n),
    "Cannot divide by zero or exceed the numeric range.",
  );
  return +n.toPrecision(14);
}
