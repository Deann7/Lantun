import type { NextRequest } from "next/server";

import { updateSession } from "@/core/supabase/session";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|serwist|favicon.ico|manifest.webmanifest|icons|offline|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
