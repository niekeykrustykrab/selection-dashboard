import { createRoot } from "react-dom/client";
import { hydrate } from "./store";
import type { DataFile } from "./types";
import "./styles.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("missing #root");

async function boot() {
  const res = await fetch(import.meta.env.BASE_URL + "data.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("data.json HTTP " + res.status);
  const data = (await res.json()) as DataFile;
  if (!data.MS?.length || !data.P?.length || !data.MON?.length) {
    throw new Error("data.json 缺少 MS / MON / P");
  }
  hydrate(data);
  const { default: App } = await import("./App");
  createRoot(rootEl!).render(<App />);
}

boot().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  rootEl.innerHTML = `<p class="boot">数据没有加载成功：${msg.replace(/[<>&]/g, "")}。请确认站点根目录有 data.json。</p>`;
});
