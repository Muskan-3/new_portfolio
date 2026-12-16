import type { IconType } from 'react-icons';
import {
  FiCloud,
  FiCode,
  FiDatabase,
  FiMonitor,
  FiServer,
  FiTerminal,
  FiTrendingUp,
} from 'react-icons/fi';
import {
  SiAmazonwebservices,
  SiC,
  SiCanva,
  SiCplusplus,
  SiCss3,
  SiExpress,
  SiFigma,
  SiGoogleads,
  SiGooglecloud,
  SiHtml5,
  SiJavascript,
  SiMeta,
  SiMongodb,
  SiMysql,
  SiNodedotjs,
  SiPython,
  SiShopify,
} from 'react-icons/si';
import { portfolio } from '../../data/portfolio';

export type TechIcon = { Icon: IconType; color: string };

const GENERIC: TechIcon = { Icon: FiCode, color: 'var(--muted)' };

/** Keyed by lower-cased skill name with any "(…)" suffix removed. */
const brand: Record<string, TechIcon> = {
  html5: { Icon: SiHtml5, color: '#e34f26' },
  css3: { Icon: SiCss3, color: '#1572b6' },
  javascript: { Icon: SiJavascript, color: '#f7df1e' },
  'node.js': { Icon: SiNodedotjs, color: '#5fa04e' },
  express: { Icon: SiExpress, color: 'var(--fg)' },
  mongodb: { Icon: SiMongodb, color: '#47a248' },
  mysql: { Icon: SiMysql, color: '#4e8bb8' },
  aws: { Icon: SiAmazonwebservices, color: '#ff9900' },
  'google cloud': { Icon: SiGooglecloud, color: '#4285f4' },
  shopify: { Icon: SiShopify, color: '#7ab55c' },
  'google ads': { Icon: SiGoogleads, color: '#4285f4' },
  'meta ads': { Icon: SiMeta, color: '#0866ff' },
  canva: { Icon: SiCanva, color: '#00c4cc' },
  figma: { Icon: SiFigma, color: '#f24e1e' },
  c: { Icon: SiC, color: '#a8b9cc' },
  'c++': { Icon: SiCplusplus, color: '#659ad2' },
  python: { Icon: SiPython, color: '#4b8bbe' },
};

export function techIcon(name: string): TechIcon {
  const key = name
    .replace(/\(.*\)/, '')
    .trim()
    .toLowerCase();
  return brand[key] ?? GENERIC;
}

export const categoryIcons: IconType[] = [
  FiMonitor,
  FiServer,
  FiDatabase,
  FiCloud,
  FiTrendingUp,
  FiTerminal,
];

/** Accent per category: frontend, backend, database, cloud, marketing, languages. */
export const accents = [
  'var(--red)',
  'var(--teal)',
  'var(--blue)',
  '#b48cff',
  'var(--amber)',
  '#ed93b1',
];

export type Category = {
  index: number;
  name: string;
  /** Stable reference, so memoised children skip re-rendering. */
  names: string[];
  skills: { name: string; icon: TechIcon }[];
};

/** Built once from the data file; never mutated. */
export const categories: Category[] = portfolio.skills.map((group, index) => ({
  index,
  name: group.category,
  names: group.skills,
  skills: group.skills.map((name) => ({ name, icon: techIcon(name) })),
}));
