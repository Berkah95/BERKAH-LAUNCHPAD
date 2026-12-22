"use client";

import { useState } from "react";

const projects = [
  { name: "Berkah Token", symbol: "BRK", description: "Community token for the Berkah ecosystem.", status: "Concept", color: "from-emerald-400 to-teal-700" },
  { name: "GIWA Community", symbol: "GIWA", description: "A community-driven launchpad project.", status: "Concept", color: "from-cyan-400 to-blue-700" },
  { name: "Future Builder", symbol: "FTR", description: "An experimental project for builders.", status: "Concept", color: "from-violet-400 to-indigo-700" },
];

export default function Home() {
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [projectName, setProjectName] = useState("");
  const [symbol, setSymbol] = useState("");

  function createPreview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(`Preview dibuat: ${projectName} (${symbol.toUpperCase()}). Ini belum menerbitkan token atau mengirim transaksi.`);
    setShowForm(false);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#071311] text-white">
      <header className="border-b border-white/10 bg-[#071311]/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#" className="text-2xl font-black tracking-tight">BERKAH<span className="text-emerald-400">.</span></a>
          <nav className="hidden gap-8 text-sm text-slate-300 md:flex">
            <a href="#projects" className="hover:text-emerald-300">Explore</a>
            <a href="#how" className="hover:text-emerald-300">How it works</a>
            <a href="/launchpad" className="hover:text-emerald-300">Launchpad</a>
            <a href="#about" className="hover:text-emerald-300">About</a>
          </nav>
          <button onClick={() => setNotice("Integrasi wallet GIWA akan diaktifkan pada tahap berikutnya.")} className="rounded-full border border-emerald-400/50 px-5 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-400 hover:text-black">
            Connect Wallet
          </button>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl gap-12 px-6 py-24 md:grid-cols-2 md:items-center md:py-32">
        <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-semibold tracking-widest text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> BUILT FOR THE GIWA ECOSYSTEM
          </div>
          <h1 className="max-w-2xl text-5xl font-black leading-[1.08] tracking-tight md:text-7xl">
            Your idea.<br />Your token.<br /><span className="text-emerald-400">Your launch.</span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-slate-400">
            A launchpad experience for the next generation of community-led projects on GIWA.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <button onClick={() => document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" })} className="rounded-full bg-emerald-400 px-7 py-4 font-bold text-[#071311] transition hover:bg-emerald-300">
              Explore Launchpad ↗
            </button>
            <a href="/launchpad" className="inline-flex items-center rounded-full border border-white/20 px-7 py-4 font-bold hover:border-emerald-400 hover:text-emerald-300">
              Create a project ↗
            </a>
          </div>
          <p className="mt-6 text-xs text-slate-500">GIWA Sepolia Testnet · Experimental environment</p>
        </div>

        <div className="relative">
          <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-emerald-400/20 to-cyan-500/5 blur-2xl" />
          <div className="relative rounded-[2rem] border border-white/10 bg-[#10221e] p-7 shadow-2xl md:p-9">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-300">LAUNCHPAD OVERVIEW</span>
              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">Preview</span>
            </div>
            <div className="my-9 rounded-2xl border border-emerald-300/10 bg-gradient-to-br from-emerald-400/15 to-cyan-500/5 p-7">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400 text-2xl font-black text-[#071311]">B.</div>
              <p className="text-sm text-slate-400">THE NEXT COMMUNITY PROJECT</p>
              <h2 className="mt-2 text-3xl font-black">Build something<br />meaningful.</h2>
              <div className="mt-8 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-2/3 rounded-full bg-emerald-400" />
              </div>
              <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Launchpad concept</span><span>UI preview</span></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-slate-500">Network</p><p className="mt-1 font-bold">GIWA Sepolia</p></div>
              <div className="rounded-xl bg-white/5 p-4"><p className="text-xs text-slate-500">Platform</p><p className="mt-1 font-bold">Berkah Launchpad</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.025]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-9 md:grid-cols-4">
          {[["01","Discover projects"],["02","Create a token"],["03","Community first"],["04","Built on GIWA"]].map(([n,t]) => (
            <div key={n}><p className="text-sm font-bold text-emerald-400">{n}</p><p className="mt-2 font-semibold text-slate-200">{t}</p></div>
          ))}
        </div>
      </section>

      <section id="projects" className="mx-auto max-w-7xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold tracking-[0.25em] text-emerald-400">THE ECOSYSTEM</p><h2 className="mt-3 text-4xl font-black">Explore projects<span className="text-emerald-400">.</span></h2><p className="mt-3 text-slate-400">Discover ideas being shaped for the GIWA ecosystem.</p></div>
          <span className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-400">Illustrative previews</span>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {projects.map((p) => (
            <article key={p.symbol} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#10221e] transition hover:-translate-y-1 hover:border-emerald-400/40">
              <div className={`flex h-44 items-center justify-center bg-gradient-to-br ${p.color}`}>
                <span className="text-6xl font-black text-white/90">{p.symbol.slice(0,1)}</span>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between"><h3 className="text-xl font-bold">{p.name}</h3><span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">{p.status}</span></div>
                <p className="mt-3 min-h-12 text-sm leading-6 text-slate-400">{p.description}</p>
                <div className="mt-6 border-t border-white/10 pt-4 text-sm font-semibold text-emerald-300">Project concept <span className="float-right">↗</span></div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-500">These are sample concepts only, not deployed tokens or live market listings.</p>
      </section>

      <section id="how" className="border-y border-white/10 bg-[#0b1916]">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">SIMPLE BY DESIGN</p>
          <h2 className="mt-3 text-4xl font-black">From idea to ecosystem.</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[["01","Connect","Connect a compatible wallet to the GIWA testnet."],["02","Create","Prepare your token and launch configuration."],["03","Launch","Review and confirm transactions before submission."]].map(([n,t,d]) => (
              <div key={n} className="border-t border-emerald-400/40 pt-6"><p className="text-sm font-bold text-emerald-400">{n}</p><h3 className="mt-4 text-2xl font-bold">{t}</h3><p className="mt-3 leading-7 text-slate-400">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-7xl px-6 py-24 text-center">
        <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">READY TO BUILD?</p>
        <h2 className="mx-auto mt-4 max-w-2xl text-4xl font-black md:text-5xl">Every great project starts with an idea.</h2>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-slate-400">Berkah Launchpad is building a simple launch experience for the GIWA ecosystem.</p>
        <a href="/launchpad" className="mt-9 inline-flex rounded-full bg-emerald-400 px-8 py-4 font-bold text-[#071311] hover:bg-emerald-300">
          Start your project ↗
        </a>
      </section>

      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
          <span className="font-black tracking-tight text-white">BERKAH<span className="text-emerald-400">.</span> LAUNCHPAD</span>
          <span>Built for GIWA Sepolia · Testnet preview</span>
          <span>© 2026 Berkah Launchpad</span>
        </div>
      </footer>

      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-xl border border-emerald-400/30 bg-[#10221e] p-4 text-sm text-emerald-100 shadow-2xl">{notice}<button onClick={() => setNotice("")} className="ml-3 font-bold text-emerald-300">Tutup</button></div>}

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
        <form onSubmit={createPreview} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#10221e] p-7 shadow-2xl">
          <div className="flex items-center justify-between"><h2 className="text-2xl font-black">Create project</h2><button type="button" onClick={() => setShowForm(false)} className="text-2xl text-slate-400">×</button></div>
          <p className="mt-2 text-sm text-slate-400">Create a local project preview. No transaction will be sent.</p>
          <label className="mt-7 block text-sm font-semibold">Project name</label>
          <input required maxLength={40} value={projectName} onChange={e => setProjectName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-emerald-400" placeholder="Your project name" />
          <label className="mt-5 block text-sm font-semibold">Token symbol</label>
          <input required maxLength={10} pattern="[A-Za-z0-9]+" value={symbol} onChange={e => setSymbol(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 uppercase outline-none focus:border-emerald-400" placeholder="TOKEN" />
          <button type="submit" className="mt-7 w-full rounded-full bg-emerald-400 py-3 font-bold text-[#071311] hover:bg-emerald-300">Create preview</button>
        </form>
      </div>}
    </main>
  );
}
