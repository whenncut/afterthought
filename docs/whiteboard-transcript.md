# Whiteboard transcript format

Each slide stores the AI result as one JSON object in `slides.transcript`.

```json
{
  "transcript": "Reduce onboarding steps\nRemove profile setup\nAsk for email first",
  "understandingBrief": "The board proposes simplifying onboarding by removing profile setup and asking for email first.",
  "mindmap": {
    "nodes": [
      { "id": "1", "text": "Simplify onboarding", "parentId": null },
      { "id": "2", "text": "Remove profile setup", "parentId": "1" },
      { "id": "3", "text": "Ask for email first", "parentId": "1" }
    ],
    "connections": [
      { "from": "2", "to": "3", "label": "before" }
    ]
  }
}
```

- `transcript` contains the readable text from the whole image, preserving line breaks where practical. Mark unreadable text as `[unclear]` instead of guessing.
- `understandingBrief` is a short plain-text explanation of the board.
- `mindmap.nodes` represent ideas. A `null` `parentId` marks a root; other nodes point to their parent node ID.
- `mindmap.connections` represent relationships between nodes that are not expressed by the parent-child structure. Their `from` and `to` values refer to node IDs.

All fields are required. Arrays may be empty. Node IDs must be unique within a mind map, and every non-null parent and connection endpoint must refer to an existing node.
