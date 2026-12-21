import type {
  AiCredentialStatus,
  BoardDetail,
  BoardSummary,
  ConfigureAiCredentialResponse,
  CreatedBoard,
  SearchResultItem,
  SlideMutationResult,
  UserProfile,
} from "@/lib/types/api";

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
};

async function parseErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string" && payload.error.trim()) {
        return payload.error;
      }
    } catch {
      // Fall through to status text.
    }
  }
  if (response.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  return response.statusText || "Something went wrong. Please try again.";
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: HeadersInit = {};
  let body: BodyInit | undefined;

  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiClientError(
      "Unable to reach the server. Check your connection and try again.",
      0,
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiClientError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  auth: {
    me(signal?: AbortSignal) {
      return request<{ user: UserProfile }>("/api/auth/me", { signal });
    },
    logout() {
      return request<{ loggedOut: true }>("/api/auth/logout", {
        method: "POST",
      });
    },
  },
  aiCredentials: {
    status(signal?: AbortSignal) {
      return request<AiCredentialStatus>("/api/ai-credentials", { signal });
    },
    configure(provider: "gemini", apiKey: string) {
      return request<ConfigureAiCredentialResponse>("/api/ai-credentials", {
        method: "PUT",
        body: { provider, apiKey },
      });
    },
    remove() {
      return request<AiCredentialStatus>("/api/ai-credentials", {
        method: "DELETE",
      });
    },
  },
  boards: {
    list(signal?: AbortSignal) {
      return request<{ boards: BoardSummary[] }>("/api/boards", { signal });
    },
    create(name: string) {
      return request<{ board: CreatedBoard }>("/api/boards", {
        method: "POST",
        body: { name },
      });
    },
    get(boardId: string, signal?: AbortSignal) {
      return request<{ board: BoardDetail }>(
        `/api/boards/${encodeURIComponent(boardId)}`,
        { signal },
      );
    },
    delete(boardId: string) {
      return request<void>(`/api/boards/${encodeURIComponent(boardId)}`, {
        method: "DELETE",
      });
    },
  },
  slides: {
    upload(boardId: string, file: File) {
      const formData = new FormData();
      formData.append("image", file);
      return request<{ slide: SlideMutationResult }>(
        `/api/boards/${encodeURIComponent(boardId)}/slides`,
        { method: "POST", formData },
      );
    },
    retry(boardId: string, slideId: string) {
      return request<{ slide: SlideMutationResult }>(
        `/api/boards/${encodeURIComponent(boardId)}/slides/${encodeURIComponent(slideId)}/retry`,
        { method: "POST" },
      );
    },
    delete(boardId: string, slideId: string) {
      return request<void>(
        `/api/boards/${encodeURIComponent(boardId)}/slides/${encodeURIComponent(slideId)}`,
        { method: "DELETE" },
      );
    },
  },
  search: {
    query(q: string, signal?: AbortSignal) {
      const params = new URLSearchParams({ q });
      return request<{ results: SearchResultItem[] }>(
        `/api/search?${params.toString()}`,
        { signal },
      );
    },
  },
};

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 401;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
