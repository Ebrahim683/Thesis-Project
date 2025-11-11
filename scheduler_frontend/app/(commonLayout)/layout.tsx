"use client";
import Sidebar from "@/components/modules/Sidebar/Sidebar";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import React from "react";

export default function CommonLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ProtectedRoute>
      <div className="flex min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <Sidebar />

        {/* Main content area */}
        <div className="flex-1 flex flex-col">{children}</div>
      </div>
    </ProtectedRoute>
  );
}
