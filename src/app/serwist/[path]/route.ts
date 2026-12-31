import { createSerwistRoute } from "@serwist/turbopack";

// Pages Mode Mandiri needs offline. They render from local data (IndexedDB), so a cached shell is enough.
const OFFLINE_PAGES = [
  "/offline",
  "/home",
  "/onboarding",
  "/board",
  "/komunitas",
  "/progress",
  "/progress/summary",
  "/settings",
];

const revision = crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    additionalPrecacheEntries: OFFLINE_PAGES.map((url) => ({ url, revision })),
    swSrc: "src/app/sw.ts",
    useNativeEsbuild: true,
  });
