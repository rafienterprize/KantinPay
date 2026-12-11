import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard Koperasi",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "admin") {
    if (session.role === "merchant") redirect("/merchant");
    if (session.role === "teacher") redirect("/teacher");
    redirect("/student");
  }

  return <>{children}</>;
}
