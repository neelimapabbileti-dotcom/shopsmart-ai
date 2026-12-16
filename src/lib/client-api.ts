type ApiErrorPayload = {
  error?: unknown;
};

export async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers,
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error(`The backend returned a non-JSON response for ${url}.`, error);
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    const error = payload as ApiErrorPayload;
    throw new Error(
      typeof error?.error === "string"
        ? error.error
        : `The request failed with status ${response.status}.`,
    );
  }
  return payload as T;
}
