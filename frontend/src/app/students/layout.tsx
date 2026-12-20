import type { ReactNode } from "react";
import StudentShell from "@/components/students/StudentShell";
import "./students.css";

export default function StudentsLayout({ children }: { children: ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
