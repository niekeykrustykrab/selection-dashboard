# 选品数据中台（公司数据）

TikTok Shop 美区销售 / 佣金看板的独立网页版。页面文案、区块顺序、指标、图表、表格、筛选、排序、搜索、单条视频成本、敏感度表，以及四种佣金率的手填、`localStorage` 和 CSV 导入导出，都与原来的画布看板一致。数据不写在代码里，打开页面时从 `public/data.json` 读取。

任何人拿到链接都能打开，没有登录，也没有密码。响应头允许被飞书（以及任意站点）用 iframe 嵌入：只发送 `Content-Security-Policy: frame-ancestors *`，不发送 `X-Frame-Options`。

## 本地运行

```bash
npm install
npm run dev
```

开发服务器默认在 `http://127.0.0.1:5173/selection-dashboard/`（Vite `base` 是 `/selection-dashboard/`，和 GitHub Pages 子路径一致）。生产构建：

```bash
npm run build
npm start
```

`npm start` 用 `server.mjs` 托管 `dist/`，默认端口 `4173`（可用环境变量 `PORT` 改）。

## 每周只换数据

线上地址：<https://niekeykrustykrab.github.io/selection-dashboard/>

改这一个文件，不要改计算代码：

`public/data.json`

也可以从画布源文件重新生成后再提交：

```bash
python3 scripts/canvas_to_data.py path/to/canvas.tsx public/data.json
```

然后把 `public/data.json` 提交并推到 `main`。`.github/workflows/pages.yml` 会在推送到 `main` 时自动执行 `npm ci && npm run build`，用 `actions/upload-pages-artifact` 和 `actions/deploy-pages` 把 `dist` 部署到 GitHub Pages，不用手动发布。

构建时 Vite 会把 `public/data.json` 复制到站点的 `data.json`。页面运行时用 `fetch(import.meta.env.BASE_URL + "data.json")` 加载，`BASE_URL` 是 `/selection-dashboard/`，所以线上文件是 <https://niekeykrustykrab.github.io/selection-dashboard/data.json>。

浏览器里手填的四种佣金率存在本机 `localStorage` 键 `krusty-commission-rates-v1`，不在这个 JSON 里。换数据文件不会清掉它们。页面上的 CSV 代码块就是导出；「下载 CSV」下载的是同一段文本（带 UTF-8 BOM，方便 Excel）。导入格式与原来的看板相同：`PID,前台佣金,前台广告,谈后佣金,谈后广告`，多条之间用空格、换行或分号隔开，不要带表头。

`scripts/canvas_to_data.py` 按源文件里的 `const` 名字逐个取出右侧的 JSON，并执行与页面相同的 `MANUAL.forEach`，把 `MANMAP` 填好。下面的形状与这些常量一一对应，Python 也可以不经过画布文件、直接 `json.dump` 出同样的对象。

## `public/data.json` 的形状

顶层是一个对象，键必须齐全，名字与画布源文件里的常量相同，不要多加键。数字用 JSON 数字，缺失用 `null`。下标从 0 起，和源文件注释一致。

| 键 | 类型 | 含义 |
| --- | --- | --- |
| `MS` | `string[]` | 全部月份，从 `2025年8月` 到最新月，形如 `"2026年11月"` |
| `LC` | `string[]` | 生命周期标签，顺序固定：爆卖中、起量中、新品、平稳、在掉量、沉寂、回归 |
| `L1` | `string[]` | 一级类目英文名。商品用下标引用，写法不同的类目不要合并 |
| `CT` | `string[]` | 产品类别（A级测试品、长期/有爆过等） |
| `ED` | `string[]` | 负责编导姓名。下标 `-1` 表示未匹配 |
| `CC` | `string[]` | 中文类目 |
| `MON` | `object[]` | 每月一行，见下表 |
| `STAT` | `object` | 键是月份。值是 `{ raw, summary_rows, dropped_blank_id, used, gmv, summary_gmv }`。`summary_gmv` 可为 `null` |
| `NVIDS` | `number` | 视频总数（榜里只放累计 GMV 前 1000） |
| `EDS` | `object[]` | 最新月编导汇总：`{ n, gmv, gp, nv, np, newg, tot }`。`gp` 是上月 GMV，`nv` 出单视频，`np` 商品数，`newg` 新发 GMV，`tot` 累计 |
| `EDM` | `object` | 键是编导名（含 `"未匹配编导"`）。值是与 `MS` 等长的每月 GMV 数组 |
| `NFS` | `object[]` | 最新月新发/存量：`{ n, gmv, nv }` |
| `CATS` | `object[]` | 最新月一级类目：`{ n, gmv, np }`，按 GMV 从高到低 |
| `CCATS` | `object[]` | 最新月中文类目，同样 `{ n, gmv, np }` |
| `PCATS` | `object[]` | 最新月产品类别，同样 `{ n, gmv, np }` |
| `DOCK` | `object` | 对接商家：`{ rows, pids, sold, gl, tot }`。`gl` 是最新月 GMV，`tot` 是累计 GMV |
| `COV` | `object` | 商品库覆盖：`{ lib_pids, cn_gmv, ed_gmv, cat_gmv, cn_p, ed_p, gall }` |
| `P` | `array[]` | 商品，见下表。一个商品一行 |
| `V` | `array[]` | 累计 GMV 前 1000 个视频 |
| `S` | `array[]` | 店铺（只有 2026年2月起的表里有店铺） |
| `C` | `array[]` | 达人 |
| `CMS` | `string[]` | 有佣金的月份，从 `2026年2月` 起，是 `MS` 的后缀 |
| `CRN` | `string[]` | 完整周期里的达人账号，供视频/零出单行用下标引用 |
| `PMT` | `array[]` | 2026年2月起的商品×月佣金 |
| `VD` | `array[]` | 完整周期里有出单或有佣金的视频 |
| `ZS` | `array[]` | 零出单视频：`[达人下标, 按 CMS 各月条数]` |
| `CMT` | `object[]` | 月度佣金，与 `CMS` 对齐 |
| `CRS` | `array[]` | 达人完整周期汇总 |
| `RT` | `array[]` | 商品库佣金率：`[商品下标, 产品佣金%, 广告佣金%]`，百分数，缺的是 `null` |
| `OPSX` | `object` | 月度经营库核对。页面用到 `accounts` 和 `cost_nonempty` |
| `FULL` | `object` | 完整周期合计，见下表 |
| `RATECOV` | `object` | `{ lib_rates, lib_prod, lib_ad, bad }` |
| `MANUAL` | `array[]` | 飞书里手填、生成数据时回读的列。目前可为空数组 |
| `MANMAP` | `object` | 键是 PID。值是 `[前台佣金%, 前台广告佣金%, 单条视频成本]`，三项都可 `null`。页面加载时会再用 `MANUAL` 覆写一遍 |

### `MON[]` 每月

`m` 月份，`gmv`，`items` 件数，`orders`，`est` 预估佣金，`act` 实际佣金，`vids` 出单视频，`pids` 出单商品，`crs` 出单达人，`lines` 数据行数，`newg` 当月新发 GMV，`newv` 新发出单视频数，`edg` 有编导的 GMV，`cng` 有中文名的 GMV。`orders` / `est` / `act` 在 2026年2月之前为 `null`。

### `P[]` 商品（21 列）

| 下标 | 字段 |
| --- | --- |
| 0 | PID |
| 1 | 英文名 |
| 2 | 中文名，没有则 `null` |
| 3 | 店铺，没有则 `null` |
| 4 | `L1` 下标，没有则 `-1` |
| 5 | 最新月 GMV |
| 6 | 上月 GMV |
| 7 | 环比（最新月 ÷ 上月），上月为 0 则 `null` |
| 8 | 累计 GMV |
| 9 | 累计件数 |
| 10 | 累计视频数 |
| 11 | 达人数 |
| 12 | 出单月数 |
| 13 | 首次出单月，`MS` 下标；没有则 `null` |
| 14 | 最近出单月，`MS` 下标；没有则 `null` |
| 15 | 生命周期，`LC` 下标 |
| 16 | 产品类别，`CT` 下标，没有则 `-1` |
| 17 | 编导，`ED` 下标，没有则 `-1` |
| 18 | 最新月视频数 |
| 19 | 中文类目，`CC` 下标，没有则 `-1` |
| 20 | 对接月份字符串（如 `"2025.09"`、`"未填月份"`），非对接商品为 `null` |

### `V[]` 视频（14 列）

`[视频ID, 达人, 商品名, 累计GMV, 出单月数, 最近出单月idx, 该月GMV, 播放, 点赞, RPM, 发布日期, 最新月新发, 编导idx, 标题]`

播放、点赞、RPM 没有则为 `null`。最新月新发：`1` 新发，`0` 存量，`-1` 不是最新月。编导没有则为 `-1`。发布日期没有则 `""`。

### `S[]` 店铺（10 列）

`[店名, 最新月GMV, 上月GMV, 环比, 累计GMV, 累计件数, 最新月出单商品数, 累计出单商品数, 视频数, 趋势idx]`

趋势 idx：`0` 上升，`1` 平稳，`2` 下滑，`3` 沉寂。环比没有则为 `null`。

### `C[]` 达人（11 列）

`[达人, 各月GMV, 最新月GMV, 上月GMV, 环比, 累计GMV, 累计件数, 商品数, 视频数, 粉丝数, 出单月数]`

`各月GMV` 与 `MS` 等长。环比、粉丝数可为 `null`。

### `PMT[]` 商品×月

`[商品在 P 里的下标, 扁平月数组, 完整周期视频数, 其中出单视频数, 完整周期GMV, 完整周期预估佣金, 完整周期实际佣金]`

扁平月数组长度是 `CMS.length * 4`，每个月依次是 GMV、预估佣金、实际佣金、出单视频数。

### `VD[]` 完整周期视频

`[视频ID, CRN下标, P下标, 发布日, GMV, 预估佣金, 实际佣金]`。商品对不上时 `P` 下标为 `-1`。

### `CMT[]` 月度佣金

`{ m, gmv, est, act, sold, lines, posted, postedsold }`。`sold` 是出单视频数，`posted` 是当月发布视频数，`postedsold` 是其中出单的条数。

### `CRS[]` 达人完整周期

`[达人, 视频数, 出单视频数, GMV, 预估佣金, 实际佣金]`。视频数含零出单。

### `FULL`

`{ n, sold, zero, g, e, a, be_e, be_a }`。`n` 完整周期视频数，`sold` 出单，`zero` 零出单，`g` / `e` / `a` 是 GMV / 预估佣金 / 实际佣金合计。`be_e` 和 `be_a` 是按预估、按实际摊平后的单条保本成本。页面默认的单条视频成本是 `max(1, round(be_a))`。

### `OPSX`

`months` 的键是月份，值是 `{ gmv, net, netn }`。`cost_nonempty` 的键是成本列名，值是非空行数。另有 `accounts`、`matched`、`creators`、`unmatched_creators`、`unmatched_accounts`。

### `MANUAL[]`

`[商品在 P 里的下标, 前台佣金%, 前台广告佣金%, 单条视频成本]`，后三项可为 `null`。这是生成数据时从飞书回读的种子。页面上新的手填走 `localStorage`，不写回这个数组。

## 嵌进飞书

文档里：插入 → 网页（或「嵌入网页」），地址填：

<https://niekeykrustykrab.github.io/selection-dashboard/>

工作台网页应用：把应用首页设成同一个 URL。

GitHub Pages 不发送 `X-Frame-Options`，飞书 iframe 可以直接嵌这个地址。`server.mjs` 只是本地静态服务器，用来加 `Content-Security-Policy: frame-ancestors *`；Pages 上不需要它。`vite.config.ts`、`vercel.json`、`netlify.toml` 和 `public/_headers` 同样只服务本地或其它托管，不参与 Pages 部署。核对线上响应，确认没有 `X-Frame-Options`（也没有 `DENY` / `SAMEORIGIN`）：

```bash
curl -sI https://niekeykrustykrab.github.io/selection-dashboard/
```

飞书文档块和手机工作台的宽度差很多，筛选网格在窄屏会收成一列，表格可以横向滑动。
