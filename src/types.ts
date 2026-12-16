export type MR = {
  m: string;
  gmv: number;
  items: number;
  orders: number | null;
  est: number | null;
  act: number | null;
  vids: number;
  pids: number;
  crs: number;
  lines: number;
  newg: number;
  newv: number;
  edg: number;
  cng: number;
};

export type StatRow = {
  raw: number;
  summary_rows: number;
  dropped_blank_id: number;
  used: number;
  gmv: number;
  summary_gmv: number | null;
};

/** [PID, 英文名, 中文名, 店铺, 类目idx, 最新月GMV, 上月GMV, 环比, 累计GMV, 累计件数, 累计视频数, 达人数, 出单月数, 首次出单月idx, 最近出单月idx, 生命周期idx, 产品类别idx, 编导idx, 最新月视频数, 中文类目idx, 对接月份] */
export type PT = [
  string,
  string,
  string | null,
  string | null,
  number,
  number,
  number,
  number | null,
  number,
  number,
  number,
  number,
  number,
  number | null,
  number | null,
  number,
  number,
  number,
  number,
  number,
  string | null,
];

/** [视频ID, 达人, 商品, 累计GMV, 出单月数, 最近出单月idx, 该月GMV, 播放, 点赞, RPM, 发布日期, 最新月新发(1/0/-1), 编导idx, 标题] */
export type VT = [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number | null,
  number | null,
  number | null,
  string,
  number,
  number,
  string,
];

/** [店名, 最新月GMV, 上月GMV, 环比, 累计GMV, 累计件数, 最新月出单商品数, 累计出单商品数, 视频数, 趋势idx] */
export type ST = [string, number, number, number | null, number, number, number, number, number, number];

/** [达人, 各月GMV, 最新月GMV, 上月GMV, 环比, 累计GMV, 累计件数, 商品数, 视频数, 粉丝数, 出单月数] */
export type CR = [string, number[], number, number, number | null, number, number, number, number, number | null, number];

/** [商品在 P 里的下标, 每月[GMV,预估佣金,实际佣金,出单视频数]×K, 完整周期视频数, 其中出单视频数, 完整周期GMV, 完整周期预估佣金, 完整周期实际佣金] */
export type PMR = [number, number[], number, number, number, number, number];

/** [视频ID, 达人下标, 商品下标, 发布日, GMV, 预估佣金, 实际佣金] */
export type VDR = [string, number, number, string, number, number, number];

export type CMR = {
  m: string;
  gmv: number;
  est: number;
  act: number;
  sold: number;
  lines: number;
  posted: number;
  postedsold: number;
};

/** [PT下标, 谈前佣金%|null, 谈前广告佣金%|null, 谈后佣金%|null, 谈后广告佣金%|null, 谈前来源(-1无/0飞书手填/1选品表标准佣金/2建联记录公开佣金), BD下标(-1未归属), 各月GMV数组] */
export type BDRow = [number, number | null, number | null, number | null, number | null, number, number, number[]];
export type BDG = { n: number; gmv: number };
export type BDCovT = {
  all: BDG;
  post_std: BDG;
  pre_std: BDG;
  both_std: BDG;
  both_ad: BDG;
  pre_only: BDG;
  src: Record<string, number>;
  bd_manual: number;
};

export type NamedGmv = { n: string; gmv: number; np: number };
export type EditorRow = { n: string; gmv: number; gp: number; nv: number; np: number; newg: number; tot: number };
export type NewOld = { n: string; gmv: number; nv: number };

export type DataFile = {
  MS: string[];
  LC: string[];
  L1: string[];
  CT: string[];
  ED: string[];
  CC: string[];
  MON: MR[];
  STAT: Record<string, StatRow>;
  NVIDS: number;
  EDS: EditorRow[];
  EDM: Record<string, number[]>;
  NFS: NewOld[];
  CATS: NamedGmv[];
  CCATS: NamedGmv[];
  PCATS: NamedGmv[];
  DOCK: { rows: number; pids: number; sold: number; gl: number; tot: number };
  COV: { lib_pids: number; cn_gmv: number; ed_gmv: number; cat_gmv: number; cn_p: number; ed_p: number; gall: number };
  P: PT[];
  V: VT[];
  S: ST[];
  C: CR[];
  CMS: string[];
  CRN: string[];
  PMT: PMR[];
  VD: VDR[];
  ZS: [number, number[]][];
  CMT: CMR[];
  CRS: [string, number, number, number, number, number][];
  RT: [number, number | null, number | null][];
  OPSX: {
    months: Record<string, { gmv: number; net: number; netn: number }>;
    cost_nonempty: Record<string, number>;
    accounts: number;
    matched: number;
    creators: number;
    unmatched_creators: string[];
    unmatched_accounts: string[];
  };
  FULL: { n: number; sold: number; zero: number; g: number; e: number; a: number; be_e: number; be_a: number };
  RATECOV: { lib_rates: number; lib_prod: number; lib_ad: number; bad: unknown[] };
  BDS: string[];
  BDR: BDRow[];
  BDCOV: BDCovT;
  MANUAL: [number, number | null, number | null, number | null][];
  MANMAP: Record<string, [number | null, number | null, number | null]>;
};
