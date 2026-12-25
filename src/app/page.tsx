"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import LandingHeader from "@/components/LandingHeader";
import LaunchDemo from "@/components/LaunchDemo";
import NetworkTag from "@/components/NetworkTag";
import ProjectCard from "@/components/ProjectCard";
import ProjectModal from "@/components/ProjectModal";
import CreateProjectModal from "@/components/CreateProjectModal";
import StatsBar from "@/components/StatsBar";
import { projects, type Project, type ProjectStatus } from "@/lib/projects";
import { useSettings, type MessageKey } from "@/lib/i18n";

type Filter = "all" | ProjectStatus;

type IconName =
  | "arrow"
  | "wallet"
  | "spark"
  | "lock"
  | "shield"
  | "layers"
  | "zap"
  | "globe";

const ICONS: Record<IconName, ReactNode> = {
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
  wallet: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  ),
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z" />
    </>
  ),
};

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

const short = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

export default function Home() {
  const { t } = useSettings();
  const [account, setAccount] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [preview, setPreview] = useState<{ name: string; symbol: string } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [mode, setMode] = useState<"launchpad" | "dex">("launchpad");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setActiveProject(null);
      setCreateOpen(false);
      setPreview(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function connectWallet() {
    if (!window.ethereum) {
      setNotice(t("error.noDetector"));
      return;
    }
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chain = (await window.ethereum.request({ method: "eth_chainId" })) as string;

      let current = accounts;
      if (Number(chain) !== 91342) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x164ce" }],
          });
        } catch {
          setNotice(t("error.switchChain"));
          return;
        }
        current = (await window.ethereum.request({
          method: "eth_requestAccounts",
        })) as string[];
      }

      if (!current[0]) throw new Error(t("error.noAccount"));
      setAccount(current[0]);
      setNotice(t("notice.walletConnected", { account: short(current[0]) }));
    } catch {
      setNotice(t("error.walletFailed"));
    }
  }

  function disconnect() {
    setAccount(null);
    setNotice(t("console.notice.disconnected"));
  }

  function handleQuick(project: Project) {
    if (project.status === "live") {
      setNotice(t("projects.demo.swap", { symbol: project.symbol }));
      document.getElementById("dex-launchpad")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setActiveProject(project);
  }

  const filteredProjects =
    filter === "all" ? projects : projects.filter((project) => project.status === filter);

  const steps: {
    number: string;
    title: MessageKey;
    body: MessageKey;
    icon: IconName;
  }[] = [
    { number: "01", title: "steps.connect.title", body: "steps.connect.body", icon: "wallet" },
    { number: "02", title: "steps.prepare.title", body: "steps.prepare.body", icon: "layers" },
    { number: "03", title: "steps.review.title", body: "steps.review.body", icon: "shield" },
  ];

  const lpSteps: [MessageKey, MessageKey][] = [
    ["lp.step.config.title", "lp.step.config.body"],
    ["lp.step.token.title", "lp.step.token.body"],
    ["lp.step.firstbuy.title", "lp.step.firstbuy.body"],
  ];

  return (
    <main id="top" className="relative min-h-screen overflow-x-hidden bg-canvas text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(52,211,153,0.2),transparent_42%),radial-gradient(circle_at_85%_0%,rgba(45,212,191,0.18),transparent_38%),radial-gradient(circle_at_50%_110%,rgba(16,185,129,0.14),transparent_50%)]" />
        <div className="absolute -left-32 top-[-10%] h-[32rem] w-[32rem] rounded-full bg-emerald-400/15 blur-3xl animate-drift" />
        <div className="absolute -right-24 top-[5%] h-[26rem] w-[26rem] rounded-full bg-cyan-400/15 blur-3xl animate-drift [animation-delay:-8s]" />
        <div className="absolute bottom-[-15%] left-[35%] h-[24rem] w-[24rem] rounded-full bg-teal-400/10 blur-3xl" />
        <div className="hero-grid absolute inset-0 opacity-80" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,var(--color-canvas)_55%,var(--color-canvas)_100%)]" />
      </div>

      <LandingHeader
        account={account}
        onConnect={connectWallet}
        onDisconnect={disconnect}
      />

      <section className="relative mx-auto max-w-7xl px-5 pb-16 pt-24 sm:px-6 lg:pb-24 lg:pt-32">
        <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-accent-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              {t("hero.badge")}
            </div>

            <h1 className="mt-6 text-[2.6rem] font-black leading-[1.04] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              {t("hero.title.1")}
              <br />
              {t("hero.title.2")}
              <br />
              <span className="text-neon">{t("hero.title.3")}</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-foreground-muted sm:text-lg">
              {t("hero.body")}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  document.getElementById("proyek")?.scrollIntoView({ behavior: "smooth" })
                }
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-black text-ink transition hover:brightness-105"
              >
                {t("hero.cta.explore")}
                <Icon name="arrow" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-panel px-6 py-3.5 text-sm font-bold text-foreground backdrop-blur transition hover:border-accent/60 hover:text-accent-foreground"
              >
                {t("hero.cta.create")}
                <Icon name="spark" className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-foreground-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="zap" className="h-3.5 w-3.5 text-accent-foreground" />
                {t("hero.trust.atomic")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="lock" className="h-3.5 w-3.5 text-accent-foreground" />
                {t("hero.trust.wallet")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="shield" className="h-3.5 w-3.5 text-accent-foreground" />
                {t("hero.trust.noKey")}
              </span>
            </div>

            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-foreground-dim">
              GIWA Sepolia · Chain ID 91342 · Prototype testnet
            </p>
          </div>

          <LaunchDemo />
        </div>
      </section>

      <StatsBar />

      <section id="proyek" className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground">
              {t("projects.eyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-black text-foreground sm:text-4xl lg:text-5xl">
              {t("projects.title")}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-foreground-muted">
              {t("projects.body")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", "concept", "live"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                  filter === item
                    ? "border-accent/60 bg-accent/15 text-accent-foreground"
                    : "border-line bg-panel text-foreground-muted hover:border-accent/40 hover:text-foreground"
                }`}
              >
                {t(
                  item === "all"
                    ? "filters.all"
                    : item === "concept"
                      ? "filters.concept"
                      : "filters.live",
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDetail={setActiveProject}
              onQuick={handleQuick}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-panel p-4 text-xs leading-6 text-foreground-faint sm:flex-row sm:items-center sm:justify-between">
          <p>{t("projects.disclaimer")}</p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="w-fit rounded-full border border-line px-3 py-1.5 text-foreground-muted transition hover:border-accent/40 hover:text-accent-foreground"
          >
            {t("projects.viewAll")}
          </button>
        </div>
      </section>

      <section id="cara-kerja" className="border-y border-line bg-canvas-2">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground">
              {t("process.eyebrow")}
            </p>
            <h2 className="mt-3 text-3xl font-black text-foreground sm:text-4xl lg:text-5xl">
              {t("process.title")}
            </h2>
            <p className="mt-4 text-sm leading-7 text-foreground-muted">{t("process.body")}</p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="group relative overflow-hidden rounded-3xl border border-line bg-panel p-6 transition hover:border-accent/40"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/10 blur-2xl transition group-hover:bg-accent/20" />
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent/10 text-accent-foreground">
                    <Icon name={step.icon} className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs text-foreground-dim">{step.number}</span>
                </div>
                <h3 className="mt-6 text-xl font-black text-foreground">{t(step.title)}</h3>
                <p className="mt-3 text-sm leading-7 text-foreground-muted">{t(step.body)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="dex-launchpad" className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground">
            {t("dex.eyebrow")}
          </p>
          <h2 className="mt-3 text-3xl font-black text-foreground sm:text-4xl lg:text-5xl">
            {t("dex.title.1")}
            <br />
            <span className="text-neon">{t("dex.title.2")}</span>
          </h2>
          <p className="mt-4 text-sm leading-7 text-foreground-muted">{t("dex.intro")}</p>
        </div>

        <div className="mt-10 flex justify-center">
          <div className="inline-flex rounded-full border border-line bg-panel p-1">
            <button
              type="button"
              onClick={() => setMode("launchpad")}
              className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "launchpad"
                  ? "bg-accent text-ink"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              {t("tabs.launchpad")}
            </button>
            <button
              type="button"
              onClick={() => setMode("dex")}
              className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "dex"
                  ? "bg-cyan-400 text-ink"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              {t("tabs.dex")}
            </button>
          </div>
        </div>

        <div className="mt-8">
          {mode === "launchpad" ? (
            <div className="glass group overflow-hidden rounded-3xl">
              <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
              <div className="p-6 sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 text-accent-foreground">
                      <Icon name="zap" className="h-6 w-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-black text-foreground">{t("lp.title")}</h3>
                        <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-accent-foreground">
                          {t("lp.badge.atomic")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-foreground-muted">{t("lp.sub")}</p>
                    </div>
                  </div>
                  <NetworkTag withChainId={false} />
                </div>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-foreground-muted">
                  {t("lp.body")}
                </p>

                <ol className="mt-6 grid gap-3 sm:grid-cols-3">
                  {lpSteps.map(([titleKey, bodyKey], index) => (
                    <li
                      key={titleKey}
                      className="rounded-2xl border border-line bg-subtle p-4"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-wider text-accent-foreground">
                        Step 0{index + 1}
                      </p>
                      <p className="mt-2 text-sm font-bold text-foreground">{t(titleKey)}</p>
                      <p className="mt-1 text-xs leading-5 text-foreground-muted">{t(bodyKey)}</p>
                    </li>
                  ))}
                </ol>

                <div className="mt-6 rounded-2xl border border-line bg-subtle p-4 font-mono text-[11px] leading-6 text-foreground-muted">
                  <p className="text-accent-foreground">{t("lp.sequence")}</p>
                  <p className="mt-1">{t("lp.sequenceNote")}</p>
                </div>

                <Link
                  href="/launchpad"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-black text-ink transition hover:brightness-105"
                >
                  {t("lp.cta")}
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="glass group overflow-hidden rounded-3xl">
              <div className="h-1 w-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
              <div className="p-6 sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-400/15 text-accent-foreground-2">
                      <Icon name="arrow" className="h-6 w-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-black text-foreground">{t("dex.title")}</h3>
                        <span className="rounded-full border border-accent-foreground-2/30 bg-accent-foreground-2/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-accent-foreground-2">
                          {t("dex.badge.pre")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-foreground-muted">{t("dex.sub")}</p>
                    </div>
                  </div>
                  <NetworkTag withChainId={false} />
                </div>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-foreground-muted">
                  {t("dex.body")}
                </p>

                <div className="mt-6 rounded-2xl border border-line bg-subtle p-4 font-mono text-[11px] leading-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-foreground-faint">{t("dex.quoteLabel")}</span>
                    <span className="font-bold text-up">{t("dex.quoteValue")}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-foreground-faint">
                    <span>{t("dex.minimumOut")}</span>
                    <span className="text-foreground">{t("dex.minimumOutValue")}</span>
                  </div>
                </div>

                <ul className="mt-6 space-y-2.5 text-sm text-foreground-muted">
                  {(["dex.bullets.1", "dex.bullets.2", "dex.bullets.3"] as const).map(
                    (item) => (
                      <li key={item} className="flex items-start gap-2">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground"
                          aria-hidden="true"
                        >
                          <path d="m5 12 4.5 4.5L19 7" />
                        </svg>
                        {t(item)}
                      </li>
                    ),
                  )}
                </ul>

                <Link
                  href="/launchpad"
                  className="mt-6 inline-flex items-center gap-2 rounded-full border border-accent-foreground-2/40 px-6 py-3 text-sm font-bold text-accent-foreground-2 transition hover:bg-accent-foreground-2/10 hover:text-foreground"
                >
                  {t("dex.cta")}
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="tentang" className="mx-auto max-w-7xl px-5 pb-20 sm:px-6 lg:pb-28">
        <div className="relative overflow-hidden rounded-[2rem] border border-accent/20 bg-gradient-to-br from-emerald-400/15 via-canvas-2 to-cyan-400/10 px-6 py-14 text-center sm:px-12">
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground">
              {t("about.eyebrow")}
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-black text-foreground sm:text-4xl lg:text-5xl">
              {t("about.title.1")}
              <br />
              <span className="text-neon">{t("about.title.2")}</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-foreground-muted">
              {t("about.body")}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/launchpad"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-black text-ink transition hover:brightness-105"
              >
                {t("about.cta")}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-panel px-7 py-3.5 text-sm font-bold text-foreground backdrop-blur transition hover:border-accent/60 hover:text-accent-foreground"
              >
                {t("about.cta.create")}
                <Icon name="spark" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line px-5 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-9 w-9 drop-shadow-[0_0_18px_rgba(52,211,153,0.35)]" />
              <span className="text-sm font-black tracking-tight text-foreground">
                BERKAH<span className="text-accent">.</span> LAUNCHPAD
              </span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-5 text-foreground-faint">
              {t("footer.tagline")}
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-foreground-muted">
            <a href="#proyek" className="transition hover:text-accent-foreground">
              {t("nav.projects")}
            </a>
            <a href="#cara-kerja" className="transition hover:text-accent-foreground">
              {t("nav.how")}
            </a>
            <a href="#dex-launchpad" className="transition hover:text-accent-foreground">
              {t("nav.launchpadDex")}
            </a>
            <Link href="/launchpad" className="transition hover:text-accent-foreground">
              {t("nav.console")}
            </Link>
          </nav>
        </div>
        <div className="mx-auto mt-8 max-w-7xl border-t border-line pt-6">
          <div className="flex flex-col gap-2 text-[10px] leading-5 text-foreground-dim sm:flex-row sm:items-center sm:justify-between">
            <p>{t("footer.copy")}</p>
            <p>{t("footer.disclaimer")}</p>
          </div>
        </div>
      </footer>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-accent/30 bg-[var(--color-panel-solid)] p-4 text-sm leading-6 text-accent-foreground shadow-2xl backdrop-blur"
        >
          {notice}
        </div>
      )}

      {activeProject && (
        <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setPreview(null);
        }}
        preview={preview}
        onPreview={(name, symbol) => setPreview({ name, symbol })}
      />
    </main>
  );
}