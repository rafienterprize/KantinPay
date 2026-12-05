import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Dashboard Kantin",
};

export default function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
