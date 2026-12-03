import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

/** English and Russian are not translated yet. 307, so the redirect is temporary. */
export default function proxy(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/(en|ru)(\/.*)?$/);
  if (match) {
    const url = request.nextUrl.clone();
    url.pathname = `/he${match[2] ?? ""}`;
    return NextResponse.redirect(url, 307);
  }
  return handleI18n(request);
}

export const config = {
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
