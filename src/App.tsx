import { useMemo, useState } from "react";
import { Bars, Button, Callout, CodeBlock, Columns, ColumnSeries, Grid, Input, LineChart, Metrics, Page, Rows, Section, Select, Table, Text } from "./ui";
import { BDCOV, BDR, BDS, C, CATS, CC, CCATS, CMS, CMT, COV, CRN, CRS, CT, DOCK, ED, EDM, EDS, FULL, L1, LC, MANMAP, MON, MS, NFS, NVIDS, OPSX, P, PCATS, PMT, RATECOV, RT, S, STAT, V, VD, ZS } from "./store";
import type { BDRow, CR, PMR, PT, ST, VT } from "./types";

function downloadCsv(csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "commission-rates.csv";
  a.click();
  URL.revokeObjectURL(url);
}

const TG = ["上升", "平稳", "下滑", "沉寂"];
const ALL = "全部";
const NM = MS.length;
const L = NM - 1;
const PV = NM - 2;
const LM = MS[L];
const PM = MS[PV];
const nf = (x: number) => Math.round(x).toLocaleString("en-US");
const usd = (x: number) => "$" + nf(x);
const gx = (g: number | null) => (g === null ? "—" : g.toFixed(2) + "×");
const sgn = (x: number) => (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(1) + "%";
const wan = (x: number | null) => (x === null ? "—" : x >= 10000 ? (x / 10000).toFixed(x >= 1000000 ? 0 : 1) + "万" : String(x));
const sh = (m: string) => { const p = m.replace("月", "").split("年"); return p[0].slice(2) + "/" + p[1].padStart(2, "0"); };
const vs = (a: number, b: number) => (b > 0 ? "较 " + PM + " " + sgn(a / b - 1) : "");
const lcCell = (i: number) => (i <= 2 || i === 6 ? { text: LC[i], tone: "success" as const } : i === 4 ? { text: LC[i], tone: "warning" as const } : LC[i]);
const pname = (p: PT) => (p[2] ? p[2] + "｜" + p[1].slice(0, 38) : p[1].slice(0, 60));
const mlab = (i: number | null) => (i === null ? "—" : MS[i]);

const mon = MON[L];
const monP = MON[PV];
const NP = P.length;

function MoreButton({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  if (shown >= total) return <Text>{"已显示全部 " + nf(total) + " 条。"}</Text>;
  return <Button label={"再显示 50 条（" + nf(shown) + " / " + nf(total) + "）"} onClick={onMore} />;
}


const K = CMS.length;
const PERS: string[] = ["累计（含最新月）", "累计（不含最新月，已结算）", ...CMS.slice().reverse()];
const pctS = (a: number, b: number) => (b > 0 ? (a / b * 100).toFixed(1) + "%" : "—");
const usd1 = (x: number) => (x < 0 ? "−$" : "$") + Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const usdS = (x: number) => (x < 0 ? "−" : "") + "$" + nf(Math.abs(x));
const RK = "krusty-commission-rates-v1";
type RateRow = [string, string, string, string];
const lsx = (): any => { try { return (globalThis as any).localStorage; } catch (e) { return null; } };
function loadRates(): Record<string, RateRow> {
  try { const s = lsx(); const t = s ? s.getItem(RK) : null; return t ? JSON.parse(t) : {}; } catch (e) { return {}; }
}
const numOrNull = (s: string) => { const t = (s || "").trim().replace("%", ""); if (t === "") return null; const x = Number(t); return isFinite(x) ? x : null; };
// 某商品某期间的 [GMV, 预估, 实际, 出单视频·月]
function perVals(t: PMR, per: string): [number, number, number, number] {
  const f = t[1]; let a = 0, e = 0, c = 0, n = 0;
  const idxs = per === PERS[0] ? CMS.map((_, i) => i) : per === PERS[1] ? CMS.map((_, i) => i).slice(0, K - 1) : [CMS.indexOf(per)];
  for (const i of idxs) { a += f[i * 4]; e += f[i * 4 + 1]; c += f[i * 4 + 2]; n += f[i * 4 + 3]; }
  return [a, e, c, n];
}

function CommissionSection() {
  const defCost = Math.max(1, Math.round(FULL.be_a));
  const [costS, setCostS] = useState(String(defCost));
  const [basis, setBasis] = useState("预估佣金");
  const [per, setPer] = useState(PERS[0]);
  const [pq, setPq] = useState("");
  const [psort, setPsort] = useState("佣金");
  const [limP2, setLimP2] = useState(30);
  const [pickQ, setPickQ] = useState("");
  const [pickP, setPickP] = useState("");
  const [lossLim, setLossLim] = useState(30);
  const [npSort, setNpSort] = useState("净赚最高");
  const [limNp, setLimNp] = useState(30);
  const [anPer, setAnPer] = useState(PERS[1]);
  const [anRatio, setAnRatio] = useState("50%");
  const [anMin, setAnMin] = useState("$50");
  const [rates, setRates] = useState<Record<string, RateRow>>(loadRates);
  const [r1, setR1] = useState("");
  const [r2, setR2] = useState("");
  const [r3, setR3] = useState("");
  const [r4, setR4] = useState("");
  const [rq, setRq] = useState("");
  const [rLim, setRLim] = useState(30);
  const [imp, setImp] = useState("");
  const [msg, setMsg] = useState("");
  const [tanLim, setTanLim] = useState(30);

  const cost = Math.max(0, Number(costS) || 0);
  const isE = basis === "预估佣金";
  const cv = (e: number, a: number) => (isE ? e : a);
  const persist = (next: Record<string, RateRow>) => { setRates(next); try { const s = lsx(); if (s) s.setItem(RK, JSON.stringify(next)); } catch (e) { /* 浏览器不允许存储时只在本次打开有效 */ } };

  const lastC = CMT[K - 1];
  const settledE = CMT.slice(0, K - 1).reduce((s, m) => s + m.est, 0);
  const settledA = CMT.slice(0, K - 1).reduce((s, m) => s + m.act, 0);

  // 视频盈亏
  const lossStats = useMemo(() => {
    const comms = VD.map((v) => cv(v[5], v[6]));
    const sumC = comms.reduce((s, x) => s + x, 0) + 0;
    const lossSold = comms.filter((x) => x < cost).length;
    const loss = lossSold + FULL.zero;
    const totCost = cost * FULL.n;
    const lossAmt = comms.reduce((s, x) => s + (x < cost ? cost - x : 0), 0) + FULL.zero * cost;
    return { sumC, lossSold, loss, totCost, net: sumC - totCost, lossAmt };
  }, [cost, isE]);
  const sens = useMemo(() => [5, 10, 20, 30, 50, 100].map((c) => {
    const comms = VD.map((v) => cv(v[5], v[6]));
    const sumC = comms.reduce((s, x) => s + x, 0);
    const ls = comms.filter((x) => x < c).length + FULL.zero;
    return [usdS(c), nf(ls), pctS(ls, FULL.n), usdS(sumC - c * FULL.n)];
  }), [isE]);
  const lossRows = useMemo(() => VD.filter((v) => cv(v[5], v[6]) < cost).slice().sort((a, b) => cv(a[5], a[6]) - cv(b[5], b[6]) || b[4] - a[4]), [cost, isE]);
  const zsRows = useMemo(() => ZS.map((z) => [CRN[z[0]], z[1].reduce((s, x) => s + x, 0)] as [string, number]).sort((a, b) => b[1] - a[1]), []);
  const crRows = useMemo(() => CRS.slice().map((c) => { const comm2 = cv(c[4], c[5]); const net = comm2 - cost * c[1]; return { c, comm2, net }; }).sort((a, b) => a.net - b.net), [cost, isE]);

  // 产品 × 期间
  const prodRows = useMemo(() => {
    const k = pq.trim().toLowerCase();
    const rows = PMT.map((t) => { const p = P[t[0]]; const v = perVals(t, per); return { t, p, v }; })
      .filter((x) => (x.v[0] > 0 || x.v[1] > 0 || x.v[2] > 0) && (k === "" || x.p[1].toLowerCase().includes(k) || (x.p[2] || "").toLowerCase().includes(k) || (x.p[3] || "").toLowerCase().includes(k) || x.p[0].includes(k)));
    const key = (x: { v: [number, number, number, number] }) => psort === "GMV" ? x.v[0] : psort === "预估佣金" ? x.v[1] : psort === "实际佣金" ? x.v[2] : psort === "实际/预估" ? (x.v[1] > 0 ? x.v[2] / x.v[1] : -1) : psort === "每视频预估佣金" ? (x.v[3] > 0 ? x.v[1] / x.v[3] : -1) : cv(x.v[1], x.v[2]);
    return rows.slice().sort((a, b) => key(b) - key(a));
  }, [pq, per, psort, isE]);
  const prodTot = useMemo(() => prodRows.reduce((s, x) => [s[0] + x.v[0], s[1] + x.v[1], s[2] + x.v[2]], [0, 0, 0]), [prodRows]);
  const pickList = useMemo(() => {
    const k = pickQ.trim().toLowerCase();
    return PMT.filter((t) => { const p = P[t[0]]; return k === "" || p[1].toLowerCase().includes(k) || (p[2] || "").toLowerCase().includes(k) || p[0].includes(k); }).slice(0, 25);
  }, [pickQ]);
  const pickOpts = pickList.map((t) => ({ value: P[t[0]][0], label: (P[t[0]][2] ? P[t[0]][2] + "｜" : "") + P[t[0]][1].slice(0, 32) + "（…" + P[t[0]][0].slice(-6) + "）" }));
  const pickedT = PMT.find((t) => P[t[0]][0] === pickP) || null;

  // 产品净赚 (完整周期视频)
  const netRows = useMemo(() => PMT.filter((t) => t[2] > 0).map((t) => { const comm2 = cv(t[5], t[6]); const mc = MANMAP[P[t[0]][0]]; const c = (mc && mc[2] !== null ? mc[2] : cost) * t[2]; return { t, p: P[t[0]], comm2, c, net: comm2 - c }; })
    .sort((a, b) => (npSort === "净赚最高" ? b.net - a.net : a.net - b.net)), [cost, isE, npSort]);
  const netPos = netRows.filter((x) => x.net >= 0).length;

  // 佣金率异常
  const anRows = useMemo(() => {
    const th = Number(anRatio.replace("%", "")) / 100; const mn = Number(anMin.replace("$", ""));
    return PMT.map((t) => { const v = perVals(t, anPer); return { t, p: P[t[0]], v }; }).filter((x) => x.v[1] >= mn && x.v[2] < x.v[1] * th).sort((a, b) => (b.v[1] - b.v[2]) - (a.v[1] - a.v[2]));
  }, [anPer, anRatio, anMin]);

  // 四种佣金率
  const rateKeys = Object.keys(rates);
  const libMap = useMemo(() => { const m: Record<string, [number | null, number | null]> = {}; RT.forEach((r) => { m[P[r[0]][0]] = [r[1], r[2]]; }); return m; }, []);
  const rateTable = useMemo(() => {
    const k = rq.trim().toLowerCase();
    const rows = PMT.map((t) => { const p = P[t[0]]; const u = rates[p[0]]; const lib = libMap[p[0]]; return { t, p, u, lib, v: perVals(t, per) }; })
      .filter((x) => (x.u || x.lib) && x.v[0] > 0 && (k === "" || x.p[1].toLowerCase().includes(k) || (x.p[2] || "").toLowerCase().includes(k) || x.p[0].includes(k)))
      .map((x) => {
        const mf = MANMAP[x.p[0]]; const fpU = x.u ? numOrNull(x.u[0]) : null, faU = x.u ? numOrNull(x.u[1]) : null;
        const fp = fpU !== null ? fpU : mf ? mf[0] : null, fa = faU !== null ? faU : mf ? mf[1] : null;
        const npU = x.u ? numOrNull(x.u[2]) : null, naU = x.u ? numOrNull(x.u[3]) : null;
        const np = npU !== null ? npU : x.lib ? x.lib[0] : null;
        const na = naU !== null ? naU : x.lib ? x.lib[1] : null;
        const src = npU !== null || naU !== null ? "手改" : np !== null ? "商品库" : "—";
        const expStd = np === null ? null : x.v[0] * np / 100;
        const expAd = na === null ? null : x.v[0] * na / 100;
        const uplift = np !== null && fp !== null ? x.v[0] * (np - fp) / 100 : null;
        const upAd = na !== null && fa !== null ? x.v[0] * (na - fa) / 100 : null;
        return { ...x, fp, fa, np, na, src, expStd, expAd, uplift, upAd };
      }).sort((a, b) => b.v[0] - a.v[0]);
    return rows;
  }, [rq, per, rates, libMap]);
  const rtTot = rateTable.filter((x) => x.expStd !== null).reduce((s, x) => [s[0] + (x.expStd as number), s[1] + x.v[2], s[2] + x.v[1]], [0, 0, 0]);
  const anyFront = rateTable.some((x) => x.fp !== null || x.fa !== null);
  const tanOf = (pid: string): [number | null, number | null] => { const u = rates[pid]; const lb = libMap[pid]; const a = u ? numOrNull(u[2]) : null; const b = u ? numOrNull(u[3]) : null; return [a !== null ? a : lb ? lb[0] : null, b !== null ? b : lb ? lb[1] : null]; };
  const tanRows = useMemo(() => PMT.map((t) => { const p = P[t[0]]; const v = perVals(t, PERS[1]); const tn = tanOf(p[0])[0]; return { t, p, v, tn, exp: tn === null ? 0 : v[0] * tn / 100 }; })
    .filter((x) => x.tn !== null && x.tn > 0 && x.v[1] >= 50 && x.v[0] > 0 && x.v[2] / x.v[0] < 0.7 * (x.tn as number) / 100)
    .map((x) => ({ ...x, gap: x.exp - x.v[2] })).sort((a, b) => b.gap - a.gap), [rates, libMap]);
  const tanAll = useMemo(() => { let e = 0, a = 0, es = 0, n = 0; PMT.forEach((t) => { const p = P[t[0]]; const tn = tanOf(p[0])[0]; if (tn === null) return; const v = perVals(t, PERS[1]); if (v[0] <= 0) return; e += v[0] * tn / 100; a += v[2]; es += v[1]; n++; }); return { e, a, es, n }; }, [rates, libMap]);
  const csv = useMemo(() => ["PID,前台佣金%,前台广告佣金%,谈后佣金%,谈后广告佣金%", ...rateKeys.filter((k) => rates[k].some((x) => x.trim() !== "")).map((k) => k + "," + rates[k].join(","))].join("\n"), [rates]);
  const saveOne = () => {
    if (!pickP) { setMsg("先在上面选一个商品。"); return; }
    const lb = libMap[pickP]; const same = (s: string, x: number | null) => x !== null && numOrNull(s) === x;
    persist({ ...rates, [pickP]: [r1, r2, same(r3, lb ? lb[0] : null) ? "" : r3, same(r4, lb ? lb[1] : null) ? "" : r4] }); setMsg("已保存。谈后两列和商品库一样时不另存，继续跟随商品库。");
  };
  const doImport = () => {
    const toks = imp.split(/[\s;|]+/).filter((x) => x.includes(","));
    const next: Record<string, RateRow> = { ...rates }; let n = 0;
    toks.forEach((tk) => { const a = tk.split(","); if (!/^\d{10,}$/.test(a[0].trim())) return; next[a[0].trim()] = [a[1] || "", a[2] || "", a[3] || "", a[4] || ""]; n++; });
    if (n === 0) { setMsg("没识别到数据。格式：PID,前台佣金,前台广告,谈后佣金,谈后广告，多条之间用空格或分号隔开。"); return; }
    persist(next); setImp(""); setMsg("已导入 " + n + " 条。");
  };

  const monthsE = CMT.map((m) => m.est), monthsA = CMT.map((m) => m.act);
  return (
    <>
      <Section heading="佣金与视频盈亏" caption={"预估佣金（Estimated affiliate partner commission）和实际佣金（Actual …）只有 " + CMS[0] + " 起的表里才有；这一整块都只用这 " + K + " 个月"}>
        <Callout lead="先说清楚：成本数据没有">
          {"「月度经营库」里虽然有内容成本、样品成本、投流成本、其他可归属成本四个字段，但 " + OPSX.accounts + " 个账号 × 15 个月共 255 行，这四列一行都没填（非空 " + Object.values(OPSX.cost_nonempty).reduce((s: number, x) => s + (x as number), 0) + " 行），所以没法按账号月份分摊真实成本。下面的「亏没亏」用的是可调的「单条视频成本」假设：每条完整周期视频（" + CMS[0] + " 起发布的）都记一份这个成本，零出单的视频也算。默认值 " + usdS(defCost) + " = 把所有完整周期视频平摊后，实际佣金刚好回本的单条成本（团队保本线），它不是真实成本，请改成你们的真实数。月度经营库有真实成本后，只要把数据填进去，我再把页面改成按账号月份分摊。"}
        </Callout>
        <Grid columns={3} plain>
          <Input label="单条视频成本（美元，可改）" type="number" value={costS} onChange={(v: string) => setCostS(v)} placeholder={String(defCost)} />
          <Select label="按哪种佣金算盈亏" options={["预估佣金", "实际佣金"]} value={basis} onChange={(v: string) => setBasis(v)} />
          <Select label="商品表的统计期间" options={PERS} value={per} onChange={(v: string) => setPer(v)} />
        </Grid>
        <Text>{"预估佣金是下单当时估的，实际佣金是平台结算后的数，一般要滞后 1–2 个月才到位，所以最新月（" + CMS[K - 1] + "）的实际佣金还没结完；看盈亏建议先选「预估佣金」，或者只看已结算的月份。"}</Text>
        <Metrics
          metrics={[
            { value: usdS(lastC.est), label: CMS[K - 1] + " 预估佣金", detail: "GMV " + usdS(lastC.gmv) + " · 预估佣金率 " + pctS(lastC.est, lastC.gmv) },
            { value: usdS(lastC.act), label: CMS[K - 1] + " 实际佣金（未结完）", detail: "实际/预估 " + pctS(lastC.act, lastC.est) + " · 实际佣金率 " + pctS(lastC.act, lastC.gmv) },
            { value: pctS(settledA, settledE), label: "已结算月份 实际/预估", detail: CMS[0] + "–" + CMS[K - 2] + "：预估 " + usdS(settledE) + "，实际 " + usdS(settledA) },
            { value: nf(FULL.n), label: "完整周期视频", detail: "发布于 " + CMS[0] + " 之后；出单 " + nf(FULL.sold) + " 条，零出单 " + nf(FULL.zero) + " 条" },
            { value: usdS(lossStats.net), label: "团队净赚（按「" + basis + "」，成本 " + usdS(cost) + "/条）", detail: "佣金 " + usdS(lossStats.sumC) + " − 成本 " + usdS(lossStats.totCost) },
            { value: nf(lossStats.loss), label: "亏损视频（佣金 < 成本）", detail: "占 " + pctS(lossStats.loss, FULL.n) + "，其中零出单 " + nf(FULL.zero) + " 条；合计亏 " + usdS(lossStats.lossAmt) },
          ]}
        />
      </Section>

      <Section heading="月度佣金" caption="每月全部达人、全部视频的 GMV 与佣金（含更早发布、本月继续出单的视频）">
        <ColumnSeries labels={CMT.map((m) => sh(m.m))} series={[{ name: "预估佣金", values: monthsE.map((x) => Math.round(x)) }, { name: "实际佣金", values: monthsA.map((x) => Math.round(x)) }]} format={(v: number) => "$" + nf(v / 1000) + "k"} />
        <Table
          columns={["月份", "GMV", "预估佣金", "实际佣金", "实际/预估", "预估佣金率", "实际佣金率", "出单视频", "每条出单视频预估佣金", "当月发布视频", "其中出单"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={CMT.slice().reverse().map((m, j) => [m.m + (j === 0 ? "（实际未结完）" : ""), usdS(m.gmv), usdS(m.est), usdS(m.act), pctS(m.act, m.est), pctS(m.est, m.gmv), pctS(m.act, m.gmv), nf(m.sold), usd1(m.sold > 0 ? m.est / m.sold : 0), nf(m.posted), nf(m.postedsold)])}
        />
        <Text>{"佣金率 = 佣金 ÷ GMV。有些行 GMV 大于 0 但预估佣金是 0（多半是商品没开佣金或还没算出来），所以预估佣金率会偏低；实际佣金反而可能比预估高（含广告等其他佣金），属于口径差异，没有强行对齐。"}</Text>
      </Section>

      <Section heading="商品佣金榜：每个产品赚多少" caption={"期间：" + per + "；命中 " + nf(prodRows.length) + " 个商品，合计 GMV " + usdS(prodTot[0]) + "、预估佣金 " + usdS(prodTot[1]) + "、实际佣金 " + usdS(prodTot[2])}>
        <Grid columns={3} plain>
          <Input label="搜索" value={pq} onChange={(v: string) => { setPq(v); setLimP2(30); }} placeholder="商品名、店铺或 PID" />
          <Select label="排序" options={["佣金", "GMV", "预估佣金", "实际佣金", "实际/预估", "每视频预估佣金"]} value={psort} onChange={(v: string) => { setPsort(v); setLimP2(30); }} />
        </Grid>
        <Text>{"「佣金」排序按上面选的口径（" + basis + "）。「出单视频·月」= 期间内每个月出单视频数相加；每视频佣金 = 佣金 ÷ 出单视频·月。谈后佣金% / 谈后广告佣金% 来自「商品库同步」的「产品佣金 / 广告佣金」（在下面手改过的以手改为准）；「实际佣金率÷谈后率」低于 100% 说明实际拿到的比谈好的少（最新月还没结算完，会偏低）。"}</Text>
        <Table
          columns={["商品", "店铺", "GMV", "预估佣金", "实际佣金", "实际/预估", "预估佣金率", "实际佣金率", "出单视频·月", "每视频预估佣金", "每视频实际佣金", "谈后佣金%", "谈后广告佣金%", "实际佣金率÷谈后率"]}
          align={["start", "start", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={prodRows.slice(0, limP2).map((x) => { const tn = tanOf(x.p[0]); return [pname(x.p), x.p[3] || "—", usdS(x.v[0]), usdS(x.v[1]), usdS(x.v[2]), pctS(x.v[2], x.v[1]), pctS(x.v[1], x.v[0]), pctS(x.v[2], x.v[0]), nf(x.v[3]), x.v[3] > 0 ? usd1(x.v[1] / x.v[3]) : "—", x.v[3] > 0 ? usd1(x.v[2] / x.v[3]) : "—", tn[0] === null ? "—" : tn[0] + "%", tn[1] === null ? "—" : tn[1] + "%", tn[0] && x.v[0] > 0 ? pctS(x.v[2] / x.v[0] * 100, tn[0]) : "—"]; })}
        />
        <MoreButton shown={Math.min(limP2, prodRows.length)} total={prodRows.length} onMore={() => setLimP2(limP2 + 50)} />
        <Input label="想看某个商品逐月数据：先搜商品名" value={pickQ} onChange={(v: string) => setPickQ(v)} placeholder="商品名或 PID（也用于下面的佣金率编辑）" />
        <Select label="选择商品" options={[{ value: "", label: "请选择" }, ...pickOpts]} value={pickP} onChange={(v: string) => { setPickP(v); const u = rates[v]; const lb = libMap[v]; setR1(u ? u[0] : ""); setR2(u ? u[1] : ""); setR3(u && u[2].trim() !== "" ? u[2] : lb && lb[0] !== null ? String(lb[0]) : ""); setR4(u && u[3].trim() !== "" ? u[3] : lb && lb[1] !== null ? String(lb[1]) : ""); }} />
        {pickedT ? (
          <Table
            columns={["月份", "GMV", "预估佣金", "实际佣金", "实际/预估", "预估佣金率", "出单视频", "每视频预估佣金"]}
            align={["start", "end", "end", "end", "end", "end", "end", "end"]}
            emphasis={0}
            rows={CMS.map((m, i) => { const f = pickedT[1]; return [m, usdS(f[i * 4]), usdS(f[i * 4 + 1]), usdS(f[i * 4 + 2]), pctS(f[i * 4 + 2], f[i * 4 + 1]), pctS(f[i * 4 + 1], f[i * 4]), nf(f[i * 4 + 3]), f[i * 4 + 3] > 0 ? usd1(f[i * 4 + 1] / f[i * 4 + 3]) : "—"]; }).reverse()}
          />
        ) : null}
      </Section>

      <Section heading="视频投入有没有亏" caption={"只看 " + CMS[0] + " 之后发布的 " + nf(FULL.n) + " 条视频（它们的佣金全都在数据里）；单条成本 " + usdS(cost) + "，按「" + basis + "」，成本是假设值"}>
        <Text>{"规则：每条视频一次性记 " + usdS(cost) + " 成本（不论出没出单）；视频盈亏 = 它自 " + CMS[0] + " 起累计的佣金 − 成本；佣金 < 成本 记为亏损。更早发布的视频的佣金只进上面的月度佣金表，不进盈亏，因为它们的成本发生在数据范围之前。"}</Text>
        <Table
          columns={["单条成本（假设）", "亏损视频数", "占完整周期视频", "团队净赚"]}
          align={["start", "end", "end", "end"]}
          emphasis={0}
          rows={sens}
        />
        <Text>{"上表是不同成本下的敏感度（按「" + basis + "」）：成本越接近 " + usdS(isE ? FULL.be_e : FULL.be_a) + "（保本线），整体越接近不赚不亏。零出单视频 " + nf(FULL.zero) + " 条占了完整周期视频的 " + pctS(FULL.zero, FULL.n) + "，它们在任何大于 0 的成本下都是亏的。"}</Text>
        <Bars
          bars={crRows.slice().sort((a, b) => b.c[1] - a.c[1]).slice(0, 10).map((x) => ({ label: "@" + x.c[0], value: Math.max(0, x.comm2), display: usdS(x.comm2), meta: nf(x.c[1]) + " 条视频，出单 " + nf(x.c[2]) + " 条（" + pctS(x.c[2], x.c[1]) + "）· 成本 " + usdS(cost * x.c[1]) + " · 净赚 " + usdS(x.net) }))}
          emphasis="none"
        />
        <Text>{"上图：视频最多的 10 个达人账号，条形是各自的佣金，说明里是成本和净赚。这是按账号汇总的盈亏，等有真实的账号月成本再替换。"}</Text>
        <Table
          columns={["达人", "完整周期视频", "出单视频", "出单率", "GMV", "预估佣金", "实际佣金", "成本（假设）", "净赚（" + basis + "）"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={crRows.slice().sort((a, b) => b.net - a.net).filter((x) => x.c[1] >= 5).map((x) => ["@" + x.c[0], nf(x.c[1]), nf(x.c[2]), pctS(x.c[2], x.c[1]), usdS(x.c[3]), usdS(x.c[4]), usdS(x.c[5]), usdS(cost * x.c[1]), x.net < 0 ? { text: usdS(x.net), tone: "warning" as const } : usdS(x.net)])}
        />
        <Text>{"只列视频数 ≥ 5 的达人。零出单视频按达人汇总最多的是：" + zsRows.slice(0, 5).map((z) => "@" + z[0] + " " + nf(z[1]) + " 条").join("、") + "。"}</Text>
      </Section>

      {lossRows.length > 0 ? (
        <Section heading="亏损视频榜（有出单但佣金低于成本）" caption={"共 " + nf(lossRows.length) + " 条，另有 " + nf(FULL.zero) + " 条零出单视频没逐条列出（见上）；按佣金从低到高排，成本 " + usdS(cost) + "，口径：" + basis}>
          <Table
            columns={["达人", "商品", "发布", "GMV", "预估佣金", "实际佣金", "亏损（" + basis + "）", "链接"]}
            align={["start", "start", "start", "end", "end", "end", "end", "start"]}
            emphasis={1}
            rows={lossRows.slice(0, lossLim).map((v) => [
              "@" + CRN[v[1]], v[2] >= 0 ? pname(P[v[2]]) : "—", v[3], usdS(v[4]), usd1(v[5]), usd1(v[6]), { text: usd1(cv(v[5], v[6]) - cost), tone: "warning" as const },
              <a key={v[0]} href={"https://www.tiktok.com/@" + CRN[v[1]] + "/video/" + v[0]} target="_blank" rel="noreferrer">打开</a>,
            ])}
          />
          <MoreButton shown={Math.min(lossLim, lossRows.length)} total={lossRows.length} onMore={() => setLossLim(lossLim + 50)} />
        </Section>
      ) : null}

      <Section heading="产品净赚榜" caption={"每个产品：完整周期视频的佣金 − 成本（" + usdS(cost) + " × 视频数，含零出单视频）；" + nf(netRows.length) + " 个商品，其中 " + nf(netPos) + " 个净赚为正"}>
        <Grid columns={3} plain>
          <Select label="排序" options={["净赚最高", "亏得最多"]} value={npSort} onChange={(v: string) => { setNpSort(v); setLimNp(30); }} />
        </Grid>
        <Bars bars={netRows.slice(0, 10).map((x) => ({ label: pname(x.p), value: Math.abs(x.net), display: usdS(x.net), meta: "佣金 " + usdS(x.comm2) + " · " + nf(x.t[2]) + " 条视频（出单 " + nf(x.t[3]) + "）· 成本 " + usdS(x.c) }))} emphasis="none" />
        <Table
          columns={["商品", "店铺", "视频数", "出单视频", "GMV", "预估佣金", "实际佣金", "成本（假设）", "净赚（" + basis + "）", "保本单条成本"]}
          align={["start", "start", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={netRows.slice(0, limNp).map((x) => [pname(x.p), x.p[3] || "—", nf(x.t[2]), nf(x.t[3]), usdS(x.t[4]), usdS(x.t[5]), usdS(x.t[6]), usdS(x.c), x.net < 0 ? { text: usdS(x.net), tone: "warning" as const } : usdS(x.net), usd1(x.comm2 / x.t[2])])}
        />
        <MoreButton shown={Math.min(limNp, netRows.length)} total={netRows.length} onMore={() => setLimNp(limNp + 50)} />
        <Text>{"保本单条成本 = 产品佣金 ÷ 视频数：你们为这个产品每条视频的投入低于这个数才不亏。同一个视频只算到它主推的那个商品上。"}</Text>
      </Section>

      <Section heading="佣金率异常：实际远低于预估" caption={"期间 " + anPer + "；实际佣金 < 预估佣金 × " + anRatio + " 且预估佣金 ≥ " + anMin + "；共 " + nf(anRows.length) + " 个商品"}>
        <Grid columns={3} plain>
          <Select label="期间" options={PERS} value={anPer} onChange={(v: string) => setAnPer(v)} />
          <Select label="实际低于预估的" options={["30%", "50%", "70%"]} value={anRatio} onChange={(v: string) => setAnRatio(v)} />
          <Select label="预估佣金至少" options={["$20", "$50", "$100", "$300"]} value={anMin} onChange={(v: string) => setAnMin(v)} />
        </Grid>
        {anRows.length > 0 ? (
          <Table
            columns={["商品", "店铺", "GMV", "预估佣金", "实际佣金", "差额", "实际/预估", "预估佣金率", "实际佣金率", "谈后佣金%"]}
            align={["start", "start", "end", "end", "end", "end", "end", "end", "end", "end"]}
            emphasis={0}
            rows={anRows.slice(0, 40).map((x) => { const lib = tanOf(x.p[0]); return [pname(x.p), x.p[3] || "—", usdS(x.v[0]), usdS(x.v[1]), usdS(x.v[2]), { text: usdS(x.v[2] - x.v[1]), tone: "warning" as const }, pctS(x.v[2], x.v[1]), pctS(x.v[1], x.v[0]), pctS(x.v[2], x.v[0]), lib[0] !== null ? lib[0] + "%" : "—"]; })}
          />
        ) : <Text>这个条件下没有命中的商品。</Text>}
        <Text>{"默认看「不含最新月」的已结算数据；把期间改成「累计（含最新月）」会把还没结算的最新月也算进来，差额会被放大。实际低于预估可能是退款、订单取消、还没结算，或预估用了更高的佣金率。"}</Text>
        <Text>{"（次要参考，不作为 BD 价值指标；BD 价值请看上面「BD 谈判价值」）实际佣金率明显低于谈后佣金率：只看已结算月份（" + CMS[0] + "–" + CMS[K - 2] + "）、预估佣金 ≥ $50、且 实际佣金 ÷ GMV < 谈后佣金率 × 70% 的商品，按差额（GMV × 谈后率 − 实际佣金）从大到小排。全部有谈后率且出过单的 " + nf(tanAll.n) + " 个商品合计：按谈后率应得 " + usdS(tanAll.e) + "，预估 " + usdS(tanAll.es) + "，实际 " + usdS(tanAll.a) + "（实际 / 应得 " + pctS(tanAll.a, tanAll.e) + "）。命中 " + nf(tanRows.length) + " 个商品，差额合计 " + usdS(tanRows.reduce((s, x) => s + x.gap, 0)) + "。"}</Text>
        {tanRows.length > 0 ? (
          <Table
            columns={["商品", "店铺", "GMV", "谈后佣金%", "应得（GMV×谈后）", "预估佣金", "实际佣金", "实际佣金率", "实际率÷谈后率", "差额"]}
            align={["start", "start", "end", "end", "end", "end", "end", "end", "end", "end"]}
            emphasis={0}
            rows={tanRows.slice(0, tanLim).map((x) => [pname(x.p), x.p[3] || "—", usdS(x.v[0]), (x.tn as number) + "%", usdS(x.exp), usdS(x.v[1]), usdS(x.v[2]), pctS(x.v[2], x.v[0]), pctS(x.v[2] / x.v[0] * 100, x.tn as number), { text: usdS(x.gap), tone: "warning" as const }])}
          />
        ) : null}
        {tanRows.length > 0 ? <MoreButton shown={Math.min(tanLim, tanRows.length)} total={tanRows.length} onMore={() => setTanLim(tanLim + 50)} /> : null}
      </Section>

      <Section heading="四种佣金率：前台 / 前台广告 / 谈后 / 谈后广告" caption="用来对比「按佣金率应该拿到多少」和「实际拿到多少」">
        <Callout lead="数据现状">
          {"谈后佣金、谈后广告佣金默认取「商品库同步」的「产品佣金」（" + nf(RATECOV.lib_prod) + " 个商品有值）和「广告佣金」（" + nf(RATECOV.lib_ad) + " 个有值），已和团队确认这两列就是谈后口径，数值是百分数（15 = 15%）。前台（谈前）佣金、前台广告佣金公司库里没有，已从选品表 / 建联记录里自动匹配了一部分（用在上面「BD 谈判价值」里），其余可以在这里手填（手填优先）；也可以手改个别商品的谈后佣金，手改的优先于商品库。手填内容保存在你这台浏览器的 localStorage 里（只有你自己看得到，换浏览器或清缓存会丢，请用下面的 CSV 导出备份）。"}
        </Callout>
        <Text>{"填写：先在上一节「想看某个商品逐月数据」那里搜索并选中商品（PID 以 " + (pickP ? "…" + pickP.slice(-6) : "—") + " 结尾），再填前台佣金、前台广告佣金（只写数字，如 15）；谈后两格会自动带出商品库的值，需要时可以改。"}</Text>
        <Grid columns={4} plain>
          <Input label="前台佣金 %" type="number" value={r1} onChange={(v: string) => setR1(v)} />
          <Input label="前台广告佣金 %" type="number" value={r2} onChange={(v: string) => setR2(v)} />
          <Input label="谈后佣金 %" type="number" value={r3} onChange={(v: string) => setR3(v)} />
          <Input label="谈后广告佣金 %" type="number" value={r4} onChange={(v: string) => setR4(v)} />
        </Grid>
        <Button label="保存这个商品的 4 个佣金率" onClick={saveOne} />
        <Button label="清空全部手填的佣金率（谈后恢复为商品库的值）" variant="quiet" onClick={() => { persist({}); setMsg("已清空，谈后佣金恢复为商品库的值。"); }} />
        {msg ? <Text>{msg}</Text> : null}
        <Input label="CSV 导入（把导出的 CSV 粘贴到这里，多条用空格或分号隔开，不要带表头）" value={imp} onChange={(v: string) => setImp(v)} placeholder="1732236711573819403,15,5,18,8;…" action={{ label: "导入", onClick: doImport }} />
        {rateKeys.some((k) => rates[k].some((x) => x.trim() !== "")) ? (
          <>
            <CodeBlock language="csv" maxHeight={220}>{csv}</CodeBlock>
            <Button label="下载 CSV" variant="quiet" onClick={() => downloadCsv(csv)} />
          </>
        ) : null}
        <Input label="搜索（下面的对比表）" value={rq} onChange={(v: string) => { setRq(v); setRLim(30); }} placeholder="商品名或 PID" />
        <Text>{"期间 " + per + "（在上面「商品表的统计期间」里改）。期望佣金 = GMV × 谈后佣金率，和预估、实际佣金对比；广告档 = GMV × 谈后广告佣金率，是「如果全部 GMV 都按广告佣金算」的参考，不是预测。填了前台佣金的商品才会多出「谈后−前台」几列（= GMV × (谈后 − 前台)）。有 " + nf(rateTable.filter((x) => x.expStd !== null).length) + " 个商品可对比：期望佣金合计 " + usdS(rtTot[0]) + "，预估 " + usdS(rtTot[2]) + "，实际 " + usdS(rtTot[1]) + "。"}</Text>
        <Table
          columns={["商品", "GMV", "谈后佣金%", "谈后广告佣金%", "谈后来源", "期望佣金（GMV×谈后）", "期望（谈后广告档）", "预估佣金", "实际佣金", "预估/期望", "实际/期望", ...(anyFront ? ["前台佣金%", "前台广告佣金%", "谈后−前台 多赚", "广告 谈后−前台"] : [])]}
          align={(["start", "end", "end", "end", "start", "end", "end", "end", "end", "end", "end"] as ("start" | "end")[]).concat(anyFront ? ["end", "end", "end", "end"] : [])}
          emphasis={0}
          rows={rateTable.slice(0, rLim).map((x) => [pname(x.p), usdS(x.v[0]), x.np === null ? "—" : String(x.np), x.na === null ? "—" : String(x.na), x.src, x.expStd === null ? "—" : usdS(x.expStd), x.expAd === null ? "—" : usdS(x.expAd), usdS(x.v[1]), usdS(x.v[2]), x.expStd === null || x.expStd <= 0 ? "—" : pctS(x.v[1], x.expStd), x.expStd === null || x.expStd <= 0 ? "—" : pctS(x.v[2], x.expStd), ...(anyFront ? [x.fp === null ? "—" : String(x.fp), x.fa === null ? "—" : String(x.fa), x.uplift === null ? "—" : usdS(x.uplift), x.upAd === null ? "—" : usdS(x.upAd)] : [])])}
        />
        <MoreButton shown={Math.min(rLim, rateTable.length)} total={rateTable.length} onMore={() => setRLim(rLim + 50)} />
      </Section>
    </>
  );
}


// ===================== BD 谈判价值：谈后佣金率 − 谈前（前台/公开）佣金率 =====================
const BDSRC = ["飞书手填", "选品表「标准佣金」", "建联记录「公开佣金」"];
const BDPERS: string[] = ["全部月份（" + sh(MS[0]) + " 起）", CMS[0] + " 起（有实际佣金的月份）", "近 6 个月", "近 3 个月"];
const BDDIMS: string[] = ["BD（填了「对接BD」按它；没填按录入人代理）", "编导", "店铺（商家）"];
const ppS = (x: number) => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(1) + " pt";
const pc1 = (x: number | null) => (x === null ? "—" : x.toFixed(1).replace(/\.0$/, "") + "%");

function BdSection() {
  const [per, setPer] = useState(BDPERS[0]);
  const [dim, setDim] = useState(BDDIMS[0]);
  const [adS, setAdS] = useState("0%");
  const [posOnly, setPosOnly] = useState("全部（含负增量）");
  const [q, setQ] = useState("");
  const [sortK, setSortK] = useState("增量佣金");
  const [lim, setLim] = useState(30);
  const [view, setView] = useState("有谈前和谈后的商品");
  const [missLim, setMissLim] = useState(30);
  const [grpLim, setGrpLim] = useState(20);
  const rates = useMemo(() => loadRates(), []);
  const from = per === BDPERS[0] ? 0 : per === BDPERS[1] ? Math.max(0, MS.indexOf(CMS[0])) : per === BDPERS[2] ? NM - 6 : NM - 3;
  const share = Number(adS.replace("%", "")) / 100;
  const onlyPos = posOnly !== "全部（含负增量）";

  const all = useMemo(() => BDR.map((r: BDRow) => {
    const p = P[r[0]]; const pid = p[0]; const u = rates[pid]; const mf = MANMAP[pid];
    const fpU = u ? numOrNull(u[0]) : null, faU = u ? numOrNull(u[1]) : null;
    const preM = fpU !== null ? fpU : mf && mf[0] !== null ? mf[0] : null;
    const preAM = faU !== null ? faU : mf && mf[1] !== null ? mf[1] : null;
    const pre = preM !== null ? preM : r[1]; const preA = preAM !== null ? preAM : r[2];
    const npU = u ? numOrNull(u[2]) : null, naU = u ? numOrNull(u[3]) : null;
    const post = npU !== null ? npU : r[3]; const postA = naU !== null ? naU : r[4];
    const g = r[7]; let gmv = 0; for (let i = from; i < NM; i++) gmv += g[i];
    const pp = pre !== null && post !== null ? post - pre : null;
    const ppA = preA !== null && postA !== null ? postA - preA : null;
    const useAd = share > 0 && ppA !== null && pp !== null;
    const incM = g.map((x) => (pp === null ? 0 : useAd ? x * ((1 - share) * pp + share * (ppA as number)) / 100 : x * pp / 100));
    let inc = 0; for (let i = from; i < NM; i++) inc += incM[i];
    const src = preM !== null ? BDSRC[0] : r[5] >= 0 ? BDSRC[r[5]] : "—";
    const ok = pp !== null && gmv > 0 && !(onlyPos && pp < 0);
    return { r, p, pid, pre, post, preA, postA, pp, ppA, gmv, inc, incM, src, ok, bd: r[6] >= 0 ? BDS[r[6]] : "未归属", ed: p[17] >= 0 ? ED[p[17]] : "未匹配编导", shop: p[3] || "—" };
  }), [rates, from, share, onlyPos]);

  const okR = all.filter((x) => x.ok);
  const T0 = useMemo(() => {
    let g = 0, gp = 0, gq = 0, inc = 0, pos = 0, neg = 0, spp = 0, na = 0, ppa = 0, gaa = 0;
    okR.forEach((x) => { g += x.gmv; gp += x.gmv * (x.pre as number); gq += x.gmv * (x.post as number); inc += x.inc; spp += x.pp as number; if ((x.pp as number) > 0) pos++; else if ((x.pp as number) < 0) neg++; });
    all.forEach((x) => { if (x.ppA !== null && x.gmv > 0) { na++; gaa += x.gmv; ppa += x.gmv * (x.ppA as number); } });
    return { g, pre: g > 0 ? gp / g : 0, post: g > 0 ? gq / g : 0, inc, pos, neg, avgSimple: okR.length ? spp / okR.length : 0, na, ppAd: gaa > 0 ? ppa / gaa : 0, gaa };
  }, [all]);
  const withPost = all.filter((x) => x.post !== null && x.gmv > 0);
  const gPost = withPost.reduce((s, x) => s + x.gmv, 0);
  const gAll = MON.slice(from).reduce((s, m) => s + m.gmv, 0);
  const expPost = okR.reduce((s, x) => s + x.gmv * (x.post as number) / 100, 0);

  // 分组排名
  const groups = useMemo(() => {
    const m: Record<string, { n: number; g: number; gp: number; gq: number; inc: number }> = {};
    okR.forEach((x) => { const k = dim === BDDIMS[1] ? x.ed : dim === BDDIMS[2] ? x.shop : x.bd; const o = m[k] || (m[k] = { n: 0, g: 0, gp: 0, gq: 0, inc: 0 }); o.n++; o.g += x.gmv; o.gp += x.gmv * (x.pre as number); o.gq += x.gmv * (x.post as number); o.inc += x.inc; });
    return Object.keys(m).map((k) => ({ k, ...m[k] })).sort((a, b) => b.inc - a.inc);
  }, [all, dim]);
  const monthly = useMemo(() => MS.map((_, i) => okR.reduce((s, x) => s + x.incM[i], 0)), [all]);

  const prodRows = useMemo(() => {
    const k = q.trim().toLowerCase();
    const rows = okR.filter((x) => k === "" || x.p[1].toLowerCase().includes(k) || (x.p[2] || "").toLowerCase().includes(k) || x.shop.toLowerCase().includes(k) || x.pid.includes(k) || x.bd.toLowerCase().includes(k));
    const key = (x: typeof rows[number]) => (sortK === "增量佣金" ? x.inc : sortK === "增量（百分点）" ? (x.pp as number) : sortK === "GMV" ? x.gmv : (x.post as number));
    return rows.slice().sort((a, b) => key(b) - key(a));
  }, [all, q, sortK]);
  const missRows = useMemo(() => all.filter((x) => x.pre === null && x.post !== null && x.gmv > 0).sort((a, b) => b.gmv - a.gmv), [all]);
  const missG = missRows.reduce((s, x) => s + x.gmv, 0);
  const preOnly = BDCOV.pre_only;

  return (
    <>
      <Section heading="BD 谈判价值：谈后比谈前多拿了多少佣金" caption={"谈判增量 = 谈后佣金率 − 谈前（前台 / 公开）佣金率；增量佣金 = 该期间 GMV × 增量。期间：" + per}>
        <Callout lead="口径与覆盖（请先看）">
          {"谈后佣金率取「商品库同步」的「产品佣金」；谈前佣金率公司库里没有这个字段，目前是从选品表的「标准佣金」列和建联记录的「公开佣金」里自动匹配的（飞书「公司_商品」里手填的「前台佣金%」优先）。所以现在只有 " + nf(okR.length) + " 个商品同时有谈前和谈后，覆盖有谈后率商品 GMV 的 " + pctS(T0.g, gPost) + "、全部 GMV 的 " + pctS(T0.g, gAll) + "，下面的金额只是这部分商品的数，不是推算全公司。另有 " + nf(missRows.length) + " 个有谈后率、出过单的商品缺谈前率（GMV " + usdS(missG) + "），补上后会自动并进来。增量佣金是「按谈后率应得 − 按谈前率应得」的预计值，不是平台实际结算数；用整个期间的 GMV 乘现在的两个率，不区分谈成的日期。"}
        </Callout>
        <Grid columns={4} plain>
          <Select label="统计期间" options={BDPERS} value={per} onChange={(v: string) => { setPer(v); setLim(30); }} />
          <Select label="按谁看" options={BDDIMS} value={dim} onChange={(v: string) => setDim(v)} />
          <Select label="负增量商品（谈后反而低于谈前）" options={["全部（含负增量）", "只算正增量"]} value={posOnly} onChange={(v: string) => setPosOnly(v)} />
          <Select label="广告出单占 GMV 比例（估算广告增量用）" options={["0%", "10%", "20%", "30%", "50%"]} value={adS} onChange={(v: string) => setAdS(v)} />
        </Grid>
        <Metrics
          metrics={[
            { value: usdS(T0.inc), label: "BD 谈判增量佣金（预计）", detail: "= Σ GMV × (谈后 − 谈前)，" + nf(okR.length) + " 个商品、GMV " + usdS(T0.g) },
            { value: ppS(T0.post - T0.pre), label: "平均佣金率提升（按 GMV 加权）", detail: "谈前 " + pc1(Number(T0.pre.toFixed(2))) + " → 谈后 " + pc1(Number(T0.post.toFixed(2))) + "；按商品简单平均 " + ppS(T0.avgSimple) },
            { value: T0.pre > 0 ? "+" + ((T0.post / T0.pre - 1) * 100).toFixed(0) + "%" : "—", label: "相对谈前提升", detail: "谈后应得 " + usdS(expPost) + " 里，谈判贡献了 " + pctS(T0.inc, expPost) },
            { value: pctS(T0.g, gPost), label: "覆盖：有谈后率商品的 GMV", detail: nf(okR.length) + " / " + nf(withPost.length) + " 个商品；占全部 GMV " + pctS(T0.g, gAll) },
            { value: nf(T0.pos) + " / " + nf(T0.neg), label: "谈高了 / 谈低了 的商品数", detail: "谈低了 = 谈后率低于谈前率，多半是日期口径不一致，建议核对" },
            { value: T0.na > 0 ? ppS(T0.ppAd) : "—", label: "广告佣金率提升（谈后广告 − 谈前广告）", detail: T0.na > 0 ? "只有 " + nf(T0.na) + " 个商品两个广告率都有，GMV " + usdS(T0.gaa) : "还没有商品同时有谈前和谈后广告率" },
          ]}
        />
        {preOnly ? <Text>{"另外有 " + nf(preOnly.n) + " 个出过单的商品有谈前率、但商品库里没有谈后率（GMV " + usdS(preOnly.gmv) + "，全部月份）：要么没谈，要么还没回填，回填谈后率后会自动并进来。"}</Text> : null}
      </Section>

      <Section heading={"按" + (dim === BDDIMS[1] ? "编导" : dim === BDDIMS[2] ? "店铺" : "BD") + "：谁谈出的增量最多"} caption={"只统计同时有谈前、谈后率的商品；共 " + nf(groups.length) + " 组" + (dim === BDDIMS[0] ? "。库里没有 BD 字段，没填「对接BD」的商品暂时按「商品库同步」的录入人算，不一定等于真正谈判的人" : "")}>
        {groups.length > 0 ? (
          <Bars bars={groups.slice(0, 10).map((x) => ({ label: x.k, value: Math.abs(x.inc), display: usdS(x.inc), meta: nf(x.n) + " 个商品 · GMV " + usdS(x.g) + " · 佣金率 " + pc1(Number((x.gp / x.g).toFixed(2))) + " → " + pc1(Number((x.gq / x.g).toFixed(2))) }))} emphasis="none" />
        ) : <Text>这个条件下没有可比的商品。</Text>}
        <Table
          columns={["名称", "可比商品数", "GMV", "谈前佣金率（GMV加权）", "谈后佣金率（GMV加权）", "平均提升", "增量佣金", "占总增量"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={groups.slice(0, grpLim).map((x) => [x.k, nf(x.n), usdS(x.g), pc1(Number((x.gp / x.g).toFixed(2))), pc1(Number((x.gq / x.g).toFixed(2))), ppS(x.gq / x.g - x.gp / x.g), usdS(x.inc), pctS(x.inc, T0.inc)])}
        />
        <MoreButton shown={Math.min(grpLim, groups.length)} total={groups.length} onMore={() => setGrpLim(grpLim + 30)} />
      </Section>

      <Section heading="月度趋势：每月多出的佣金" caption="每月 GMV × (谈后 − 谈前)，只含上面这些可比商品；2026 年 2 月之前的月份没有实际佣金数据，这里仍按两个佣金率估算">
        <Columns points={MS.map((m, i) => ({ label: sh(m), value: Math.max(0, Math.round(monthly[i])), display: usdS(monthly[i]) }))} emphasis={NM - 1} />
      </Section>

      <Section heading="商品明细：每个商品谈出了多少" caption={"可搜索、可排序；共 " + nf(prodRows.length) + " 个可比商品，合计增量 " + usdS(prodRows.reduce((s, x) => s + x.inc, 0))}>
        <Grid columns={3} plain>
          <Select label="显示" options={["有谈前和谈后的商品", "缺谈前率的商品（待补）"]} value={view} onChange={(v: string) => setView(v)} />
          <Input label="搜索（商品名 / 店铺 / PID / BD）" value={q} onChange={(v: string) => { setQ(v); setLim(30); }} placeholder="商品名、店铺、PID 或 BD" />
          <Select label="排序" options={["增量佣金", "增量（百分点）", "GMV", "谈后佣金率"]} value={sortK} onChange={(v: string) => setSortK(v)} />
        </Grid>
        {view === "有谈前和谈后的商品" ? (
          <>
            <Table
              columns={["商品", "店铺", "BD", "编导", "GMV", "谈前%", "谈后%", "提升", "增量佣金", "广告 谈前→谈后", "谈前来源"]}
              align={["start", "start", "start", "start", "end", "end", "end", "end", "end", "end", "start"]}
              emphasis={0}
              rows={prodRows.slice(0, lim).map((x) => [pname(x.p), x.shop, x.bd, x.ed, usdS(x.gmv), pc1(x.pre), pc1(x.post), (x.pp as number) < 0 ? { text: ppS(x.pp as number), tone: "warning" as const } : ppS(x.pp as number), (x.inc < 0 ? { text: usdS(x.inc), tone: "warning" as const } : usdS(x.inc)), x.preA !== null || x.postA !== null ? pc1(x.preA) + " → " + pc1(x.postA) : "—", x.src])}
            />
            <MoreButton shown={Math.min(lim, prodRows.length)} total={prodRows.length} onMore={() => setLim(lim + 50)} />
          </>
        ) : (
          <>
            <Text>{"这些商品有谈后率、出过单，但还没有谈前率，所以算不出增量。补法：在飞书「选品数据中台 → 公司_商品」里填「前台佣金%」（只写数字，如 15）；也可以在下面「四种佣金率」那一节手填。填完下次刷新自动并进来。"}</Text>
            <Table
              columns={["商品", "店铺", "BD", "GMV（所选期间）", "谈后佣金%", "PID"]}
              align={["start", "start", "start", "end", "end", "start"]}
              emphasis={0}
              rows={missRows.filter((x) => q.trim() === "" || x.p[1].toLowerCase().includes(q.trim().toLowerCase()) || (x.p[2] || "").toLowerCase().includes(q.trim().toLowerCase()) || x.shop.toLowerCase().includes(q.trim().toLowerCase()) || x.pid.includes(q.trim())).slice(0, missLim).map((x) => [pname(x.p), x.shop, x.bd, usdS(x.gmv), pc1(x.post), x.pid])}
            />
            <MoreButton shown={Math.min(missLim, missRows.length)} total={missRows.length} onMore={() => setMissLim(missLim + 50)} />
          </>
        )}
      </Section>
    </>
  );
}

export default function App() {
  const [q, setQ] = useState("");
  const [lc, setLc] = useState(ALL);
  const [cat, setCat] = useState(ALL);
  const [ed, setEd] = useState(ALL);
  const [sc, setSc] = useState("最新月有出单");
  const [cc, setCc] = useState(ALL);
  const [pc, setPc] = useState(ALL);
  const [dk, setDk] = useState(ALL);
  const [sortBy, setSortBy] = useState("最新月GMV");
  const [limP, setLimP] = useState(50);
  const [limN, setLimN] = useState(30);
  const [vq, setVq] = useState("");
  const [vcr, setVcr] = useState(ALL);
  const [ved, setVed] = useState(ALL);
  const [vnew, setVnew] = useState(ALL);
  const [vm, setVm] = useState(ALL);
  const [vsort, setVsort] = useState("累计GMV");
  const [limV, setLimV] = useState(50);
  const [sq, setSq] = useState("");
  const [str, setStr] = useState(ALL);
  const [ssort, setSsort] = useState("最新月GMV");
  const [limS, setLimS] = useState(30);
  const [csort, setCsort] = useState("最新月GMV");

  const lcCount = useMemo(() => LC.map((l, i) => ({ label: l, value: P.filter((p) => p[15] === i).length })).filter((x) => x.label !== "沉寂" && x.value > 0), []);
  const dormant = useMemo(() => P.filter((p) => p[15] === 5).length, []);
  const topGrowth = useMemo(() => P.filter((p) => p[5] >= 1000 && p[7] !== null).slice().sort((a, b) => (b[7] as number) - (a[7] as number)).slice(0, 10), []);
  const topNow = useMemo(() => P.filter((p) => p[5] > 0).slice().sort((a, b) => b[5] - a[5]).slice(0, 10), []);
  const topAll = useMemo(() => P.slice().sort((a, b) => b[8] - a[8]).slice(0, 10), []);
  const newRows = useMemo(() => P.filter((p) => p[13] === L).slice().sort((a, b) => b[5] - a[5]), []);
  const hot = P.filter((p) => p[15] === 0 || p[15] === 1 || p[15] === 2).length;
  const falling = P.filter((p) => p[15] === 4).length;
  const catTot = CATS.reduce((s, c) => s + c.gmv, 0);
  const catList = useMemo(() => L1.filter((_, i) => P.some((p) => p[4] === i)), []);
  const vCreators = useMemo(() => Array.from(new Set(V.map((v) => v[1]))).sort(), []);
  const vMonths = useMemo(() => Array.from(new Set(V.map((v) => v[5]))).sort((a, b) => b - a).map((i) => MS[i]), []);
  const vCover = V.reduce((s, v) => s + v[3], 0);
  const gmvAll = MON.reduce((s, m) => s + m.gmv, 0);
  const edTot = EDS.reduce((s, e) => s + e.gmv, 0);
  const edKeys = useMemo(() => Object.keys(EDM).sort((a, b) => EDM[b].reduce((s, x) => s + x, 0) - EDM[a].reduce((s, x) => s + x, 0)), []);
  const ccList = useMemo(() => CC.filter((_, i) => P.some((p) => p[19] === i)), []);
  const lastN = Math.min(8, NM);
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) + "%" : "—");

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    const rows = P.filter((p) =>
      (lc === ALL || LC[p[15]] === lc) &&
      (cat === ALL || (p[4] >= 0 && L1[p[4]] === cat)) &&
      (ed === ALL || (ed === "未匹配编导" ? p[17] < 0 : p[17] >= 0 && ED[p[17]] === ed)) &&
      (cc === ALL || (cc === "未匹配" ? p[19] < 0 : p[19] >= 0 && CC[p[19]] === cc)) &&
      (pc === ALL || (pc === "未匹配" ? p[16] < 0 : p[16] >= 0 && CT[p[16]] === pc)) &&
      (dk === ALL || (dk === "对接过的商品" ? p[20] !== null : p[20] === null)) &&
      (sc === "全部（含沉寂）" || (sc === "最新月有出单" && p[5] > 0) || (sc === "近两月有出单" && (p[5] > 0 || p[6] > 0))) &&
      (k === "" || p[1].toLowerCase().includes(k) || (p[2] || "").toLowerCase().includes(k) || (p[3] || "").toLowerCase().includes(k) || p[0].includes(k)));
    const key = (p: PT) => sortBy === "上月GMV" ? p[6] : sortBy === "累计GMV" ? p[8] : sortBy === "环比" ? (p[7] === null ? -1 : p[7]) : sortBy === "累计件数" ? p[9] : sortBy === "累计视频数" ? p[10] : p[5];
    return rows.slice().sort((a, b) => key(b) - key(a));
  }, [q, lc, cat, ed, sc, sortBy, cc, pc, dk]);

  const vids = useMemo(() => {
    const k = vq.trim().toLowerCase();
    const rows = V.filter((v) =>
      (vcr === ALL || v[1] === vcr) &&
      (ved === ALL || (ved === "未匹配编导" ? v[12] < 0 : v[12] >= 0 && ED[v[12]] === ved)) &&
      (vm === ALL || MS[v[5]] === vm) &&
      (vnew === ALL || (vnew === "最新月新发" && v[11] === 1) || (vnew === "最新月存量复用" && v[11] === 0)) &&
      (k === "" || v[2].toLowerCase().includes(k) || v[13].toLowerCase().includes(k) || v[0].includes(k)));
    const gk = (v: VT) => (v[7] && v[7] > 0 ? (v[6] / v[7]) * 1000 : -1);
    const key = (v: VT) => vsort === "该月GMV" ? v[6] : vsort === "播放" ? (v[7] === null ? -1 : v[7]) : vsort === "点赞" ? (v[8] === null ? -1 : v[8]) : vsort === "千播GMV" ? gk(v) : vsort === "出单月数" ? v[4] : v[3];
    return rows.slice().sort((a, b) => key(b) - key(a));
  }, [vq, vcr, ved, vm, vnew, vsort]);

  const shops = useMemo(() => {
    const k = sq.trim().toLowerCase();
    const rows = S.filter((s) => (str === ALL || TG[s[9]] === str) && (k === "" || s[0].toLowerCase().includes(k)));
    const key = (s: ST) => ssort === "上月GMV" ? s[2] : ssort === "累计GMV" ? s[4] : ssort === "环比" ? (s[3] === null ? -1 : s[3]) : ssort === "累计件数" ? s[5] : s[1];
    return rows.slice().sort((a, b) => key(b) - key(a));
  }, [sq, str, ssort]);

  const creators = useMemo(() => {
    const key = (c: CR) => csort === "上月GMV" ? c[3] : csort === "累计GMV" ? c[5] : csort === "环比" ? (c[4] === null ? -1 : c[4]) : csort === "视频数" ? c[8] : c[2];
    return C.slice().sort((a, b) => key(b) - key(a));
  }, [csort]);

  const resetP = () => setLimP(50);
  const resetV = () => setLimV(50);
  const resetS = () => setLimS(30);

  return (
    <Page
      title="选品数据中台（公司数据）"
      summary={"TikTok Shop 美区 · 飞书「gmv统计表」· " + MS[0] + " 至 " + LM + "：按商品、视频、店铺、达人、编导汇总 GMV，叠加按月环比算出的生命周期标签，以及佣金与视频盈亏。"}
      width="wide"
      lang="zh-Hans"
      sources={["飞书多维表格「gmv统计表」里的 " + NM + " 张月度表（" + MS[0] + "–" + LM + "），每行 = 一条视频 × 商品；中文名、产品类别、负责编导、中文类目按 PID 关联同库「商品库同步」，对接商品来自「对接商家」", "拉取与生成脚本 /workspace/biz-hub/pull_v2.py、build_v2.py（只读），标签规则见本页底部"]}
    >
      <Callout lead="数据范围与限制">
        {"数据来自「gmv统计表」里的 " + NM + " 张月度表（新增了 " + LM + "），每月一张，每行是一条「达人 × 视频 × 商品」的当月带货记录，一共 " + nf(Object.values(STAT).reduce((s, x) => s + x.used, 0)) + " 行。每张表顶部的「Summary」汇总行已剔除，只用来核对：剔除后 " + NM + " 个月的 GMV 和汇总行逐月一致。中文名、产品类别、负责编导现在统一按 PID 去同库「商品库同步」查，所有月份都有（不再只有 2026年10月），" + LM + " 有编导的 GMV 占 " + pct(mon.edg, mon.gmv) + "；新发 / 存量按视频发布时间是否在当月自算。2025年8月–2026年1月是旧导出格式，没有店铺、类目、播放、点赞、订单和佣金。视频榜只嵌入累计 GMV 前 1000 条（共 " + nf(NVIDS) + " 个视频，覆盖 " + Math.round((vCover / gmvAll) * 100) + "% 的 GMV）；商品、店铺、达人是全量。"}
      </Callout>

      <Metrics
        metrics={[
          { value: usd(mon.gmv), label: LM + " GMV", detail: vs(mon.gmv, monP.gmv) + "（上月 " + usd(monP.gmv) + "）" },
          { value: nf(mon.items), label: "销量（件）", detail: vs(mon.items, monP.items) + "（上月 " + nf(monP.items) + "）" },
          { value: nf(mon.pids), label: "出单商品", detail: "上月 " + nf(monP.pids) + " · 累计出过单 " + nf(NP) },
          { value: nf(mon.vids), label: "出单视频", detail: "上月 " + nf(monP.vids) + " · 累计 " + nf(NVIDS) },
          { value: nf(mon.crs), label: "出单达人账号", detail: "上月 " + nf(monP.crs) },
          { value: nf(hot), label: "爆卖 + 起量 + 新品", detail: "在掉量 " + nf(falling) + " 个商品" },
          { value: pct(mon.newg, mon.gmv), label: "当月新发视频 GMV 占比", detail: usd(mon.newg) + " · " + nf(mon.newv) + " 个新发视频出单（上月 " + pct(monP.newg, monP.gmv) + "）" },
        ]}
      />

      <Section heading="月度趋势" caption={"GMV 是视频带货归因 GMV（Affiliate GMV），团队全部达人合计。最高月：" + MON.reduce((p, m) => (m.gmv > p.gmv ? m : p), MON[0]).m}>
        <Grid columns={2}>
          <LineChart points={MON.map((m) => ({ label: sh(m.m), value: m.gmv }))} ceiling={Math.ceil(Math.max(...MON.map((m) => m.gmv)) / 100000) * 100000} format={(v: number) => "$" + nf(v / 1000) + "k"} labels={["月度 GMV"]} />
          <Columns points={MON.map((m) => ({ label: sh(m.m), value: m.items, display: nf(m.items) }))} emphasis={L} />
          <Columns points={MON.map((m) => ({ label: sh(m.m), value: m.vids, display: nf(m.vids) }))} emphasis={L} />
          <Columns points={MON.map((m) => ({ label: sh(m.m), value: m.pids, display: nf(m.pids) }))} emphasis={L} />
        </Grid>
        <Text>上排：月度 GMV、月度销量（件）；下排：出单视频数、出单商品数（当月 GMV 大于 0 的去重数）。</Text>
        <Table
          columns={["月份", "GMV（环比）", "销量（件）", "订单", "预估佣金", "实际佣金", "出单商品", "出单视频", "出单达人", "新发GMV占比", "有编导GMV占比", "数据行数"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={MON.slice().reverse().map((m, j) => { const i = NM - 1 - j; return [m.m, usd(m.gmv) + (i > 0 ? "（" + sgn(m.gmv / MON[i - 1].gmv - 1) + "）" : ""), nf(m.items), m.orders === null ? "—" : nf(m.orders), m.est === null ? "—" : usd(m.est), m.act === null ? "—" : usd(m.act), nf(m.pids), nf(m.vids), nf(m.crs), pct(m.newg, m.gmv), pct(m.edg, m.gmv), nf(m.lines)]; })}
        />
      </Section>

      <Section heading="一眼看分布" caption={"按 " + nf(NP) + " 个累计出过单的商品计算；生命周期看 " + LM + " 对 " + PM + " 的 GMV 环比"}>
        <Grid columns={2}>
          <Bars bars={lcCount.map((x) => ({ label: x.label, value: x.value, display: nf(x.value) + " 个" }))} emphasis="none" />
          <Bars bars={CATS.slice(0, 8).map((c) => ({ label: c.n, value: c.gmv, display: usd(c.gmv), meta: Math.round((c.gmv / catTot) * 100) + "% · " + c.np + " 个商品" }))} emphasis="none" />
        </Grid>
        <Text>{"左：生命周期分布（另有 " + nf(dormant) + " 个沉寂商品：" + PM + " 和 " + LM + " 都没出单，没画进去）；右：" + LM + " 各一级类目 GMV 前 8。下面是 " + LM + " 增长最快的商品，只看当月 GMV ≥ $1,000 的，避免小基数放大环比。"}</Text>
        <Bars bars={topGrowth.map((p) => ({ label: pname(p), value: p[7] as number, display: gx(p[7]) + " · " + usd(p[5]), meta: p[3] || "" }))} emphasis="none" />
        <Grid columns={2}>
          <Bars bars={topNow.map((p) => ({ label: pname(p), value: p[5], display: usd(p[5]), meta: p[3] || "" }))} />
          <Bars bars={topAll.map((p) => ({ label: pname(p), value: p[8], display: usd(p[8]), meta: p[3] || "" }))} />
        </Grid>
        <Text>{"左：" + LM + " GMV 前 10 商品；右：累计 GMV 前 10 商品（" + MS[0] + " 起）。"}</Text>
        <Grid columns={2}>
          <Bars bars={CCATS.slice(0, 8).map((c) => ({ label: c.n, value: c.gmv, display: usd(c.gmv), meta: pct(c.gmv, mon.gmv) + " · " + c.np + " 个商品" }))} emphasis="none" />
          <Bars bars={PCATS.slice(0, 8).map((c) => ({ label: c.n, value: c.gmv, display: usd(c.gmv), meta: pct(c.gmv, mon.gmv) + " · " + c.np + " 个商品" }))} emphasis="none" />
        </Grid>
        <Text>{"左：" + LM + " 按商品库「类目」（中文）汇总的 GMV；右：按商品库「产品类别」（测试等级、长期款、补量等）汇总。「未匹配」= 商品库里没有这个 PID 或这一列没填。"}</Text>
      </Section>

      <Section heading="商品榜" caption="可搜索、筛选、排序；环比 = 最新月 GMV ÷ 上月 GMV">
        <Grid columns={3} plain>
          <Input label="搜索" value={q} onChange={(v: string) => { setQ(v); resetP(); }} placeholder="商品名、店铺名或 PID" />
          <Select label="生命周期" options={[ALL, ...LC]} value={lc} onChange={(v: string) => { setLc(v); resetP(); }} />
          <Select label="一级类目" options={[ALL, ...catList]} value={cat} onChange={(v: string) => { setCat(v); resetP(); }} />
          <Select label="负责编导" options={[ALL, ...ED, "未匹配编导"]} value={ed} onChange={(v: string) => { setEd(v); resetP(); }} />
          <Select label="中文类目" options={[ALL, ...ccList, "未匹配"]} value={cc} onChange={(v: string) => { setCc(v); resetP(); }} />
          <Select label="产品类别" options={[ALL, ...CT, "未匹配"]} value={pc} onChange={(v: string) => { setPc(v); resetP(); }} />
          <Select label="对接商家" options={[ALL, "对接过的商品", "非对接商品"]} value={dk} onChange={(v: string) => { setDk(v); resetP(); }} />
          <Select label="范围" options={["最新月有出单", "近两月有出单", "全部（含沉寂）"]} value={sc} onChange={(v: string) => { setSc(v); resetP(); }} />
          <Select label="排序" options={["最新月GMV", "上月GMV", "累计GMV", "环比", "累计件数", "累计视频数"]} value={sortBy} onChange={(v: string) => { setSortBy(v); resetP(); }} />
        </Grid>
        <Text>{"命中 " + nf(filtered.length) + " 个商品。"}</Text>
        <Table
          columns={["商品", "店铺", "类目", "中文类目", "最新月GMV", "上月GMV", "环比", "累计GMV", "累计件数", "视频数", "达人数", "出单月数", "首次出单", "生命周期", "产品类别", "编导", "对接月份"]}
          align={["start", "start", "start", "start", "end", "end", "end", "end", "end", "end", "end", "end", "start", "start", "start", "start", "start"]}
          emphasis={0}
          rows={filtered.slice(0, limP).map((p) => [pname(p), p[3] || "—", p[4] >= 0 ? L1[p[4]] : "—", p[19] >= 0 ? CC[p[19]] : "—", usd(p[5]), usd(p[6]), gx(p[7]), usd(p[8]), nf(p[9]), nf(p[10]), String(p[11]), String(p[12]), mlab(p[13]), lcCell(p[15]), p[16] >= 0 ? CT[p[16]] : "—", p[17] >= 0 ? ED[p[17]] : "—", p[20] || "—"])}
        />
        <MoreButton shown={Math.min(limP, filtered.length)} total={filtered.length} onMore={() => setLimP(limP + 50)} />
      </Section>

      <Section heading="新品榜" caption={"首次出单就在 " + LM + " 的商品，共 " + nf(newRows.length) + " 个，按当月 GMV 排序（2025年8月之前就在卖的商品，数据里看不出，不会被当成新品）"}>
        <Table
          columns={["商品", "店铺", "类目", "中文类目", "当月GMV", "当月件数", "视频数", "达人数", "产品类别", "编导"]}
          align={["start", "start", "start", "start", "end", "end", "end", "end", "start", "start"]}
          emphasis={0}
          rows={newRows.slice(0, limN).map((p) => [pname(p), p[3] || "—", p[4] >= 0 ? L1[p[4]] : "—", p[19] >= 0 ? CC[p[19]] : "—", usd(p[5]), nf(p[9]), nf(p[10]), String(p[11]), p[16] >= 0 ? CT[p[16]] : "—", p[17] >= 0 ? ED[p[17]] : "—"])}
        />
        <MoreButton shown={Math.min(limN, newRows.length)} total={newRows.length} onMore={() => setLimN(limN + 50)} />
      </Section>

      <Section heading="爆款视频榜" caption={"累计 GMV 前 1000 个视频（共 " + nf(NVIDS) + " 个）；播放、点赞、RPM 取该视频最近出单月的记录，2026年2月之前的视频没有这几项"}>
        <Grid columns={3} plain>
          <Input label="搜索" value={vq} onChange={(v: string) => { setVq(v); resetV(); }} placeholder="商品名、标题或视频 ID" />
          <Select label="达人" options={[ALL, ...vCreators]} value={vcr} onChange={(v: string) => { setVcr(v); resetV(); }} />
          <Select label="负责编导" options={[ALL, ...ED, "未匹配编导"]} value={ved} onChange={(v: string) => { setVed(v); resetV(); }} />
          <Select label="最近出单月" options={[ALL, ...vMonths]} value={vm} onChange={(v: string) => { setVm(v); resetV(); }} />
          <Select label={LM + " 新发 / 存量"} options={[ALL, "最新月新发", "最新月存量复用"]} value={vnew} onChange={(v: string) => { setVnew(v); resetV(); }} />
          <Select label="排序" options={["累计GMV", "该月GMV", "播放", "点赞", "千播GMV", "出单月数"]} value={vsort} onChange={(v: string) => { setVsort(v); resetV(); }} />
        </Grid>
        <Text>{"命中 " + nf(vids.length) + " 个视频。千播GMV = 该月 GMV ÷ 播放 × 1000（自算）；" + LM + "新发 = 视频发布时间就在 " + LM + "（按发布时间自算，和 2026年10月表里原有的「是否当月新发」逐行核对一致）。"}</Text>
        <Table
          columns={["达人", "商品", "累计GMV", "出单月数", "最近出单月", "该月GMV", "播放", "点赞", "千播GMV", "RPM(表内)", "发布", LM + "新发", "编导", "链接"]}
          align={["start", "start", "end", "end", "start", "end", "end", "end", "end", "end", "start", "start", "start", "start"]}
          emphasis={1}
          rows={vids.slice(0, limV).map((v) => [
            "@" + v[1], v[2], usd(v[3]), String(v[4]), MS[v[5]], usd(v[6]), wan(v[7]), wan(v[8]),
            v[7] && v[7] > 0 ? "$" + ((v[6] / v[7]) * 1000).toFixed(1) : "—",
            v[9] === null ? "—" : "$" + v[9].toFixed(2), v[10] || "—", v[11] === 1 ? "新发" : v[11] === 0 ? "存量" : "—", v[12] >= 0 ? ED[v[12]] : "—",
            <a key={v[0]} href={"https://www.tiktok.com/@" + v[1] + "/video/" + v[0]} target="_blank" rel="noreferrer">打开</a>,
          ])}
        />
        <MoreButton shown={Math.min(limV, vids.length)} total={vids.length} onMore={() => setLimV(limV + 50)} />
      </Section>

      <Section heading="店铺榜" caption={"店铺信息只有 2026年2月起的表里才有，共 " + nf(S.length) + " 家；趋势 = " + LM + " GMV ÷ " + PM + " GMV（≥1.3 上升，≤0.7 下滑，两个月都没出单是沉寂）"}>
        <Grid columns={3} plain>
          <Input label="搜索" value={sq} onChange={(v: string) => { setSq(v); resetS(); }} placeholder="店铺名" />
          <Select label="趋势" options={[ALL, ...TG]} value={str} onChange={(v: string) => { setStr(v); resetS(); }} />
          <Select label="排序" options={["最新月GMV", "上月GMV", "累计GMV", "环比", "累计件数"]} value={ssort} onChange={(v: string) => { setSsort(v); resetS(); }} />
        </Grid>
        <Text>{"命中 " + nf(shops.length) + " 家店铺。"}</Text>
        <Table
          columns={["店铺", "最新月GMV", "上月GMV", "环比", "累计GMV", "累计件数", "最新月出单商品", "累计出单商品", "视频数", "趋势"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end", "end", "start"]}
          emphasis={0}
          rows={shops.slice(0, limS).map((s) => [s[0], usd(s[1]), usd(s[2]), gx(s[3]), usd(s[4]), nf(s[5]), String(s[6]), String(s[7]), nf(s[8]), s[9] === 0 ? { text: TG[0], tone: "success" as const } : s[9] === 2 ? { text: TG[2], tone: "warning" as const } : TG[s[9]]])}
        />
        <MoreButton shown={Math.min(limS, shops.length)} total={shops.length} onMore={() => setLimS(limS + 50)} />
      </Section>

      <Section heading="达人榜" caption={"团队 " + nf(C.length) + " 个达人账号（含小号），按所选指标排序；粉丝数取表里最近一次记录"}>
        <Grid columns={3} plain>
          <Select label="排序" options={["最新月GMV", "上月GMV", "累计GMV", "环比", "视频数"]} value={csort} onChange={(v: string) => setCsort(v)} />
        </Grid>
        <Bars bars={creators.slice(0, 10).map((c) => ({ label: c[0], value: csort === "累计GMV" ? c[5] : csort === "上月GMV" ? c[3] : csort === "视频数" ? c[8] : csort === "环比" ? (c[4] === null ? 0 : c[4]) : c[2], display: csort === "视频数" ? nf(c[8]) : csort === "环比" ? gx(c[4]) : usd(csort === "累计GMV" ? c[5] : csort === "上月GMV" ? c[3] : c[2]), meta: "粉丝 " + (c[9] === null ? "—" : wan(c[9])) }))} emphasis="none" />
        <Table
          columns={["达人", "最新月GMV", "上月GMV", "环比", "累计GMV", "累计件数", "商品数", "视频数", "粉丝数", "出单月数"]}
          align={["start", "end", "end", "end", "end", "end", "end", "end", "end", "end"]}
          emphasis={0}
          rows={creators.map((c) => ["@" + c[0], usd(c[2]), usd(c[3]), gx(c[4]), usd(c[5]), nf(c[6]), nf(c[7]), nf(c[8]), c[9] === null ? "—" : nf(c[9]), String(c[10])])}
        />
      </Section>

      <Section heading="编导与新发视频" caption={"负责编导按 PID 从「商品库同步」关联（编导按商品分配，不是按视频），现在每个月都能看；新发 / 存量按视频发布时间是否在当月自算"}>
        <Grid columns={2}>
          <Bars bars={EDS.map((e) => ({ label: e.n, value: e.gmv, display: usd(e.gmv), meta: Math.round((e.gmv / edTot) * 100) + "% · " + (e.gp > 0 ? "较上月 " + sgn(e.gmv / e.gp - 1) : "上月无") + " · " + nf(e.nv) + " 个出单视频 · " + e.np + " 个商品" }))} emphasis="none" />
          <Bars bars={NFS.map((e) => ({ label: e.n, value: e.gmv, display: usd(e.gmv), meta: Math.round((e.gmv / edTot) * 100) + "% · " + nf(e.nv) + " 个出单视频" }))} emphasis="none" />
        </Grid>
        <Text>{"左：" + LM + " 按负责编导汇总 GMV 和较上月变化（「未匹配编导」= 商品库里没有这个 PID 或没填编导）；右：" + LM + " 当月新发视频和存量复用视频各贡献多少 GMV。"}</Text>
        <Grid columns={2}>
          <ColumnSeries labels={MS.slice(-lastN).map(sh)} series={edKeys.map((k) => ({ name: k, values: EDM[k].slice(-lastN) }))} stacked format={(v: number) => "$" + nf(v / 1000) + "k"} />
          <ColumnSeries labels={MON.slice(-lastN).map((m) => sh(m.m))} series={[{ name: "当月新发", values: MON.slice(-lastN).map((m) => Math.round(m.newg)) }, { name: "存量复用", values: MON.slice(-lastN).map((m) => Math.round(m.gmv - m.newg)) }]} stacked format={(v: number) => "$" + nf(v / 1000) + "k"} />
        </Grid>
        <Text>{"左：近 " + lastN + " 个月各编导的 GMV；右：近 " + lastN + " 个月新发视频与存量复用视频的 GMV。早期月份「未匹配编导」偏多，是因为那时卖的很多商品没录进商品库。"}</Text>
        <Table
          columns={["编导", ...MS.slice(-6).map(sh), "累计GMV", LM + "新发GMV"]}
          align={["start", ...MS.slice(-6).map(() => "end" as const), "end", "end"]}
          emphasis={0}
          rows={edKeys.map((k) => { const e = EDS.find((x) => x.n === k); return [k, ...EDM[k].slice(-6).map((x) => usd(x)), usd(EDM[k].reduce((s, x) => s + x, 0)), e ? usd(e.newg) : "—"]; })}
        />
      </Section>

      <BdSection />
      <CommissionSection />

      <Section heading="标签规则" caption="规则写在 /workspace/biz-hub/build_company_data.py 顶部的 CFG，改阈值后重跑即可">
        <Rows
          rows={[
            { title: "环比", detail: "最新月 GMV ÷ 上月 GMV（" + LM + " ÷ " + PM + "）。上月为 0 时不算环比。" },
            { title: "沉寂", detail: "最新月和上月 GMV 都是 0。" },
            { title: "在掉量", detail: "最新月 GMV 为 0 而上月有出单，或环比 ≤ 0.7。" },
            { title: "新品", detail: "首次出单的月份就是最新月（数据从 2025年8月开始，更早就在卖的商品识别不出来）。" },
            { title: "回归", detail: "上月没出单、最新月出单，且之前出过单。" },
            { title: "爆卖中", detail: "最新月 GMV ≥ $5,000 且环比 ≥ 1.2。" },
            { title: "起量中", detail: "最新月 GMV ≥ $500 且环比 ≥ 1.3（不满足爆卖中）。" },
            { title: "平稳", detail: "以上都不满足。" },
            { title: "店铺趋势", detail: "按最新月 ÷ 上月 GMV：≥ 1.3 上升，≤ 0.7 下滑，两个月都为 0 是沉寂，其余平稳。" },
          ]}
        />
      </Section>

      <Section heading="口径说明">
        <Rows
          rows={[
            { title: "GMV", detail: "旧格式月份用「Affiliate GMV」，新格式月份用「Affiliate video-attributed GMV」，都是视频带货归因 GMV；每月把所有行相加。" },
            { title: "销量与订单", detail: "销量 = Items sold / Creator-attributed items sold；订单（Creator video-attributed orders）只有 2026年2月起才有。" },
            { title: "佣金", detail: "预估佣金、实际佣金只有 2026年2月起才有；实际佣金是结算后的数，最新月可能还没结完（" + LM + " 实际 " + usd(mon.act || 0) + "，预估 " + usd(mon.est || 0) + "）。" },
            { title: "出单商品 / 视频 / 达人", detail: "当月 GMV 大于 0 的 PID / 视频 ID / 达人账号的去重数。" },
            { title: "视频去重权重", detail: "只有 2026年10月的表里有这一列（等于 1 ÷ 同一视频、同一商品的重复行数）。没有用它乘 GMV，因为各月 GMV 直接相加就和汇总行一致；视频数按视频 ID 自己去重。" },
            { title: "中文名、产品类别、编导、中文类目", detail: "按 PID 去「商品库同步」（" + nf(COV.lib_pids) + " 个 PID）查，同一 PID 有两条时取填得更全的。2026年10月表里原来的查找列不再使用，" + LM + " 的表也没有这几列，统一用商品库，口径一致。" },
            { title: "佣金率口径", detail: "「商品库同步」的「产品佣金」= 谈后佣金率，「广告佣金」= 谈后广告佣金率（已和团队确认），页面默认用它们算期望佣金；前台佣金、前台广告佣金库里没有，在页面「四种佣金率」里手填。" },
            { title: "对接商家", detail: "「对接商家」表 " + nf(DOCK.rows) + " 行、" + nf(DOCK.pids) + " 个不同 PID，其中 " + nf(DOCK.sold) + " 个在月度表里出过单，累计 GMV " + usd(DOCK.tot) + "，" + LM + " " + usd(DOCK.gl) + "。约 120 行没填对接月份。" },
            { title: "累计", detail: "累计 GMV、累计件数 = " + MS[0] + " 到 " + LM + " 共 " + NM + " 个月相加。" },
          ]}
        />
      </Section>

      <Section heading="数据问题（已发现）">
        <Rows
          rows={[
            { title: "汇总行与空行", detail: NM + " 张表里 " + (NM - 1) + " 张顶部有一行 Date = Summary 的汇总行，2025年12月那张没有；2025年8月表里另有 1 条空行（没有商品和视频 ID）。这些都没计入。" },
            { title: "旧格式月份字段少", detail: "2025年8月–2026年1月没有店铺、类目、播放、点赞、订单、佣金。这 6 个月的商品只有 GMV 和销量，店铺榜、类目分布、佣金都不含这段时间。" },
            { title: "中文名、产品类别、编导仍有缺口", detail: "按商品库关联后，全部 " + NM + " 个月里有中文名的 GMV 占 " + pct(COV.cn_gmv, COV.gall) + "，有产品类别的占 " + pct(COV.cat_gmv, COV.gall) + "，有编导的占 " + pct(COV.ed_gmv, COV.gall) + "；" + LM + " 有编导的占 " + pct(mon.edg, mon.gmv) + "、有中文名的占 " + pct(mon.cng, mon.gmv) + "。缺口主要在 2025 年的老商品（没录进商品库），没匹配到的显示「—」或「未匹配编导」。" },
            { title: "同视频同商品有重复行", detail: "2026年2月起有些月份同一个视频ID + 商品出现多行，各行 GMV、播放不同（合计约 126 组）。GMV 全部相加；视频的播放和点赞取这些行里的最大值。" },
            { title: "RPM 口径不一致", detail: "旧格式表的 RPM 是 $10 上下，新格式表的「Video product RPM」只有几美分，口径不同，所以视频榜只展示 2026年2月起的 RPM，并另外自算了千播 GMV。" },
            { title: "「月度经营库」只到 2026年10月", detail: "同库的「月度经营库」（按账号的月度 GMV、成本、利润）最新只到 2026年10月，还没有 " + LM + "；而且 2026年10月那里团队 GMV 是 $275,744，本页是 $414,923，对不上，所以本页没有用它。" },
            { title: "与汇总类表只近似一致", detail: "同一文件夹里「2025年8月-2026年1月」「Custom report」是按商品导出的报表，GMV 分别是 $1,303,983 和 $1,309,830，窗口从 2025年8月9–13日开始；「2025年8月-26年总」按行合计 $1,334,182。六个月的月度表合计 $1,322,798，相差约 1%，口径和时间窗不同，没有强行对齐。" },
            { title: "沉寂商品占多数", detail: nf(dormant) + " 个商品（" + Math.round((dormant / NP) * 100) + "%）在最近两个月都没出单，默认筛选「最新月有出单」，在商品榜把「范围」改成「全部（含沉寂）」可以看到。" },
            { title: "类目名偶尔写法不同", detail: "「Books, Magazines & Audio」和「Books,Magazines & Audio」在不同月份写法不一致，没有合并。" },
          ]}
        />
      </Section>
    </Page>
  );
}
