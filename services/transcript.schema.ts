export type WhiteboardTranscript = {
  transcript: string;
  understandingBrief: string;
  mindmap: {
    nodes: Array<{
      id: string;
      text: string;
      parentId: string | null;
    }>;
    connections: Array<{
      from: string;
      to: string;
      label: string;
    }>;
  };
};

export const whiteboardTranscriptJsonSchema = {
  type: "object",
  properties: {
    transcript: { type: "string" },
    understandingBrief: { type: "string" },
    mindmap: {
      type: "object",
      properties: {
        nodes: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              text: { type: "string" },
              parentId: { type: ["string", "null"] },
            },
            required: ["id", "text", "parentId"],
            additionalProperties: false,
          },
        },
        connections: {
          type: "array",
          items: {
            type: "object",
            properties: {
              from: { type: "string" },
              to: { type: "string" },
              label: { type: "string" },
            },
            required: ["from", "to", "label"],
            additionalProperties: false,
          },
        },
      },
      required: ["nodes", "connections"],
      additionalProperties: false,
    },
  },
  required: ["transcript", "understandingBrief", "mindmap"],
  additionalProperties: false,
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]) {
  return Object.keys(value).length === keys.length && keys.every((key) => key in value);
}

export function validateWhiteboardTranscript(
  value: unknown,
): WhiteboardTranscript {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ["transcript", "understandingBrief", "mindmap"]) ||
    typeof value.transcript !== "string" ||
    typeof value.understandingBrief !== "string" ||
    !isRecord(value.mindmap) ||
    !hasOnlyKeys(value.mindmap, ["nodes", "connections"]) ||
    !Array.isArray(value.mindmap.nodes) ||
    !Array.isArray(value.mindmap.connections)
  ) {
    throw new Error("Gemini returned an invalid transcript format");
  }

  const nodes = value.mindmap.nodes.map((node) => {
    if (
      !isRecord(node) ||
      !hasOnlyKeys(node, ["id", "text", "parentId"]) ||
      typeof node.id !== "string" ||
      !node.id.trim() ||
      typeof node.text !== "string" ||
      !node.text.trim() ||
      !(node.parentId === null || typeof node.parentId === "string")
    ) {
      throw new Error("Gemini returned an invalid mind map node");
    }
    return node as WhiteboardTranscript["mindmap"]["nodes"][number];
  });

  const nodeIds = new Set(nodes.map((node) => node.id));
  if (nodeIds.size !== nodes.length) {
    throw new Error("Gemini returned duplicate mind map node IDs");
  }
  if (
    nodes.some(
      (node) =>
        node.parentId !== null &&
        (!nodeIds.has(node.parentId) || node.parentId === node.id),
    )
  ) {
    throw new Error("Gemini returned an invalid mind map parent");
  }

  const connections = value.mindmap.connections.map((connection) => {
    if (
      !isRecord(connection) ||
      !hasOnlyKeys(connection, ["from", "to", "label"]) ||
      typeof connection.from !== "string" ||
      typeof connection.to !== "string" ||
      typeof connection.label !== "string" ||
      !nodeIds.has(connection.from) ||
      !nodeIds.has(connection.to)
    ) {
      throw new Error("Gemini returned an invalid mind map connection");
    }
    return connection as WhiteboardTranscript["mindmap"]["connections"][number];
  });

  return {
    transcript: value.transcript,
    understandingBrief: value.understandingBrief,
    mindmap: { nodes, connections },
  };
}
