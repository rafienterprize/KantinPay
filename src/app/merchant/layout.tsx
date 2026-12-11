import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard Kantin",
};

export default async function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "merchant") {
    if (session.role === "admin") redirect("/admin");
    if (session.role === "teacher") redirect("/teacher");
    redirect("/student");
  }

  return <>{children}</>;
}
