import { onLinkClick } from '../../lib/router';
import type { ToolMeta } from '../../tools/catalog';

export function ToolCard({ tool, index }: { tool: ToolMeta; index: number }) {
  return (
    <a
      href={`/${tool.slug}`}
      onClick={onLinkClick}
      className="group flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 no-underline transition-colors hover:border-purple"
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-bg font-mono leading-none"
      >
        <span className="text-[9px] text-muted">
          {String(index).padStart(2, '0')}
        </span>
        <span className="gradient-text mt-0.5 text-[13px] font-bold">
          {tool.glyph}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-title font-bold text-text transition-colors group-hover:text-cyan">
          {tool.name}
        </span>
        <span className="mt-1 text-sm text-muted">{tool.description}</span>
      </span>
      <span
        aria-hidden="true"
        className="self-center text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-cyan"
      >
        →
      </span>
    </a>
  );
}
