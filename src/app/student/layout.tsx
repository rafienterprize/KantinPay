import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Dashboard Siswa",
};

export default function StudentSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
