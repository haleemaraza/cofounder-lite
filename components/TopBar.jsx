"use client";
// The bar at the top of every signed-in page: name and where you are on the left,
// account actions on the right. Same place on every page so nothing moves around.
import LogoutButton from "./LogoutButton";

export default function TopBar({ step }) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-[#1d2a4a]">Co-founder Lite</span>
          {step && (
            <span className="rounded-full bg-[#eef2f8] px-2.5 py-1 text-xs font-medium text-[#4b5675]">{step}</span>
          )}
        </div>
        <LogoutButton />
      </div>
    </header>
  );
}
