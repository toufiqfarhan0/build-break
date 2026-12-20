"use client";

import type { ReactNode } from "react";
import {
  Briefcase,
  Folder,
  MessageCircle,
  Rocket,
  Sparkles,
  Users,
} from "lucide-react";
import type { FolderColorName, FolderIconName } from "@/lib/types";
import { FOLDER_COLOR_CLASSES } from "@/lib/format";

export function FolderBadgeIcon({
  icon,
  color,
  className = "h-4 w-4 shrink-0",
}: {
  icon: FolderIconName;
  color: FolderColorName;
  className?: string;
}) {
  const colorClass = FOLDER_COLOR_CLASSES[color];
  const combined = `${className} ${colorClass}`;

  switch (icon) {
    case "rocket":
      return <Rocket className={combined} />;
    case "users":
      return <Users className={combined} />;
    case "message":
      return <MessageCircle className={combined} />;
    case "sparkles":
      return <Sparkles className={combined} />;
    case "briefcase":
      return <Briefcase className={combined} />;
    default:
      return <Folder className={combined} />;
  }
}

export function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-card px-1 py-0.5 font-mono text-[12px] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

export function MarkdownBlock({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bullets.length === 0) return;
    elements.push(
      <ul key={keyPrefix} className="my-2 space-y-1.5 pl-4 text-sm leading-relaxed text-written">
        {bullets.map((b, i) => (
          <li key={i} className="list-disc marker:text-muted/60">
            {renderInline(b)}
          </li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(`b-${idx}`);
      return;
    }

    if (line.startsWith("### ")) {
      flushBullets(`b-${idx}`);
      elements.push(
        <h3 key={`h3-${idx}`} className="mt-4 mb-1.5 text-[14px] font-semibold text-ink first:mt-0">
          {renderInline(line.slice(4))}
        </h3>,
      );
      return;
    }
    if (line.startsWith("## ")) {
      flushBullets(`b-${idx}`);
      elements.push(
        <h2 key={`h2-${idx}`} className="mt-5 mb-2 text-[15px] font-semibold text-ink first:mt-0">
          {renderInline(line.slice(3))}
        </h2>,
      );
      return;
    }
    if (line.startsWith("# ")) {
      flushBullets(`b-${idx}`);
      elements.push(
        <h2 key={`h1-${idx}`} className="mt-5 mb-2 text-[16px] font-semibold tracking-tight text-ink first:mt-0">
          {renderInline(line.slice(2))}
        </h2>,
      );
      return;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      bullets.push(line.slice(2));
      return;
    }

    flushBullets(`b-${idx}`);
    elements.push(
      <p key={`p-${idx}`} className="my-1.5 text-sm leading-relaxed text-written">
        {renderInline(line)}
      </p>,
    );
  });

  flushBullets("b-end");

  return <div className="space-y-0.5">{elements}</div>;
}
