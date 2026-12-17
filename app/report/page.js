"use client";
// Report: shows the final report. Print it to save as PDF.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser, getProjectId } from "@/lib/useUser";

export default function Report() {
  const user = useUser();
  const router = useRouter();
  const [project, setProject] = useState(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("projects").select("*").eq("id", getProjectId()).single().then(({ data }) => setProject(data));
  }, [user]);

  if (!project) return null;
  return (
    <main className="min-h-screen bg-[#f5f5f3] p-5">
      <article className="mx-auto max-w-3xl rounded-xl bg-white p-8 shadow-sm print:shadow-none">
        <p className="text-sm text-[#4b5675]">Co-founder Lite report</p>
        <h1 className="mt-1 text-3xl font-bold text-[#1d2a4a]">{project.idea}</h1>
        <div className="mt-6 whitespace-pre-wrap leading-7 text-[#1d2a4a]">{project.report || "The report isn't ready yet."}</div>
      </article>
      <div className="mx-auto mt-6 flex max-w-3xl flex-wrap gap-3 print:hidden">
        <button onClick={() => navigator.clipboard.writeText(project.report || "")} className="rounded-lg border px-4 py-2">Copy</button>
        <button onClick={() => window.print()} className="rounded-lg border px-4 py-2">Print / Save as PDF</button>
        <button onClick={() => { localStorage.removeItem("projectId"); router.push("/onboarding"); }} className="rounded-lg bg-[#1d2a4a] px-4 py-2 text-white">Start a new project</button>
      </div>
    </main>
  );
}
