import { API_URL } from "../config/api";

const REQUEST_TIMEOUT_MS = 15_000;

async function postRegistration<T>(path: string, payload: unknown): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${API_URL.replace(/\/+$/, "")}/auth/registration/${path}`,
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
        result?.mensagem || "Não foi possível confirmar os contactos.",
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

export function requestRegistrationCodes(payload: {
  email: string;
  telefone: string;
}) {
  return postRegistration<{ sucesso: boolean; registrationId: string }>(
    "request-codes",
    payload,
  );
}

export function verifyRegistrationCodes(payload: {
  registrationId: string;
  email: string;
  telefone: string;
  emailCode: string;
  phoneCode: string;
}) {
  return postRegistration<{ sucesso: boolean; registrationToken: string }>(
    "verify-codes",
    payload,
  );
}
