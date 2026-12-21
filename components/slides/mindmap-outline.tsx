import { ArrowRight, Search } from "lucide-react";
import type { WhiteboardTranscript } from "@/lib/types/api";
import {
  buildMindmapTree,
  resolveConnections,
  splitHighlightParts,
  type MindmapTreeNode,
} from "@/lib/utils/transcript";

function InlineHighlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const parts = splitHighlightParts(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-[3px] bg-highlight px-0.5 text-ink"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

function TreeBranch({
  nodes,
  depth = 0,
  searchTerm = "",
  onNodeSelect,
}: {
  nodes: MindmapTreeNode[];
  depth?: number;
  searchTerm?: string;
  onNodeSelect?: (text: string) => void;
}) {
  return (
    <ul
      className={
        depth === 0
          ? "space-y-2.5"
          : "mt-1.5 space-y-1 border-l border-border pl-4"
      }
    >
      {nodes.map((node) => (
        <li key={node.id}>
          <div className="group flex items-start justify-between gap-2 text-sm leading-relaxed text-ink">
            <div className="flex min-w-0 items-start gap-2">
              <span
                aria-hidden="true"
                className={
                  depth === 0
                    ? "mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink"
                    : "mt-2 h-1 w-1 shrink-0 rounded-full bg-border-strong"
                }
              />
              <span className={depth === 0 ? "font-medium" : "text-ink-secondary"}>
                <InlineHighlight text={node.text} query={searchTerm} />
              </span>
            </div>
            {onNodeSelect ? (
              <button
                type="button"
                onClick={() => onNodeSelect(node.text)}
                title="Find in transcript"
                aria-label={`Find ${node.text} in transcript`}
                className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-ink-muted opacity-65 transition-all hover:bg-surface-muted hover:text-ink md:h-5 md:w-5 md:opacity-0 md:group-hover:opacity-100"
              >
                <Search className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {node.children.length > 0 ? (
            <TreeBranch
              nodes={node.children}
              depth={depth + 1}
              searchTerm={searchTerm}
              onNodeSelect={onNodeSelect}
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function MindmapOutline({
  mindmap,
  searchTerm = "",
  onNodeSelect,
}: {
  mindmap: WhiteboardTranscript["mindmap"];
  searchTerm?: string;
  onNodeSelect?: (text: string) => void;
}) {
  const tree = buildMindmapTree(mindmap.nodes);
  const connections = resolveConnections(mindmap.nodes, mindmap.connections);

  if (tree.length === 0 && connections.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        No structured mind map or relationships were extracted from this slide.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {tree.length > 0 ? (
        <div>
          <p className="mb-2.5 text-[11px] font-medium tracking-[0.04em] text-ink-muted uppercase">
            Ideas &amp; hierarchy
          </p>
          <TreeBranch
            nodes={tree}
            searchTerm={searchTerm}
            onNodeSelect={onNodeSelect}
          />
        </div>
      ) : null}

      {connections.length > 0 ? (
        <div className="border-t border-border pt-4">
          <p className="mb-2.5 text-[11px] font-medium tracking-[0.04em] text-ink-muted uppercase">
            Connections
          </p>
          <ul className="space-y-2">
            {connections.map((conn) => (
              <li
                key={conn.key}
                className="flex flex-wrap items-center gap-1.5 rounded-[7px] border border-border bg-canvas px-3 py-2 text-xs leading-relaxed text-ink"
              >
                <span className="font-medium">
                  <InlineHighlight text={conn.fromText} query={searchTerm} />
                </span>
                <ArrowRight
                  className="h-3 w-3 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                {conn.label ? (
                  <>
                    <span className="rounded-[4px] border border-accent-border bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-ink">
                      <InlineHighlight text={conn.label} query={searchTerm} />
                    </span>
                    <ArrowRight
                      className="h-3 w-3 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
                <span className="font-medium">
                  <InlineHighlight text={conn.toText} query={searchTerm} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
