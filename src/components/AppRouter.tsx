"use client";

import { useEffect, useState } from "react";
import { LandingPage } from "./LandingPage";
import { WorkspaceShell } from "./WorkspaceShell";

function detectRoute(pathname: string, search: string): "landing" | "app" {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (
    clean === "/app" ||
    clean === "/app/index.html" ||
    clean.startsWith("/meetings/") ||
    new URLSearchParams(search).has("meeting")
  ) {
    return "app";
  }
  return "landing";
}

/**
 * Lightweight SPA router so Convex static hosting (`@convex-dev/static-hosting`)
 * serves `/`, `/app`, `/app/`, `/app/?meeting=<id>`, and `/meetings/<id>` seamlessly
 * from the single root `/index.html` fallback with zero 404s.
 */
export function AppRouter({
  initialRoute = "landing",
}: {
  initialRoute?: "landing" | "app";
}) {
  const [route, setRoute] = useState<"landing" | "app">(initialRoute);

  useEffect(() => {
    const sync = () => {
      setRoute(detectRoute(window.location.pathname, window.location.search));
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("kefi:navigate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("kefi:navigate", sync);
    };
  }, []);

  if (route === "app") {
    return <WorkspaceShell />;
  }

  return <LandingPage />;
}
