import React from "react";

const LOGIN_GUARD_SCRIPT = `(function(){document.addEventListener('contextmenu',function(e){e.preventDefault();},true);document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase();if(e.key==='F12'||e.keyCode===123||((e.ctrlKey||e.metaKey)&&e.shiftKey&&(k==='i'||k==='j'||k==='c'))||((e.ctrlKey||e.metaKey)&&k==='u')){e.preventDefault();e.stopImmediatePropagation();return false;}},true);})();`;

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Runs synchronously during HTML parsing before React hydration so F12 / Inspect shortcuts are blocked even during spam refresh */}
      <script dangerouslySetInnerHTML={{ __html: LOGIN_GUARD_SCRIPT }} />
      {children}
    </>
  );
}
