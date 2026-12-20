"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Client-side redirect: the demo is also exported as static files (GitHub Pages),
// where a server redirect isn't available. The router adds the basePath itself.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);
  return null;
}
