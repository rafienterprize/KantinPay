import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard Siswa",
};

export default async function StudentSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "student") {
    if (session.role === "admin") redirect("/admin");
    if (session.role === "merchant") redirect("/merchant");
    if (session.role === "teacher") redirect("/teacher");
    redirect("/login");
  }

  return <>{children}</>;
}
