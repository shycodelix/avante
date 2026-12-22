"use client";

import { useState } from "react";

export function CopyButton({
  text,
  className = "code-block__copy",
  label = "Copy code",
}: {
  text: string;
  className?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className={className} onClick={handleCopy} aria-label={label}>
      {copied ? "COPIED ✓" : "COPY"}
    </button>
  );
}

export function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="code-block">
      <div className="code-block__bar">
        <span className="code-block__label">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code.trim()}</code>
      </pre>
    </div>
  );
}
