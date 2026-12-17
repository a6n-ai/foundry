"use client";

import type { MouseEventHandler } from "react";
import { WHATSAPP_GLYPH_PATH } from "./glyph-path";

export function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d={WHATSAPP_GLYPH_PATH} />
    </svg>
  );
}

/** The chat button. `href` is a plain string (the site's /wa link or a wa.me URL) so it can come from a server component. */
export function WhatsAppButton({ href, className, glyphClassName = "size-6", onClick }: {
  href: string;
  className?: string;
  glyphClassName?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" onClick={onClick} className={className}>
      <WhatsAppGlyph className={glyphClassName} />
    </a>
  );
}
