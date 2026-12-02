import { API_URL } from "../config/api";

const REQUEST_TIMEOUT_MS = 15_000;

type Channel = "phone" | "email";

type RecoveryPayload = {
  channel: Channel;
  identifier: string;
};

async function postRecovery<T>(path: string, payload: unknown): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${API_URL.replace(/\/+$/, "")}/auth/recovery/${path}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      },
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result?.mensagem || "Não foi possível concluir o pedido.",
      );
    }

    return result as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("A ligação demorou demasiado. Tenta novamente.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function requestRecovery(payload: RecoveryPayload) {
  return postRecovery<{ sucesso: boolean; mensagem: string }>(
    "request",
    payload,
  );
}

export function verifyRecovery(
  payload: RecoveryPayload & { code: string },
) {
  return postRecovery<{ sucesso: boolean; resetToken: string }>(
    "verify",
    payload,
  );
}

export function resetRecoveryPassword(
  resetToken: string,
  newPassword: string,
) {
  return postRecovery<{ sucesso: boolean; mensagem: string }>("reset", {
    resetToken,
    newPassword,
  });
}
