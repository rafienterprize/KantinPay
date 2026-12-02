import React from "react";
import Script from "next/script";

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Runs synchronously before React hydration so F12 / Inspect shortcuts are blocked even during page refresh */}
      <Script id="kantinpay-login-guard" strategy="beforeInteractive">
        {`
          (function () {
            document.addEventListener('contextmenu', function (e) { e.preventDefault(); }, true);
            document.addEventListener('keydown', function (e) {
              var k = (e.key || '').toLowerCase();
              if (
                e.key === 'F12' ||
                e.keyCode === 123 ||
                ((e.ctrlKey || e.metaKey) && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
                ((e.ctrlKey || e.metaKey) && k === 'u')
              ) {
                e.preventDefault();
                e.stopImmediatePropagation();
                return false;
              }
            }, true);
          })();
        `}
      </Script>
      {children}
    </>
  );
}
