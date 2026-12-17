"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getProfileWithNest, logoutWithNest } from "../lib/nest-api";

function isProtectedPath(pathname) {
  return pathname === "/home" || pathname.startsWith("/home/") || pathname === "/settings" || pathname.startsWith("/settings/");
}

function isHomePath(pathname) {
  return pathname === "/home" || pathname.startsWith("/home/");
}

export default function SessionHistoryGuard({ children }) {
  const pathname = usePathname();
  const currentPath = useRef(pathname);
  const pendingLogout = useRef(Promise.resolve());
  const loggedOutOnBack = useRef(false);

  useEffect(() => {
    currentPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    async function verifyRestoredSession() {
      document.documentElement.style.visibility = "hidden";
      try {
        if (loggedOutOnBack.current) await pendingLogout.current;
        await getProfileWithNest();
        document.documentElement.style.visibility = "";
      } catch {
        window.location.replace("/login");
      }
    }

    function handlePopState() {
      const previousPath = currentPath.current;
      const nextPath = window.location.pathname;
      currentPath.current = nextPath;

      if (isHomePath(previousPath) && !isProtectedPath(nextPath)) {
        loggedOutOnBack.current = true;
        pendingLogout.current = logoutWithNest({ keepalive: true });
        void pendingLogout.current.catch(() => {});
        return;
      }

      if (isProtectedPath(nextPath)) void verifyRestoredSession();
    }

    function handlePageShow(event) {
      if (event.persisted && isProtectedPath(window.location.pathname)) {
        void verifyRestoredSession();
      }
    }

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  return children;
}