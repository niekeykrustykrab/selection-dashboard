import { useEffect, useId, type ReactNode } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BLUE = "#2f6fe0";
const BLUE_REST = "#c5d6fb";
const NEG = "#d4534b";
const SERIES = ["#2f6fe0", "#e0b03a", "#2aa7b8", "#9aa3af"];

export type Tone = "success" | "warning" | "danger";
export type Cell = string | number | { text: string; tone?: Tone } | ReactNode;

function isToneCell(cell: object): cell is { text: string; tone?: Tone } {
  return "text" in cell && typeof (cell as { text?: unknown }).text === "string" && !("$$typeof" in cell);
}

function renderCell(cell: Cell) {
  if (cell == null || typeof cell === "string" || typeof cell === "number") return cell;
  if (typeof cell === "object" && isToneCell(cell)) {
    return <span className={cell.tone ? "tone-" + cell.tone : undefined}>{cell.text}</span>;
  }
  return cell;
}

export function Page({
  title,
  summary,
  sources,
  children,
}: {
  title: string;
  summary?: string;
  sources?: string[];
  width?: string;
  lang?: string;
  children?: ReactNode;
}) {
  useEffect(() => {
    document.title = title;
    document.documentElement.lang = "zh-Hans";
  }, [title]);
  return (
    <div className="page">
      <header className="mast">
        <h1>{title}</h1>
        {summary ? <p className="summary">{summary}</p> : null}
        {sources && sources.length > 0 ? (
          <ul className="sources">
            {sources.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        ) : null}
      </header>
      {children}
    </div>
  );
}

export function Section({
  heading,
  caption,
  children,
}: {
  heading?: string;
  caption?: string;
  children?: ReactNode;
}) {
  return (
    <section className="block">
      {heading ? <h2>{heading}</h2> : null}
      {caption ? <p className="caption">{caption}</p> : null}
      <div className="block-body">{children}</div>
    </section>
  );
}

export function Text({ children }: { children?: ReactNode }) {
  return <p className="prose">{children}</p>;
}

export function Callout({ lead, children }: { lead?: string; tone?: string; children?: ReactNode }) {
  return (
    <aside className="callout">
      {lead ? <strong>{lead}</strong> : null}
      <div>{children}</div>
    </aside>
  );
}

export function Metrics({
  metrics,
}: {
  metrics: { value: string | number; label: string; detail?: string; tone?: Tone }[];
}) {
  return (
    <div className="metrics">
      {metrics.map((m, i) => (
        <div className="metric" key={i}>
          <div className={"metric-value" + (m.tone ? " tone-" + m.tone : "")}>{m.value}</div>
          <div className="metric-label">{m.label}</div>
          {m.detail ? <div className="metric-detail">{m.detail}</div> : null}
        </div>
      ))}
    </div>
  );
}

export function Grid({
  columns = 2,
  plain,
  children,
}: {
  columns?: number;
  plain?: boolean;
  joined?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={"grid" + (plain ? " plain" : "")} data-cols={columns}>
      {children}
    </div>
  );
}

export function Rows({ rows }: { rows: { title: string; detail?: string }[] }) {
  return (
    <div className="rows">
      {rows.map((r, i) => (
        <div className="row" key={i}>
          <div className="row-title">{r.title}</div>
          <div className="row-detail">{r.detail}</div>
        </div>
      ))}
    </div>
  );
}

export function Button({
  label,
  onClick,
  variant,
}: {
  label: string;
  onClick: () => unknown;
  variant?: "primary" | "quiet";
  disabled?: boolean;
}) {
  return (
    <button type="button" className={"btn " + (variant === "quiet" ? "quiet" : "primary")} onClick={() => onClick()}>
      {label}
    </button>
  );
}

export function Input({
  label,
  value,
  onChange,
  placeholder,
  type,
  action,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number";
  action?: { label: string; onClick: () => unknown };
}) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      {label ? <span>{label}</span> : null}
      <span className="input-row">
        <input
          id={id}
          type={type || "text"}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        {action ? (
          <button type="button" className="btn primary" onClick={() => action.onClick()}>
            {action.label}
          </button>
        ) : null}
      </span>
    </label>
  );
}

export function Select({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: (string | { value: string; label: string })[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      {label ? <span>{label}</span> : null}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o, i) => {
          const v = typeof o === "string" ? o : o.value;
          const lab = typeof o === "string" ? o : o.label;
          return (
            <option key={i + ":" + v} value={v}>
              {lab}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function CodeBlock({
  children,
  language,
  maxHeight,
}: {
  children: string;
  language?: string;
  maxHeight?: number;
}) {
  return (
    <pre className="code" data-lang={language || ""} style={maxHeight ? { maxHeight } : undefined}>
      {children}
    </pre>
  );
}

export function Table({
  columns,
  rows,
  align,
  emphasis,
}: {
  columns: string[];
  rows: Cell[][];
  align?: ("auto" | "start" | "end")[];
  emphasis?: number;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} className={align?.[i] === "end" ? "num" : "start"} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {columns.map((_, ci) => (
                <td key={ci} className={(align?.[ci] === "end" ? "num" : "start") + (emphasis === ci ? " em" : "")}>
                  {renderCell(r[ci] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function emphasisIndex(values: number[], emphasis?: number | "none"): number | "all" {
  if (emphasis === "none") return "all";
  if (typeof emphasis === "number") return emphasis;
  let best = 0;
  for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
  return best;
}

export function Bars({
  bars,
  emphasis,
}: {
  bars: { label: string; value: number; display: string; meta?: string }[];
  emphasis?: number | "none";
}) {
  if (!bars.length) return null;
  const mags = bars.map((b) => (Number.isFinite(b.value) ? Math.abs(b.value) : 0));
  const max = Math.max(...mags, 0);
  const em = emphasisIndex(bars.map((b) => (Number.isFinite(b.value) ? b.value : -Infinity)), emphasis);
  return (
    <div className="bars chart-card">
      {bars.map((b, i) => {
        const finite = Number.isFinite(b.value);
        const full = em === "all" || em === i;
        const neg = finite && b.value < 0;
        const pct = !finite || max <= 0 ? 0 : (Math.abs(b.value) / max) * 100;
        return (
          <div className="bar" key={i}>
            <div className="bar-top">
              <span className="bar-label" title={b.label}>
                {b.label}
              </span>
              <span className="bar-display">{finite ? b.display : "—"}</span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: pct + "%", background: neg ? NEG : full ? BLUE : BLUE_REST }}
              />
            </div>
            {b.meta ? <div className="bar-meta">{b.meta}</div> : null}
          </div>
        );
      })}
    </div>
  );
}

export function Columns({
  points,
  emphasis,
}: {
  points: { label: string; value: number; display?: string }[];
  emphasis?: number | "none";
}) {
  if (!points.length) return null;
  const vals = points.map((p) => (Number.isFinite(p.value) ? p.value : 0));
  const max = Math.max(...vals.map((v) => Math.abs(v)), 0);
  const em = emphasisIndex(vals, emphasis);
  const keep = xTicks(points.length);
  if (typeof em === "number") keep.add(em);
  return (
    <div className="chart-card">
      <div className="cols-scroll">
        <div className="cols">
          {points.map((p, i) => {
            const finite = Number.isFinite(p.value);
            const full = em === "all" || em === i;
            const neg = finite && p.value < 0;
            const h = !finite || max <= 0 ? 0 : (Math.abs(p.value) / max) * 100;
            const display = p.display ?? (finite ? String(p.value) : "—");
            return (
              <div className={"col" + (full ? " em" : "")} key={i} title={p.label + " " + display}>
                <div className="col-val">{full ? display : ""}</div>
                <div className="col-plot">
                  <div
                    className="col-fill"
                    style={{ height: h + "%", background: neg ? NEG : full ? BLUE : BLUE_REST }}
                  />
                </div>
                <div className="col-lab">{keep.has(i) ? p.label : ""}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function xTicks(n: number, maxLabels = 6): Set<number> {
  if (n <= maxLabels) return new Set(Array.from({ length: n }, (_, i) => i));
  const set = new Set<number>([0, n - 1]);
  const inner = maxLabels - 2;
  for (let i = 1; i <= inner; i++) set.add(Math.round((i * (n - 1)) / (inner + 1)));
  return set;
}

export function LineChart({
  points,
  ceiling,
  format,
  labels,
}: {
  points: { label: string; value: number }[];
  ceiling: number;
  floor?: number;
  format?: (value: number) => string;
  labels?: readonly [string, string?];
}) {
  if (!points.length) return null;
  const fmt = format || ((v: number) => String(v));
  const keep = xTicks(points.length);
  const data = points.map((p, i) => ({ ...p, i }));
  const name = labels?.[0] || "";
  const ticks = [0, ceiling / 2, ceiling];
  return (
    <div className="chart-card">
      {name ? (
        <div className="legend">
          <span className="swatch" style={{ background: BLUE }} />
          <span>{name}</span>
        </div>
      ) : null}
      <div className="re-box">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e6ebf1" vertical={false} />
            <XAxis
              dataKey="label"
              tickFormatter={(lab: string, idx: number) => (keep.has(idx) ? lab : "")}
              interval={0}
              tick={{ fontSize: 11, fill: "#667385" }}
              axisLine={{ stroke: "#e1e6ec" }}
              tickLine={false}
            />
            <YAxis
              domain={[0, ceiling]}
              ticks={ticks}
              tickFormatter={(v: number) => fmt(v)}
              width={58}
              tick={{ fontSize: 11, fill: "#667385" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(v: number) => [fmt(Number(v)), name || "值"]}
              labelFormatter={(lab) => String(lab)}
              contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e1e6ec" }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={BLUE}
              strokeWidth={2}
              fill={BLUE}
              fillOpacity={0.14}
              dot={{ r: 2.5, fill: BLUE }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ColumnSeries({
  labels,
  series,
  stacked,
  format,
}: {
  labels: string[];
  series: { name: string; values: number[] }[];
  stacked?: boolean;
  format?: (value: number) => string;
  ceiling?: number;
}) {
  if (!labels.length || !series.length) return null;
  const fmt = format || ((v: number) => String(Math.round(v)));
  const keep = xTicks(labels.length);
  const data = labels.map((label, i) => {
    const row: Record<string, string | number> = { label };
    for (const s of series) row[s.name] = Number.isFinite(s.values[i]) ? Math.max(0, s.values[i]) : 0;
    return row;
  });
  return (
    <div className="chart-card">
      <div className="legend">
        {series.map((s, i) => (
          <span className="legend-item" key={s.name}>
            <span className="swatch" style={{ background: SERIES[Math.min(i, SERIES.length - 1)] }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="re-box">
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e6ebf1" vertical={false} />
            <XAxis
              dataKey="label"
              tickFormatter={(lab: string, idx: number) => (keep.has(idx) ? lab : "")}
              interval={0}
              tick={{ fontSize: 11, fill: "#667385" }}
              axisLine={{ stroke: "#e1e6ec" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => fmt(v)}
              width={58}
              tick={{ fontSize: 11, fill: "#667385" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(v: number, n: string) => [fmt(Number(v)), n]}
              contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "#e1e6ec" }}
            />
            {series.map((s, i) => (
              <Bar
                key={s.name}
                dataKey={s.name}
                stackId={stacked ? "s" : undefined}
                fill={SERIES[Math.min(i, SERIES.length - 1)]}
                maxBarSize={28}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
