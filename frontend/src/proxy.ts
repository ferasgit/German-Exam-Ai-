import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  verifySessionToken,
  type SessionRole,
} from "@/lib/auth";

const ROLE_DASHBOARD: Record<SessionRole, string> = {
  student: "/students",
  examiner: "/examiner",
  director: "/institute",
  admin: "/admin/fayAdmin",
};

interface RouteRule {
  prefix: string;
  allowedRole: SessionRole;
  loginPath: string;
  redirectWrongRoleToLogin?: boolean;
}

const PROTECTED_ROUTES: RouteRule[] = [
  {
    prefix: "/admin/fayAdmin",
    allowedRole: "admin",
    loginPath: "/login/fayAdmin",
    redirectWrongRoleToLogin: true,
  },
  {
    prefix: "/admin",
    allowedRole: "admin",
    loginPath: "/login/fayAdmin",
    redirectWrongRoleToLogin: true,
  },
  { prefix: "/students", allowedRole: "student", loginPath: "/login/student" },
  { prefix: "/exam", allowedRole: "student", loginPath: "/login/student" },
  { prefix: "/examiner", allowedRole: "examiner", loginPath: "/login/examiner" },
  { prefix: "/institute", allowedRole: "director", loginPath: "/login/institute" },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const rule = PROTECTED_ROUTES.find(
    (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)
  );

  if (!rule) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL(rule.loginPath, request.url));
  }

  const session = await verifySessionToken(token);
  if (!session) {
    const response = NextResponse.redirect(new URL(rule.loginPath, request.url));
    return clearSessionCookie(response);
  }

  if (session.role !== rule.allowedRole) {
    const destination = rule.redirectWrongRoleToLogin
      ? rule.loginPath
      : ROLE_DASHBOARD[session.role] || rule.loginPath;
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/students/:path*",
    "/examiner/:path*",
    "/institute/:path*",
    "/exam/:path*",
    "/admin/fayAdmin",
    "/admin/:path*",
  ],
};
