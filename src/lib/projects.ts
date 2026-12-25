import type { MessageKey } from "@/lib/i18n";

export type ProjectStatus = "concept" | "live";

export type Project = {
  id: string;
  name: string;
  symbol: string;
  descriptionKey: MessageKey;
  status: ProjectStatus;
  avatar: string;
  bar: string;
  progress: number;
  tvl: string;
  apy: string;
  volume: string;
  noteKey: MessageKey;
};

export const projects: Project[] = [
  {
    id: "berkah-token",
    name: "Berkah Token",
    symbol: "BRK",
    descriptionKey: "project.berkah.description",
    status: "concept",
    avatar: "/avatars/berkah.svg",
    bar: "from-emerald-400 to-teal-300",
    progress: 38,
    tvl: "$18.4K",
    apy: "14.2%",
    volume: "$8.6K",
    noteKey: "project.note.target",
  },
  {
    id: "giwa-community",
    name: "GIWA Community",
    symbol: "GIWA",
    descriptionKey: "project.giwa.description",
    status: "live",
    avatar: "/avatars/giwa.svg",
    bar: "from-cyan-400 to-emerald-400",
    progress: 64,
    tvl: "$62.8K",
    apy: "18.8%",
    volume: "$128K",
    noteKey: "project.note.curve",
  },
  {
    id: "future-builder",
    name: "Future Builder",
    symbol: "FTR",
    descriptionKey: "project.future.description",
    status: "concept",
    avatar: "/avatars/future.svg",
    bar: "from-violet-400 to-indigo-400",
    progress: 22,
    tvl: "$9.1K",
    apy: "9.6%",
    volume: "$3.4K",
    noteKey: "project.note.proposal",
  },
  {
    id: "berkah-farms",
    name: "Berkah Farms",
    symbol: "BFR",
    descriptionKey: "project.berkah-farms.description",
    status: "live",
    avatar: "/avatars/berkah-farms.svg",
    bar: "from-emerald-400 via-teal-400 to-cyan-400",
    progress: 78,
    tvl: "$31.6K",
    apy: "22.4%",
    volume: "$18.2K",
    noteKey: "project.note.farm",
  },
];