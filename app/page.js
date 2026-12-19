// HOME PAGE
// It has 4 parts, top to bottom:
//   1. Hero        (the animated pixel picture, from components/PixelHero.jsx)
//   2. Agents      (the 3 AI robots and what each one does)
//   3. How it works (the 4 steps of the website + an example of the table)
//   4. Footer      (green-field picture, our name, a "Start a project" button, links)

import Link from "next/link";
import Image from "next/image";
import PixelHero from "@/components/PixelHero";

// A small robot face, drawn with plain boxes.
// We use it 3 times below, each time with a different colour.
function RobotFace({ color }) {
  return (
    <div className="mx-auto flex h-24 w-28 items-center justify-center rounded-3xl" style={{ background: color }}>
      {/* the dark screen */}
      <div className="flex h-14 w-20 items-center justify-center gap-2 rounded-xl bg-[#232529]">
        {/* the two white eyes */}
        <span className="h-5 w-4 rounded bg-white" />
        <span className="h-5 w-4 rounded bg-white" />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="bg-[#f5f5f3] font-sans text-[#1d2a4a]">
      {/* ---------- 1. HERO ---------- */}
      <PixelHero
        eyebrow="AI co-founder team"
        title="Meet your AI co-founder team."
        subtitle="Tell us your idea. Three AI agents research the market, plan your MVP and hand you a clear report."
        ctaLabel="Start a project"
        ctaHref="/login"
        secondaryLabel="Meet the team"
        secondaryHref="#agents"
      />

      {/* ---------- 2. AGENTS ---------- */}
      <section id="agents" className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#4497de]">The team</p>
        <h2 className="mt-2 font-pixel text-4xl">Meet your 3 AI agents</h2>
        <p className="mt-3 max-w-2xl text-lg text-[#4b5675]">
          Each agent has one job. They work one after another and share what they find with each other.
        </p>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {/* Agent 1 */}
          <div className="rounded-2xl border-[3px] border-[#1d2a4a] bg-white p-6 text-center shadow-[6px_6px_0_#1d2a4a]">
            <RobotFace color="#67696d" />
            <h3 className="mt-5 font-pixel text-2xl">Atlas</h3>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#4497de]">Co-founder</p>
            <p className="mt-3 text-[#4b5675]">Plans the work, makes the big decisions and writes your final report.</p>
          </div>

          {/* Agent 2 */}
          <div className="rounded-2xl border-[3px] border-[#1d2a4a] bg-white p-6 text-center shadow-[6px_6px_0_#1d2a4a]">
            <RobotFace color="#e6dcc5" />
            <h3 className="mt-5 font-pixel text-2xl">Scout</h3>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#4497de]">Researcher</p>
            <p className="mt-3 text-[#4b5675]">Finds out how big your market is and who your competitors are.</p>
          </div>

          {/* Agent 3 */}
          <div className="rounded-2xl border-[3px] border-[#1d2a4a] bg-white p-6 text-center shadow-[6px_6px_0_#1d2a4a]">
            <RobotFace color="#c9bcf0" />
            <h3 className="mt-5 font-pixel text-2xl">Forge</h3>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#4497de]">Builder</p>
            <p className="mt-3 text-[#4b5675]">Turns the plan into a simple first version (MVP) and a timeline.</p>
          </div>
        </div>
      </section>

      {/* ---------- 3. HOW THE WEBSITE WORKS ---------- */}
      <section id="how">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-12 pt-8 md:grid-cols-2">
          {/* left side: the 4 steps */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#4497de]">How it works</p>
            <h2 className="mt-2 font-pixel text-4xl">From idea to report in 4 steps</h2>

            <ol className="mt-8 space-y-6">
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1d2a4a] font-bold text-white">1</span>
                <div>
                  <h3 className="font-bold">Make an account</h3>
                  <p className="text-[#4b5675]">Just an email and a password. Takes 10 seconds.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1d2a4a] font-bold text-white">2</span>
                <div>
                  <h3 className="font-bold">Tell us your idea</h3>
                  <p className="text-[#4b5675]">Write your startup idea, who it is for and where.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1d2a4a] font-bold text-white">3</span>
                <div>
                  <h3 className="font-bold">The agents get to work</h3>
                  <p className="text-[#4b5675]">Atlas, Scout and Forge each do their task.</p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4497de] font-bold text-white">4</span>
                <div>
                  <h3 className="font-bold">Saved and shown in a table</h3>
                  <p className="text-[#4b5675]">Every result is saved in our database and listed on your dashboard.</p>
                </div>
              </li>
            </ol>
          </div>

          {/* right side: an example of the dashboard table (example data, not real) */}
          <div className="rounded-2xl border-[3px] border-[#1d2a4a] bg-[#f5f5f3] p-5 shadow-[6px_6px_0_#1d2a4a]">
            <p className="mb-3 text-sm font-semibold text-[#4b5675]">Example: your dashboard table</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1d2a4a]">
                    <th className="py-2 pr-3">Task</th>
                    <th className="py-2 pr-3">Agent</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-300">
                    <td className="py-2 pr-3">Size the market</td>
                    <td className="py-2 pr-3">Scout</td>
                    <td className="py-2 text-green-700">Done</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-2 pr-3">Pick the first customer</td>
                    <td className="py-2 pr-3">Atlas</td>
                    <td className="py-2 text-green-700">Done</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3">Plan the MVP</td>
                    <td className="py-2 pr-3">Forge</td>
                    <td className="py-2 text-amber-600">Working</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 4. FOOTER ---------- */}
      {/* The green-field picture (public/foot.jpg) is shown full width, so it is never cut.
          Big screens (lg): the text sits ON TOP of the picture, low down on the green part,
          never on the white sky, with a dark fade behind it so the white letters stay readable.
          Small screens: the picture is on top and the text goes in a plain green box under it. */}
      <footer className="relative bg-[#0a6511] text-white">
        <div className="relative">
          {/* next/image shrinks the big 5127px photo down for each screen size, so the page stays fast.
              width and height must be the REAL size of the file, or the picture comes out squashed. */}
          <Image src="/foot.jpg" alt="" width={5127} height={1776} className="block h-auto w-full" />

          {/* A dark fade over the picture, only on big screens.
              It is see-through at the top (so the sky and hills stay bright) and gets darker
              lower down, which is exactly where the white text sits. */}
          <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-b from-transparent via-black/20 to-black/55 lg:block" />
        </div>

        {/* brand + button on the left, link columns on the right */}
        <div className="px-6 py-12 lg:absolute lg:inset-x-0 lg:top-[30%] lg:px-10 lg:py-0 [text-shadow:0_2px_8px_rgba(0,0,0,.6)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-x-12 gap-y-10">
            {/* left: name, one line about us, the button */}
            <div className="max-w-sm">
              <p className="font-pixel text-3xl">Co-founder Lite</p>
              <p className="mt-3 text-white/90">Three AI agents that research, plan and report on your startup idea.</p>
              <Link
                href="/login"
                className="mt-6 inline-block border-[3px] border-[#1d2a4a] bg-[#fff7e0] px-6 py-3 font-pixel text-[#1d2a4a] shadow-[4px_4px_0_#1d2a4a] [text-shadow:none] hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                Start a project
              </Link>
            </div>

            {/* right: 3 columns of links.
                On a narrow phone they go 2-across so nothing gets squeezed; from sm up, 3 in a row. */}
            <div className="grid grid-cols-2 gap-x-10 gap-y-8 text-sm sm:flex sm:gap-12">
              <div>
                <p className="mb-3 font-semibold">Explore</p>
                <a href="#agents" className="block whitespace-nowrap py-1 text-white/85 hover:text-white">The agents</a>
                <a href="#how" className="block whitespace-nowrap py-1 text-white/85 hover:text-white">How it works</a>
              </div>
              <div>
                <p className="mb-3 font-semibold">Account</p>
                <Link href="/login" className="block whitespace-nowrap py-1 text-white/85 hover:text-white">Sign in</Link>
                <Link href="/dashboard" className="block whitespace-nowrap py-1 text-white/85 hover:text-white">Dashboard</Link>
              </div>
              <div>
                <p className="mb-3 font-semibold">Built with</p>
                <p className="whitespace-nowrap py-1 text-white/85">Next.js</p>
                <p className="whitespace-nowrap py-1 text-white/85">Supabase</p>
                <p className="whitespace-nowrap py-1 text-white/85">Claude AI</p>
              </div>
            </div>
          </div>
        </div>

        {/* bottom line */}
        <p className="pb-8 text-center text-sm text-white/90 lg:absolute lg:inset-x-0 lg:bottom-5 lg:pb-0 [text-shadow:0_2px_8px_rgba(0,0,0,.6)]">
          © 2026 Co-founder Lite · MAJU class project
        </p>
      </footer>
    </main>
  );
}
