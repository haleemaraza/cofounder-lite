// Home page: pixel hero, how it works, meet the team, footer.
import Link from "next/link";
import PixelHero from "@/components/PixelHero";

const STEPS = [
  ["Tell us your idea", "Answer 5 quick questions about your startup."],
  ["Pick your co-founder", "Visionary, Analyst or Hustler: choose who you want beside you."],
  ["Watch the team work", "Three AI agents research, plan and write your report."],
];

const TEAM = [
  ["Atlas", "Co-founder", "Plans the work, makes the calls and writes your final report.", "#6b6e73"],
  ["Scout", "Researcher", "Sizes your market and maps your competitors.", "#d4b47a"],
  ["Forge", "Builder", "Turns the plan into an MVP feature list and timeline.", "#a08ae8"],
];

export default function Home() {
  return (
    <main className="bg-[#f5f5f3] text-[#1d2a4a]">
      <PixelHero
        eyebrow="AI co-founder team"
        title="Your startup, with a co-founder that never sleeps."
        subtitle="Tell us your idea. Three AI agents research the market, plan your MVP and hand you a clear report."
        ctaLabel="Start a project"
        ctaHref="/login"
        secondaryLabel="How it works"
        secondaryHref="#how"
      />

      <section id="how" className="mx-auto max-w-5xl px-5 py-20">
        <h2 className="text-3xl font-bold">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-xl border-2 border-[#1d2a4a] bg-white p-6 shadow-[4px_4px_0_#1d2a4a]">
              <span className="text-sm font-bold text-[#4497de]">Step {i + 1}</span>
              <h3 className="mt-2 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-[#4b5675]">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-20">
        <h2 className="text-3xl font-bold">Meet the team</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {TEAM.map(([name, role, text, color]) => (
            <div key={name} className="rounded-xl bg-white p-6 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-full text-lg font-bold text-white" style={{ background: color }}>{name[0]}</span>
              <h3 className="mt-4 text-xl font-bold">{name} <span className="text-base font-normal text-[#4b5675]">{role}</span></h3>
              <p className="mt-2 text-[#4b5675]">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/login" className="inline-block border-[3px] border-[#1d2a4a] bg-[#fff7e0] px-6 py-3 font-bold shadow-[4px_4px_0_#1d2a4a]">Start a project</Link>
        </div>
      </section>

      {/* Footer: put your green-field footer image at public/footer.png */}
      <footer className="relative h-64 bg-[#6dbf4b] bg-cover bg-bottom" style={{ backgroundImage: "url(/footer.png)" }}>
        <p className="absolute bottom-4 w-full text-center text-sm text-white">© 2026 Co-founder Lite · MAJU class project</p>
      </footer>
    </main>
  );
}
