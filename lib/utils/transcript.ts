import type {
  WhiteboardMindmapConnection,
  WhiteboardMindmapNode,
  WhiteboardTranscript,
} from "@/lib/types/api";

export type MindmapTreeNode = WhiteboardMindmapNode & {
  children: MindmapTreeNode[];
};

export function buildMindmapTree(
  nodes: WhiteboardMindmapNode[],
): MindmapTreeNode[] {
  const map = new Map<string, MindmapTreeNode>();
  for (const node of nodes) {
    map.set(node.id, { ...node, children: [] });
  }

  const roots: MindmapTreeNode[] = [];
  for (const node of nodes) {
    const current = map.get(node.id);
    if (!current) continue;
    if (node.parentId && map.has(node.parentId) && node.parentId !== node.id) {
      map.get(node.parentId)!.children.push(current);
    } else {
      roots.push(current);
    }
  }

  return roots;
}

export function resolveConnections(
  nodes: WhiteboardMindmapNode[],
  connections: WhiteboardMindmapConnection[],
): Array<{ fromText: string; toText: string; label: string; key: string }> {
  const byId = new Map(nodes.map((node) => [node.id, node.text]));
  return connections.map((connection, index) => ({
    key: `${connection.from}-${connection.to}-${index}`,
    fromText: byId.get(connection.from) ?? connection.from,
    toText: byId.get(connection.to) ?? connection.to,
    label: connection.label,
  }));
}

/**
 * Extracts lines from the actual transcript that contain `[unclear]` markers
 * emitted by the transcription model. Never fabricates uncertainty items.
 */
export function extractUnclearLines(
  transcript: WhiteboardTranscript | null | undefined,
): string[] {
  if (!transcript?.transcript) return [];
  return transcript.transcript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /\[unclear\]/i.test(line));
}

export function getSearchExcerpt(text: string, query: string, radius = 90): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return trimmed.length > radius * 2
      ? `${trimmed.slice(0, radius * 2).trimEnd()}…`
      : trimmed;
  }
  const index = trimmed.toLowerCase().indexOf(needle);
  if (index === -1) {
    return trimmed.length > radius * 2
      ? `${trimmed.slice(0, radius * 2).trimEnd()}…`
      : trimmed;
  }
  const start = Math.max(0, index - radius);
  const end = Math.min(trimmed.length, index + needle.length + radius);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < trimmed.length ? "…" : "";
  return `${prefix}${trimmed.slice(start, end).trim()}${suffix}`;
}

export function splitHighlightParts(
  text: string,
  query: string,
): Array<{ text: string; match: boolean }> {
  const needle = query.trim();
  if (!needle) return [{ text, match: false }];

  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      match: part.toLowerCase() === needle.toLowerCase(),
    }));
}

/**
 * Detects box-drawing or ASCII flow arrows in a transcript so monospace
 * formatting preserves the original visual alignment.
 */
export function hasAsciiDiagram(text: string): boolean {
  return /[─│┌┐└┘├┤┬┴┼▼▲►◄→←⟶⟵↳]|-->|==>|\|[\s]*\n/.test(text);
}
