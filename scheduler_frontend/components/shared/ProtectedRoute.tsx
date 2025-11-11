"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import SpinnerOverlay from "./SpinnerOverlay";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const isAuthenticated = useSelector((state: any) => state.auth.isAuthenticated);
  const user = useSelector((state: any) => state.auth.user);

  // Wait for client-side hydration
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    // Give a moment for persisted state to load
    const timeoutId = setTimeout(() => {
      if (!isAuthenticated || !user) {
        console.log("ProtectedRoute: Not authenticated, redirecting to login", {
          isAuthenticated,
          user: !!user
        });
        router.push("/login");
      } else {
        console.log("ProtectedRoute: Authenticated, showing content", {
          isAuthenticated,
          user: !!user
        });
        setIsChecking(false);
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [isMounted, isAuthenticated, user, router]);

  if (!isMounted || isChecking) {
    return <SpinnerOverlay />;
  }

  if (!isAuthenticated || !user) {
    return <SpinnerOverlay />;
  }

  return <>{children}</>;
}
