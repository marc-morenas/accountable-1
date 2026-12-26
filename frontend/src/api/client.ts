import { memberId } from "@/member/currentMember";
import { serverNow } from "./now";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const UNREACHABLE = "Can't reach Accountable. Check that it's still running.";

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (memberId.value !== null) headers["X-Member-Id"] = String(memberId.value);
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, UNREACHABLE);
  }
  serverNow.value = response.headers.get("X-Now") ?? serverNow.value;
  if (response.status === 204) return undefined as T;

  // Without the backend, the proxy answers with an error that isn't JSON.
  const data = await response.json().catch(() => undefined);
  if (data === undefined) throw new ApiError(response.status, UNREACHABLE);
  if (!response.ok) throw new ApiError(response.status, data.detail ?? "Something went wrong.");
  return data as T;
}
