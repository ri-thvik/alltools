import { useState, useEffect, useRef } from "react";
import { Shell, useTool } from "../Workspace";
import { units, convert, random, password, calculate } from "../math.mjs";
import { encode, check, text } from "../common.mjs";
import {
  format,
  parseISO,
  addDays,
  differenceInCalendarDays,
  intervalToDuration,
} from "date-fns";
function Calculator({ s }) {
  const [display, D] = useState("0"),
    [prev, P] = useState(null),
    [op, O] = useState(null),
    [fresh, F] = useState(true);
  function press(k) {
    s.E("");
    s.O(null);
    try {
      if (k === "C") {
        D("0");
        P(null);
        O(null);
        F(true);
        return;
      }
      if (k === "±") return D(String(-Number(display)));
      if (/[0-9.]/.test(k)) {
        if (k === "." && !fresh && display.includes(".")) return;
        const next =
          fresh || display === "0" ? (k === "." ? "0." : k) : display + k;
        if (next.length <= 16) {
          D(next);
          F(false);
        }
        return;
      }
      const a = Number(display),
        n = op && (!fresh || k === "=") ? calculate(prev, op, a) : a;
      D(String(n));
      P(n);
      O(k === "=" ? null : k);
      F(true);
      if (k === "=") s.O(text(n));
    } catch (e) {
      s.E(e.message);
      F(true);
    }
  }
  return (
    <>
      <div className="clock">
        {op && prev + " " + op + " "}
        {display}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 8,
        }}
      >
        {"7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ± + C =".split(" ").map((k) => (
          <button
            key={k}
            type="button"
            className={k === "=" ? "primary" : ""}
            onClick={() => press(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </>
  );
}
function Timer({ count, s }) {
  const [running, R] = useState(false),
    [elapsed, T] = useState(0),
    [laps, L] = useState([]),
    [seconds, S] = useState(60),
    base = useRef(0);
  function clock(ms) {
    return (
      [
        Math.floor(ms / 3600000),
        Math.floor(ms / 60000) % 60,
        Math.floor(ms / 1000) % 60,
      ]
        .map((x) => String(x).padStart(2, "0"))
        .join(":") +
      "." +
      String(Math.floor((ms % 1000) / 10)).padStart(2, "0")
    );
  }
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const n = performance.now() - base.current;
      if (count && n >= seconds * 1000) {
        R(false);
        T(seconds * 1000);
        s.O(text("Time is up!"));
      } else T(n);
    }, 32);
    return () => clearInterval(id);
  }, [running, seconds]);
  return (
    <>
      {count && (
        <label>
          Duration (seconds)
          <input
            type="number"
            disabled={running}
            min={1}
            max={604800}
            value={seconds}
            onChange={(e) => {
              S(e.target.value);
              T(0);
              s.O(null);
            }}
          />
        </label>
      )}
      <div className="clock">
        {clock(count ? Math.max(0, seconds * 1000 - elapsed) : elapsed)}
      </div>
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (count && !(+seconds >= 1 && +seconds <= 604800))
              return s.E("Set a duration between 1 second and 7 days.");
            s.E("");
            if (!running) {
              s.O(null);
              base.current =
                performance.now() -
                (count && elapsed >= seconds * 1000 ? 0 : elapsed);
            } else s.O(text([clock(elapsed), ...laps].join("\n")));
            R(!running);
          }}
        >
          {running ? "Pause" : elapsed ? "Resume" : "Start"}
        </button>
        {!count && (
          <button
            type="button"
            disabled={!running}
            onClick={() =>
              L([...laps, `Lap ${laps.length + 1}: ${clock(elapsed)}`])
            }
          >
            Lap
          </button>
        )}
      </div>
      {laps.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </>
  );
}
const percent = [
    "A% of B",
    "A as a percentage of B",
    "Change from A to B",
    "Increase A by B%",
    "Decrease A by B%",
  ],
  modes = ["Text", "URL", "Email", "Wi-Fi", "Contact"];
export default function Product({ id, reset }) {
  const now = new Date(),
    day = format(now, "yyyy-MM-dd"),
    s = useTool({
      kind: id === "file-size-converter" ? "Storage" : "Length",
      a: 10,
      b: 100,
      operation: percent[0],
      date: day,
      end: day,
      days: 7,
      method: "Add or subtract days",
      direction: "Unix to date",
      timestamp: Math.floor(+now / 1000),
      local: format(now, "yyyy-MM-dd'T'HH:mm:ss"),
      min: 1,
      max: 100,
      length: 20,
      upper: true,
      lower: true,
      symbols: true,
      numbers: true,
      mode: "Text",
    }),
    { v, update } = s,
    u = Object.keys(units[v.kind]),
    from = v.from || u[0],
    to = v.to || u[1],
    is = (x) => id === x,
    unit = is("unit-converter") || is("file-size-converter"),
    pct = is("percentage-calculator"),
    age = is("age-calculator"),
    date = is("date-calculator"),
    diff = v.method === "Difference",
    stamp = is("timestamp-converter"),
    unix = v.direction === "Unix to date",
    num = is("random-number-generator"),
    pick = is("random-choice-picker"),
    pw = is("password-generator"),
    qr = is("qr-generator"),
    mode = v.mode,
    wifi = mode === "Wi-Fi",
    contact = mode === "Contact",
    timer = is("stopwatch") || is("countdown-timer"),
    calc = is("calculator");
  async function run() {
    if (qr) {
      const escape = (x) => x.replace(/[\\;,:\"]/g, "\\$&");
      const value = wifi
        ? `WIFI:T:WPA;S:${escape(v.ssid)};P:${escape(v.pass)};;`
        : contact
          ? `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${escape(v.name)}\r\nTEL:${v.phone}\r\nEND:VCARD`
          : mode === "Email"
            ? "mailto:" + v.content
            : v.content;
      const QR = (await import("qrcode")).default;
      return encode(
        await QR.toCanvas(value, { width: 640, margin: 4 }),
        "PNG",
        100,
        "qr-code",
      );
    }
    if (pw) {
      const [pass, level] = password(v);
      return {
        ...text(pass),
        note: `${level} · Estimate based on length and character pool, not a guarantee.`,
      };
    }
    if (pick) {
      const rows = v.items
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
      check(rows.length, "Enter a choice on each line.");
      return text(rows[random(0, rows.length - 1)]);
    }
    if (num) return text(random(v.min, v.max));
    if (stamp) {
      const d = unix ? new Date(v.timestamp * 1000) : parseISO(v.local);
      check(Number.isFinite(+d), "Date is out of range.");
      return text(
        `Unix seconds: ${Math.floor(+d / 1000)}\nLocal: ${d.toLocaleString()}\nUTC: ${d.toISOString()}`,
      );
    }
    if (age) {
      const start = parseISO(v.date);
      check(start <= now, "Birth date cannot be in the future.");
      const {
        years = 0,
        months = 0,
        days = 0,
      } = intervalToDuration({ start, end: now });
      return text(`${years} years, ${months} months, ${days} days`);
    }
    if (date)
      return text(
        diff
          ? differenceInCalendarDays(parseISO(v.end), parseISO(v.date)) +
              " days"
          : format(addDays(parseISO(v.date), v.days), "EEEE, MMMM d, yyyy"),
      );
    if (unit)
      return text(+convert(v.a, v.kind, from, to).toPrecision(12) + " " + to);
    if (pct) {
      const { a, b } = v,
        i = percent.indexOf(v.operation),
        result = [
          (a * b) / 100,
          (a / b) * 100,
          ((b - a) / a) * 100,
          a * (1 + b / 100),
          a * (1 - b / 100),
        ][i];
      check(Number.isFinite(result), "Cannot divide by zero.");
      return text(+result.toPrecision(12) + ([1, 2].includes(i) ? "%" : ""));
    }
  }
  const fields = {
    mode: qr && ["QR type", modes],
    content: qr &&
      !wifi &&
      !contact && [
        mode,
        mode === "Email" ? "email" : mode === "URL" ? "url" : "text",
      ],
    ssid: qr && wifi && "Network name",
    pass: qr && wifi && ["WPA password", "password"],
    name: qr && contact && "Name",
    phone: qr && contact && ["Telephone", "tel"],
    length: pw && ["Password length", "number", { min: 4, max: 256 }],
    ...Object.fromEntries(
      ["upper", "lower", "numbers", "symbols"].map((k, i) => [
        k,
        pw && [["Uppercase", "Lowercase", "Numbers", "Symbols"][i], "checkbox"],
      ]),
    ),
    items: pick && ["Choices (one per line)", "area"],
    min: num && ["Minimum", "number"],
    max: num && ["Maximum", "number"],
    operation: pct && ["Calculation", percent],
    kind: is("unit-converter") && [
      "Measurement",
      Object.keys(units).slice(0, -1),
      {
        onChange: (e) => update({ kind: e.target.value, from: null, to: null }),
      },
    ],
    a: (unit || pct) && [pct ? "A" : "Value", "number", { step: "any" }],
    b: pct && ["B", "number", { step: "any" }],
    from: unit && ["From", u, { value: from }],
    to: unit && ["To", u, { value: to }],
    method: date && ["Method", ["Add or subtract days", "Difference"]],
    date: (age || date) && [age ? "Date of birth" : "Start date", "date"],
    end: date && diff && ["End date", "date"],
    days: date && !diff && ["Days (negative to subtract)", "number"],
    direction: stamp && ["Direction", ["Unix to date", "Date to Unix"]],
    timestamp: stamp && unix && ["Unix seconds", "number"],
    local: stamp && !unix && ["Local time", "datetime-local", { step: 1 }],
  };
  return (
    <Shell
      {...{ id, reset, fields }}
      state={s}
      run={calc || timer ? null : run}
      action={
        pw || num || qr
          ? "Generate"
          : pick
            ? "Choose"
            : unit || stamp
              ? "Convert"
              : "Calculate"
      }
      help={
        qr
          ? "Anyone who scans the QR can read its contents. Avoid sharing private network details."
          : pw
            ? "Uses the browser’s secure random generator. Generate a different password for each account."
            : null
      }
    >
      {calc && <Calculator s={s} />}
      {timer && <Timer count={is("countdown-timer")} s={s} />}
    </Shell>
  );
}
