import type { DataFile } from "./types";

export let MS: DataFile["MS"] = [];
export let LC: DataFile["LC"] = [];
export let L1: DataFile["L1"] = [];
export let CT: DataFile["CT"] = [];
export let ED: DataFile["ED"] = [];
export let CC: DataFile["CC"] = [];
export let MON: DataFile["MON"] = [];
export let STAT: DataFile["STAT"] = {};
export let NVIDS = 0;
export let EDS: DataFile["EDS"] = [];
export let EDM: DataFile["EDM"] = {};
export let NFS: DataFile["NFS"] = [];
export let CATS: DataFile["CATS"] = [];
export let CCATS: DataFile["CCATS"] = [];
export let PCATS: DataFile["PCATS"] = [];
export let DOCK: DataFile["DOCK"] = { rows: 0, pids: 0, sold: 0, gl: 0, tot: 0 };
export let COV: DataFile["COV"] = { lib_pids: 0, cn_gmv: 0, ed_gmv: 0, cat_gmv: 0, cn_p: 0, ed_p: 0, gall: 0 };
export let P: DataFile["P"] = [];
export let V: DataFile["V"] = [];
export let S: DataFile["S"] = [];
export let C: DataFile["C"] = [];
export let CMS: DataFile["CMS"] = [];
export let CRN: DataFile["CRN"] = [];
export let PMT: DataFile["PMT"] = [];
export let VD: DataFile["VD"] = [];
export let ZS: DataFile["ZS"] = [];
export let CMT: DataFile["CMT"] = [];
export let CRS: DataFile["CRS"] = [];
export let RT: DataFile["RT"] = [];
export let OPSX: DataFile["OPSX"] = {
  months: {},
  cost_nonempty: {},
  accounts: 0,
  matched: 0,
  creators: 0,
  unmatched_creators: [],
  unmatched_accounts: [],
};
export let FULL: DataFile["FULL"] = { n: 0, sold: 0, zero: 0, g: 0, e: 0, a: 0, be_e: 0, be_a: 0 };
export let RATECOV: DataFile["RATECOV"] = { lib_rates: 0, lib_prod: 0, lib_ad: 0, bad: [] };
export let BDS: DataFile["BDS"] = [];
export let BDR: DataFile["BDR"] = [];
export let BDCOV: DataFile["BDCOV"] = { all: { n: 0, gmv: 0 }, post_std: { n: 0, gmv: 0 }, pre_std: { n: 0, gmv: 0 }, both_std: { n: 0, gmv: 0 }, both_ad: { n: 0, gmv: 0 }, pre_only: { n: 0, gmv: 0 }, src: {}, bd_manual: 0 };
export let MANUAL: DataFile["MANUAL"] = [];
export let MANMAP: DataFile["MANMAP"] = {};

export function hydrate(raw: DataFile) {
  MS = raw.MS;
  LC = raw.LC;
  L1 = raw.L1;
  CT = raw.CT;
  ED = raw.ED;
  CC = raw.CC;
  MON = raw.MON;
  STAT = raw.STAT;
  NVIDS = raw.NVIDS;
  EDS = raw.EDS;
  EDM = raw.EDM;
  NFS = raw.NFS;
  CATS = raw.CATS;
  CCATS = raw.CCATS;
  PCATS = raw.PCATS;
  DOCK = raw.DOCK;
  COV = raw.COV;
  P = raw.P;
  V = raw.V;
  S = raw.S;
  C = raw.C;
  CMS = raw.CMS;
  CRN = raw.CRN;
  PMT = raw.PMT;
  VD = raw.VD;
  ZS = raw.ZS;
  CMT = raw.CMT;
  CRS = raw.CRS;
  RT = raw.RT;
  OPSX = raw.OPSX;
  FULL = raw.FULL;
  RATECOV = raw.RATECOV;
  BDS = raw.BDS ?? [];
  BDR = raw.BDR ?? [];
  BDCOV = raw.BDCOV ?? BDCOV;
  MANUAL = raw.MANUAL;
  MANMAP = { ...raw.MANMAP };
  MANUAL.forEach((m) => {
    MANMAP[P[m[0]][0]] = [m[1], m[2], m[3]];
  });
}
