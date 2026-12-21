"use client";

import {
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  ArrowRight,
  GitBranch,
  Maximize2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  WhiteboardMindmapConnection,
  WhiteboardMindmapNode,
  WhiteboardTranscript,
} from "@/lib/types/api";
import { cn } from "@/lib/utils/format";
import { buildMindmapTree, type MindmapTreeNode } from "@/lib/utils/transcript";
import { Modal } from "@/components/ui/modal";

type PositionedNode = {
  id: string;
  text: string;
  parentId: string | null;
  depth: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

type TreeEdge = {
  key: string;
  from: PositionedNode;
  to: PositionedNode;
};

type CrossEdge = {
  key: string;
  from: PositionedNode;
  to: PositionedNode;
  label: string;
};

const NODE_W = 186;
const COL_GAP = 56;
const ROW_GAP = 14;
const PAD_X = 32;
const PAD_Y = 32;
const ROOT_GAP = 32;

function estimateNodeHeight(text: string, isRoot: boolean): number {
  const charsPerLine = isRoot ? 21 : 24;
  const lines = Math.max(1, Math.ceil(text.length / charsPerLine));
  return Math.max(40, lines * 17 + 18);
}

function layoutMindmap(
  nodes: WhiteboardMindmapNode[],
  connections: WhiteboardMindmapConnection[],
) {
  const roots = buildMindmapTree(nodes);
  const subtreeHeights = new Map<string, number>();
  const positionedMap = new Map<string, PositionedNode>();
  const treeEdges: TreeEdge[] = [];

  function measure(node: MindmapTreeNode, depth: number): number {
    const ownHeight = estimateNodeHeight(node.text, depth === 0);
    if (node.children.length === 0) {
      subtreeHeights.set(node.id, ownHeight);
      return ownHeight;
    }
    const childrenHeight = node.children.reduce(
      (sum, child, idx) =>
        sum + measure(child, depth + 1) + (idx > 0 ? ROW_GAP : 0),
      0,
    );
    const total = Math.max(ownHeight, childrenHeight);
    subtreeHeights.set(node.id, total);
    return total;
  }

  let maxRight = 0;
  let maxBottom = 0;

  function place(node: MindmapTreeNode, depth: number, topY: number) {
    const subtreeH = subtreeHeights.get(node.id) ?? 42;
    const height = estimateNodeHeight(node.text, depth === 0);
    const x = PAD_X + depth * (NODE_W + COL_GAP);
    const y = topY + (subtreeH - height) / 2;

    const current: PositionedNode = {
      id: node.id,
      text: node.text,
      parentId: node.parentId,
      depth,
      x,
      y,
      width: NODE_W,
      height,
    };
    positionedMap.set(node.id, current);
    maxRight = Math.max(maxRight, x + NODE_W);
    maxBottom = Math.max(maxBottom, y + height);

    if (node.children.length > 0) {
      const totalChildrenH = node.children.reduce(
        (sum, child, idx) =>
          sum + (subtreeHeights.get(child.id) ?? 42) + (idx > 0 ? ROW_GAP : 0),
        0,
      );
      let cursorY = topY + (subtreeH - totalChildrenH) / 2;
      for (const child of node.children) {
        const childSubH = subtreeHeights.get(child.id) ?? 42;
        place(child, depth + 1, cursorY);
        const childPos = positionedMap.get(child.id);
        if (childPos) {
          treeEdges.push({
            key: `${node.id}->${child.id}`,
            from: current,
            to: childPos,
          });
        }
        cursorY += childSubH + ROW_GAP;
      }
    }
  }

  let rootCursorY = PAD_Y;
  for (const root of roots) {
    const rootH = measure(root, 0);
    place(root, 0, rootCursorY);
    rootCursorY += rootH + ROOT_GAP;
  }

  const crossEdges: CrossEdge[] = [];
  connections.forEach((conn, index) => {
    const from = positionedMap.get(conn.from);
    const to = positionedMap.get(conn.to);
    if (!from || !to) return;
    crossEdges.push({
      key: `${conn.from}-${conn.to}-${index}`,
      from,
      to,
      label: conn.label,
    });
  });

  return {
    positioned: Array.from(positionedMap.values()),
    byId: positionedMap,
    treeEdges,
    crossEdges,
    width: Math.max(420, maxRight + PAD_X),
    height: Math.max(240, maxBottom + PAD_Y + (crossEdges.length > 0 ? 18 : 0)),
  };
}

function treePath(from: PositionedNode, to: PositionedNode): string {
  const x1 = from.x + from.width;
  const y1 = from.y + from.height / 2;
  const x2 = to.x;
  const y2 = to.y + to.height / 2;
  const dx = Math.max(24, (x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function crossPath(from: PositionedNode, to: PositionedNode, index: number) {
  const fromCx = from.x + from.width / 2;
  const fromCy = from.y + from.height / 2;
  const toCx = to.x + to.width / 2;
  const toCy = to.y + to.height / 2;

  const sameCol = Math.abs(from.x - to.x) < 12;
  if (sameCol) {
    const side = index % 2 === 0 ? 1 : -1;
    const x1 = side > 0 ? from.x + from.width : from.x;
    const x2 = side > 0 ? to.x + to.width : to.x;
    const arch = 34 + (index % 3) * 14;
    const midX = x1 + side * arch;
    const midY = (fromCy + toCy) / 2;
    return {
      d: `M ${x1} ${fromCy} C ${midX} ${fromCy}, ${midX} ${toCy}, ${x2} ${toCy}`,
      lx: x1 + side * (arch * 0.78),
      ly: midY,
    };
  }

  const goingRight = toCx >= fromCx;
  const x1 = goingRight ? from.x + from.width : from.x;
  const x2 = goingRight ? to.x : to.x + to.width;
  const bend = Math.max(28, Math.abs(x2 - x1) * 0.45);
  const cyOffset = (index % 2 === 0 ? -1 : 1) * 18;
  return {
    d: `M ${x1} ${fromCy} C ${x1 + (goingRight ? bend : -bend)} ${fromCy + cyOffset}, ${x2 - (goingRight ? bend : -bend)} ${toCy + cyOffset}, ${x2} ${toCy}`,
    lx: (x1 + x2) / 2,
    ly: (fromCy + toCy) / 2 + cyOffset * 0.65,
  };
}

function DiagramCanvas({
  mindmap,
  heightClass = "h-[360px]",
  searchTerm = "",
  onFindInTranscript,
  onExpand,
  isModal = false,
}: {
  mindmap: WhiteboardTranscript["mindmap"];
  heightClass?: string;
  searchTerm?: string;
  onFindInTranscript?: (term: string) => void;
  onExpand?: () => void;
  isModal?: boolean;
}) {
  const layout = useMemo(
    () => layoutMindmap(mindmap.nodes, mindmap.connections),
    [mindmap.nodes, mindmap.connections],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showLinks, setShowLinks] = useState(true);
  const [scale, setScale] = useState(isModal ? 0.95 : 0.72);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    startX: number;
    startY: number;
    ox: number;
    oy: number;
  } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    startScale: number;
  } | null>(null);

  const activeId = selectedId ?? hoveredId;
  const trimmedSearch = searchTerm.trim().toLowerCase();

  const neighbors = useMemo(() => {
    const set = new Set<string>();
    if (!activeId) return set;
    set.add(activeId);
    const activeNode = layout.byId.get(activeId);
    if (activeNode?.parentId) set.add(activeNode.parentId);
    for (const node of layout.positioned) {
      if (node.parentId === activeId) set.add(node.id);
    }
    for (const edge of layout.crossEdges) {
      if (edge.from.id === activeId) set.add(edge.to.id);
      if (edge.to.id === activeId) set.add(edge.from.id);
    }
    return set;
  }, [activeId, layout]);

  const selectedNode = selectedId ? layout.byId.get(selectedId) ?? null : null;
  const selectedLinks = useMemo(() => {
    if (!selectedNode) return [];
    return layout.crossEdges.filter(
      (edge) => edge.from.id === selectedNode.id || edge.to.id === selectedNode.id,
    );
  }, [selectedNode, layout.crossEdges]);

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-mindmap-node]")) return;
    if (event.button !== 0) return;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    setDragging(true);
  };

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!dragging || !dragRef.current) return;
    setOffset({
      x: dragRef.current.ox + (event.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (event.clientY - dragRef.current.startY),
    });
  };

  const stopDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-mindmap-node]")) return;
    if (event.touches.length === 2) {
      dragRef.current = null;
      setDragging(false);
      const dist = Math.hypot(
        event.touches[0].clientX - event.touches[1].clientX,
        event.touches[0].clientY - event.touches[1].clientY,
      );
      pinchRef.current = { startDist: dist, startScale: scale };
      return;
    }
    if (event.touches.length === 1) {
      const touch = event.touches[0];
      dragRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        ox: offset.x,
        oy: offset.y,
      };
      setDragging(true);
    }
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && pinchRef.current) {
      const dist = Math.hypot(
        event.touches[0].clientX - event.touches[1].clientX,
        event.touches[0].clientY - event.touches[1].clientY,
      );
      if (pinchRef.current.startDist > 0) {
        const nextScale = Math.min(
          1.6,
          Math.max(
            0.35,
            Math.round(
              pinchRef.current.startScale *
                (dist / pinchRef.current.startDist) *
                100,
            ) / 100,
          ),
        );
        setScale(nextScale);
      }
      return;
    }
    if (event.touches.length === 1 && dragRef.current) {
      const touch = event.touches[0];
      setOffset({
        x: dragRef.current.ox + (touch.clientX - dragRef.current.startX),
        y: dragRef.current.oy + (touch.clientY - dragRef.current.startY),
      });
    }
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) pinchRef.current = null;
    if (event.touches.length === 0) stopDrag();
  };

  const resetView = () => {
    setScale(isModal ? 0.95 : 0.72);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div className="overflow-hidden rounded-[8px] border border-border bg-surface">
      {/* Toolbar */}
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border bg-surface px-2.5">
        <div className="flex items-center gap-1.5">
          {layout.crossEdges.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowLinks((prev) => !prev)}
              aria-pressed={showLinks}
              className={cn(
                "inline-flex h-6 items-center gap-1.5 rounded-[5px] border px-2 text-[11px] font-medium transition-colors",
                showLinks
                  ? "border-accent-border bg-accent-soft text-ink"
                  : "border-border bg-surface text-ink-muted hover:text-ink",
              )}
            >
              <GitBranch className="h-3 w-3" aria-hidden="true" />
              Links ({layout.crossEdges.length})
            </button>
          ) : (
            <span className="px-1 text-[11px] text-ink-muted">
              {layout.positioned.length} nodes
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() =>
              setScale((prev) => Math.max(0.35, Math.round((prev - 0.12) * 100) / 100))
            }
            aria-label="Zoom out diagram"
            className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[38px] text-center text-[11px] font-medium text-ink-muted tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setScale((prev) => Math.min(1.6, Math.round((prev + 0.12) * 100) / 100))
            }
            aria-label="Zoom in diagram"
            className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset diagram view"
            aria-label="Reset diagram view"
            className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
          {onExpand ? (
            <>
              <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-border" />
              <button
                type="button"
                onClick={onExpand}
                title="Expand diagram"
                aria-label="Expand diagram"
                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-secondary hover:bg-surface-muted hover:text-ink"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Interactive Pan/Zoom Canvas */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={(event) => {
          if (!(event.target as HTMLElement).closest("[data-mindmap-node]")) {
            setSelectedId(null);
          }
        }}
        className={cn(
          "dot-grid-surface relative w-full touch-none overflow-hidden select-none",
          heightClass,
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: dragging ? "none" : "transform 140ms ease-out",
          }}
        >
          {/* SVG Edges Layer */}
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="pointer-events-none absolute inset-0 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <marker
                id={`arrow-muted-${isModal ? "m" : "s"}`}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#8d8f89" />
              </marker>
              <marker
                id={`arrow-active-${isModal ? "m" : "s"}`}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#20211f" />
              </marker>
            </defs>

            {/* Tree parent-child curves */}
            {layout.treeEdges.map((edge) => {
              const highlighted =
                !activeId ||
                (neighbors.has(edge.from.id) && neighbors.has(edge.to.id));
              return (
                <path
                  key={edge.key}
                  d={treePath(edge.from, edge.to)}
                  fill="none"
                  stroke={activeId && highlighted ? "#20211f" : "#c8c8c1"}
                  strokeWidth={activeId && highlighted ? 1.75 : 1.35}
                  opacity={highlighted ? 1 : 0.25}
                />
              );
            })}

            {/* Cross-connection curves */}
            {showLinks
              ? layout.crossEdges.map((edge, idx) => {
                  const isEdgeActive =
                    activeId === edge.from.id || activeId === edge.to.id;
                  const dimmed = Boolean(activeId) && !isEdgeActive;
                  const { d } = crossPath(edge.from, edge.to, idx);
                  return (
                    <path
                      key={edge.key}
                      d={d}
                      fill="none"
                      stroke={isEdgeActive ? "#20211f" : "#8d8f89"}
                      strokeWidth={isEdgeActive ? 1.8 : 1.25}
                      strokeDasharray="4 3"
                      opacity={dimmed ? 0.16 : 0.9}
                      markerEnd={`url(#arrow-${isEdgeActive ? "active" : "muted"}-${isModal ? "m" : "s"})`}
                    />
                  );
                })
              : null}
          </svg>

          {/* Cross-connection Labels */}
          {showLinks
            ? layout.crossEdges.map((edge, idx) => {
                if (!edge.label) return null;
                const isEdgeActive =
                  activeId === edge.from.id || activeId === edge.to.id;
                const dimmed = Boolean(activeId) && !isEdgeActive;
                const { lx, ly } = crossPath(edge.from, edge.to, idx);
                return (
                  <span
                    key={`lbl-${edge.key}`}
                    style={{ left: lx, top: ly }}
                    className={cn(
                      "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-opacity duration-150",
                      isEdgeActive
                        ? "z-20 border-ink bg-ink text-white"
                        : "z-10 border-border-strong bg-surface/95 text-ink-secondary shadow-xs",
                      dimmed && "opacity-15",
                    )}
                  >
                    {edge.label}
                  </span>
                );
              })
            : null}

          {/* HTML Node Cards */}
          {layout.positioned.map((node) => {
            const isRoot = node.depth === 0;
            const isSelected = selectedId === node.id;
            const inNeighborhood = !activeId || neighbors.has(node.id);
            const matchesSearch =
              Boolean(trimmedSearch) &&
              node.text.toLowerCase().includes(trimmedSearch);

            return (
              <button
                key={node.id}
                type="button"
                data-mindmap-node="true"
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedId((prev) => (prev === node.id ? null : node.id));
                }}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.width,
                  minHeight: node.height,
                }}
                className={cn(
                  "absolute flex items-center rounded-[8px] border px-3 py-2 text-left text-[12px] leading-[1.35] transition-all duration-150",
                  isRoot
                    ? "border-ink bg-ink font-medium text-white shadow-sm"
                    : node.depth === 1
                      ? "border-border-strong bg-surface font-medium text-ink shadow-[0_1px_3px_rgba(32,33,31,0.06)] hover:border-ink"
                      : "border-border bg-surface text-ink-secondary shadow-[0_1px_2px_rgba(32,33,31,0.04)] hover:border-ink hover:text-ink",
                  isSelected && !isRoot && "border-ink ring-2 ring-ink/15 text-ink",
                  isSelected && isRoot && "ring-2 ring-ink/25",
                  matchesSearch && "bg-highlight border-[#bfb27c] text-ink",
                  !inNeighborhood && "opacity-30",
                )}
              >
                <span className="line-clamp-3">{node.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Node Inspector */}
      {selectedNode ? (
        <div className="flex flex-col gap-2 border-t border-border bg-canvas px-3.5 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink">{selectedNode.text}</p>
              {selectedNode.parentId && layout.byId.get(selectedNode.parentId) ? (
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Under {layout.byId.get(selectedNode.parentId)!.text}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {onFindInTranscript ? (
                <button
                  type="button"
                  onClick={() => onFindInTranscript(selectedNode.text)}
                  className="inline-flex h-6 items-center gap-1 rounded-[5px] border border-border-strong bg-surface px-2 text-[11px] font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  <Search className="h-3 w-3" aria-hidden="true" />
                  Find in transcript
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Clear selection"
                className="flex h-6 w-6 items-center justify-center rounded-[5px] text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {selectedLinks.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {selectedLinks.map((edge) => (
                <li
                  key={edge.key}
                  className="inline-flex items-center gap-1 rounded-[5px] border border-border bg-surface px-2 py-1 text-[11px] text-ink-secondary"
                >
                  <span className="font-medium text-ink">{edge.from.text}</span>
                  <ArrowRight className="h-2.5 w-2.5 text-ink-muted" aria-hidden="true" />
                  {edge.label ? (
                    <>
                      <span className="rounded bg-surface-muted px-1 py-0.5 text-[10px] font-medium text-ink">
                        {edge.label}
                      </span>
                      <ArrowRight className="h-2.5 w-2.5 text-ink-muted" aria-hidden="true" />
                    </>
                  ) : null}
                  <span className="font-medium text-ink">{edge.to.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center justify-between border-t border-border bg-canvas/60 px-3.5 py-2 text-[11px] text-ink-muted">
          <span>Click any node to highlight connections · Drag to pan</span>
        </div>
      )}
    </div>
  );
}

export function MindmapDiagram({
  mindmap,
  searchTerm = "",
  onFindInTranscript,
}: {
  mindmap: WhiteboardTranscript["mindmap"];
  searchTerm?: string;
  onFindInTranscript?: (term: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  if (mindmap.nodes.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        No structured mind map or relationships were extracted from this slide.
      </p>
    );
  }

  return (
    <>
      <DiagramCanvas
        mindmap={mindmap}
        heightClass="h-[340px]"
        searchTerm={searchTerm}
        onFindInTranscript={onFindInTranscript}
        onExpand={() => setExpanded(true)}
      />

      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Mind Map"
        description={`${mindmap.nodes.length} ideas · ${mindmap.connections.length} cross-connections`}
        maxWidthClass="max-w-5xl"
      >
        <div className="pb-3">
          <DiagramCanvas
            mindmap={mindmap}
            heightClass="h-[65dvh]"
            searchTerm={searchTerm}
            onFindInTranscript={(term) => {
              setExpanded(false);
              onFindInTranscript?.(term);
            }}
            isModal
          />
        </div>
      </Modal>
    </>
  );
}
