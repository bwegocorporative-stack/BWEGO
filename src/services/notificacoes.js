import { io } from "socket.io-client";

import { API_URL } from "../config/api";
import { obterToken } from "./authSession";

async function requisitarNotificacoes(path, method = "GET") {
  const token = await obterToken();
  if (!token) {
    throw new Error("Inicia sessão para consultar as notificações.");
  }

  const response = await fetch(
    `${API_URL.replace(/\/+$/, "")}/notificacoes${path}`,
    {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result?.mensagem || "Não foi possível carregar as notificações.",
    );
  }

  return result;
}

export async function obterNotificacoes() {
  return requisitarNotificacoes("");
}

export async function obterContagemNotificacoes() {
  return requisitarNotificacoes("/contagem");
}

export async function marcarNotificacoesComoLidas() {
  return requisitarNotificacoes("/lidas", "PATCH");
}

export async function ligarNotificacoes(onNotification) {
  const token = await obterToken();
  if (!token) {
    return () => {};
  }

  const socket = io(API_URL.replace(/\/api\/?$/, ""), {
    auth: { token },
  });
  socket.on("usuario:notificacao", onNotification);

  return () => socket.disconnect();
}
