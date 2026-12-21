export type WhiteboardMindmapNode = {
  id: string;
  text: string;
  parentId: string | null;
};

export type WhiteboardMindmapConnection = {
  from: string;
  to: string;
  label: string;
};

export type WhiteboardTranscript = {
  transcript: string;
  understandingBrief: string;
  mindmap: {
    nodes: WhiteboardMindmapNode[];
    connections: WhiteboardMindmapConnection[];
  };
};

export type ProcessingStatus = "pending" | "completed" | "failed";

export type UserProfile = {
  id: string;
  email: string;
  createdAt: string;
};

export type AiCredentialStatus = {
  configured: boolean;
  provider: string | null;
};

export type ConfigureAiCredentialResponse = {
  provider: "gemini";
  configured: true;
};

export type BoardSummary = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type CreatedBoard = {
  id: string;
  name: string;
  createdAt: string;
};

export type SlideDetail = {
  id: string;
  position: number;
  imageContentType: string;
  imageSizeBytes: number;
  processingStatus: ProcessingStatus;
  transcript: WhiteboardTranscript | null;
  processingError: string | null;
  createdAt: string;
  updatedAt: string;
  imageUrl: string;
};

export type BoardDetail = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  slides: SlideDetail[];
};

export type SlideMutationResult = {
  id: string;
  boardId: string;
  position: number;
  processingStatus: ProcessingStatus;
  transcript: WhiteboardTranscript | null;
  processingError: string | null;
  createdAt: string;
};

export type SearchResultItem = {
  boardId: string;
  boardName: string;
  slideId: string;
  position: number;
  transcript: WhiteboardTranscript | null;
};
