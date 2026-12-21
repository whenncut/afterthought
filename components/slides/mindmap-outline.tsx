import { ArrowRight } from "lucide-react";
import type { WhiteboardTranscript } from "@/lib/types/api";
import {
  buildMindmapTree,
  resolveConnections,
  type MindmapTreeNode,
} from "@/lib/utils/transcript";

function TreeBranch({
  nodes,
  depth = 0,
}: {
  nodes: MindmapTreeNode[];
  depth?: number;
}) {
  return (
    <ul
      className={
        depth === 0
          ? "space-y-2.5"
          : "mt-1.5 space-y-1.5 border-l border-border pl-4"
      }
    >
      {nodes.map((node) => (
        <li key={node.id}>
          <div className="flex items-start gap-2 text-sm leading-relaxed text-ink">
            <span
              aria-hidden="true"
              className={
                depth === 0
                  ? "mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  : "mt-2 h-1 w-1 shrink-0 rounded-full bg-border-strong"
              }
            />
            <span className={depth === 0 ? "font-medium" : "text-ink-secondary"}>
              {node.text}
            </span>
          </div>
          {node.children.length > 0 ? (
            <TreeBranch nodes={node.children} depth={depth + 1} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function MindmapOutline({
  mindmap,
}: {
  mindmap: WhiteboardTranscript["mindmap"];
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
          <TreeBranch nodes={tree} />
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
                <span className="font-medium">{conn.fromText}</span>
                <ArrowRight
                  className="h-3 w-3 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                {conn.label ? (
                  <>
                    <span className="rounded-[4px] border border-accent-border bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">
                      {conn.label}
                    </span>
                    <ArrowRight
                      className="h-3 w-3 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
                <span className="font-medium">{conn.toText}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
