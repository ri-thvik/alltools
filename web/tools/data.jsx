import { useState, useEffect } from "react";
import { Shell, useTool } from "../Workspace";
import { tableJob } from "../job.mjs";
import { csv } from "../tables.mjs";
import { json, text, check } from "../common.mjs";
function Table({ rows }) {
  const [query, Q] = useState(""),
    [page, P] = useState(0);
  if (!rows?.length) return <p>No rows to show.</p>;
  const data = query
    ? rows.filter((r) =>
        r.some((c) => String(c).toLowerCase().includes(query.toLowerCase())),
      )
    : rows;
  return (
    <>
      <input
        className="tableSearch"
        placeholder="Filter rows"
        aria-label="Filter rows"
        value={query}
        onChange={(e) => {
          P(0);
          Q(e.target.value);
        }}
      />
      <div className="scroll">
        <table>
          <tbody>
            {data.slice(page * 50, page * 50 + 50).map((r, i) => (
              <tr key={i}>
                {r.slice(0, 150).map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions">
        <button disabled={!page} onClick={() => P(page - 1)}>
          Previous
        </button>
        Page {page + 1} · {data.length} rows
        <button
          disabled={(page + 1) * 50 >= data.length}
          onClick={() => P(page + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
export default function Data({ id, reset }) {
  const s = useTool({ count: 20, format: "JSON", sheet: "" }),
    { v, files } = s,
    excel = id.startsWith("excel-"),
    mock = id === "mock-data-generator",
    f = files[0],
    [book, S] = useState([]);
  useEffect(() => {
    S([]);
    s.update({ sheet: "" });
  }, [f]);
  async function run() {
    if (mock) {
      const rows = Array.from({ length: v.count }, (_, i) => ({
        id: i + 1,
        name:
          ["Alex", "Taylor", "Jamie", "Sam"][Math.floor(Math.random() * 4)] +
          " " +
          ["River", "Example", "Lake", "Meadow"][i % 4],
        email: `sample${i + 1}@example.invalid`,
        number: Math.floor(Math.random() * 10000),
        date: new Date(1609459200000 + Math.random() * 126144000000)
          .toISOString()
          .slice(0, 10),
      }));
      return v.format === "JSON"
        ? text(json(rows), "json")
        : text(await csv(rows), "csv");
    }
    const result = await tableJob(id, f, v.sheet);
    S(result.names || []);
    return result;
  }
  return (
    <Shell
      {...{ id, reset, run }}
      state={s}
      accept={mock ? null : excel ? ".xlsx" : ".csv"}
      help={
        mock
          ? "All generated records are synthetic."
          : (excel
              ? "XLSX only. Process to load sheets, then choose a sheet and process again. Values only, no formatting or formula evaluation."
              : "UTF-8 CSV · 15 MB, up to 100,000 records.") +
            " Preview shows 150 columns. Formula-like CSV cells are escaped."
      }
      action={mock ? "Generate" : "Process"}
      fields={{
        count: mock && ["Records", "number", { min: 1, max: 10000 }],
        format: mock && ["Format", ["JSON", "CSV"]],
        sheet: book.length > 0 && [
          "Worksheet",
          book,
          { value: v.sheet || book[0] },
        ],
      }}
      extra={s.out?.rows && <Table rows={s.out.rows} />}
    />
  );
}
