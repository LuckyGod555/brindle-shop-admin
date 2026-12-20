"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Client-side redirect to the dashboard: the auth gate and demo data live in the browser,
// so there is nothing for a server redirect to check.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);
  return null;
}
