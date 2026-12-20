"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { StudentProvider } from "./StudentContext";
import StudentNavbar from "./StudentNavbar";

export default function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isStudioRoute =
    pathname.startsWith("/students/Activity") ||
    pathname.startsWith("/students/Practise");

  if (isStudioRoute) {
    return <>{children}</>;
  }

  return (
    <StudentProvider>
      <div className="st-shell">
        {/* Soft champagne / amber-gold radial ambient glows */}
        <div className="st-ambient st-ambient-top" aria-hidden="true" />
        <div className="st-ambient st-ambient-bottom" aria-hidden="true" />

        <StudentNavbar />
        <main className="st-main">{children}</main>
      </div>
    </StudentProvider>
  );
}
