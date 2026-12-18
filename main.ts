// Fastest Nested JSON Flattener to Dotted CSV
// Reads a JSON array of objects and writes a deterministic CSV table:
// nested plain objects flatten with '.' keys, arrays stay compact JSON,
// null/missing fields are empty, columns sort lexicographically, input
// row order is preserved, and fields are quoted per RFC 4180.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Row = Record<string, string>;

function flattenInto(value: unknown, prefix: string, row: Row, columns: Set<string>): void {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      flattenInto(
        (value as Record<string, unknown>)[key],
        prefix ? prefix + "." + key : key,
        row,
        columns,
      );
    }
    return;
  }
  columns.add(prefix);
  if (value === null || value === undefined) row[prefix] = "";
  else if (Array.isArray(value)) row[prefix] = JSON.stringify(value);
  else row[prefix] = String(value);
}

const NEEDS_QUOTE = /[",\n\r]/;

function quote(field: string): string {
  // One regex scan instead of four includes() passes over the field.
  return NEEDS_QUOTE.test(field) ? '"' + field.replaceAll('"', '""') + '"' : field;
}

export function solve(text: string): string {
  const parsed: unknown = JSON.parse(text);
  const records: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
  const columns = new Set<string>();
  const rows: Row[] = new Array(records.length);
  for (let i = 0; i < records.length; i++) {
    const row: Row = Object.create(null);
    flattenInto(records[i], "", row, columns);
    rows[i] = row;
  }
  const cols = [...columns].sort();
  const lines: string[] = new Array(rows.length + 1);
  lines[0] = cols.map(quote).join(",");
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const fields: string[] = new Array(cols.length);
    for (let j = 0; j < cols.length; j++) {
      const v = row[cols[j]];
      fields[j] = v === undefined ? "" : quote(v);
    }
    lines[i + 1] = fields.join(",");
  }
  return lines.join("\n") + "\n";
}

function main(): void {
  // Grader file mode: /input/<id>.in -> /output/<id>.out
  if (existsSync("/input")) {
    const names = readdirSync("/input").filter((f) => f.endsWith(".in"));
    if (names.length > 0) {
      mkdirSync("/output", { recursive: true });
      for (const name of names) {
        const answer = solve(readFileSync(join("/input", name), "utf8"));
        writeFileSync(join("/output", name.slice(0, -3) + ".out"), answer);
      }
      return;
    }
  }
  process.stdout.write(solve(readFileSync(0, "utf8")));
}

main();
