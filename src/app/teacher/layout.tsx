import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard Guru",
};

export default async function TeacherSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "teacher") {
    if (session.role === "admin") redirect("/admin");
    if (session.role === "merchant") redirect("/merchant");
    redirect("/student");
  }

  return <>{children}</>;
}
