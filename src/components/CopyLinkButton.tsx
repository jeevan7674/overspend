"use client";

import { useState } from "react";

export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable in some browsers; leave label as-is.
    }
  };

  return (
    <button type="button" className="button button-secondary button-compact" onClick={handleCopy}>
      {copied ? "Link copied" : "Copy share link"}
    </button>
  );
}
