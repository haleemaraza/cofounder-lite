"use client";
// useUser() — returns the logged-in user, or sends them to /login if nobody is logged in.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./supabase";

export function useUser() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else setUser(data.session.user);
    });
  }, [router]);

  return user;
}

// The project the user is working on right now (saved in the browser between pages).
export const getProjectId = () => (typeof window === "undefined" ? null : localStorage.getItem("projectId"));
export const setProjectId = (id) => localStorage.setItem("projectId", id);

// Call the Python agent. It needs the login token so it knows who is asking.
export async function callAgent(action, body = {}) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/py/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ action, project_id: getProjectId(), ...body }),
  });
  if (!res.ok) throw new Error(`Agent error ${res.status}: ${await res.text()}`);
  return res.json();
}
