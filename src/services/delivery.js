import { Platform } from "react-native";
import { File as ExpoFile } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { API_URL } from "../config/api";
import { obterToken } from "./authSession";

async function requisitar(caminho, opcoes = {}) {
  const token = await obterToken();
  if (!token) {
    throw new Error("Inicia sessão para pedir ao Bwé Delivery.");
  }

  const enviarMultipart =
    Platform.OS !== "web" &&
    typeof FormData !== "undefined" &&
    opcoes.body instanceof FormData;
  const requisitarHttp = enviarMultipart ? expoFetch : fetch;
  const resposta = await requisitarHttp(`${API_URL}${caminho}`, {
    ...opcoes,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(opcoes.body &&
      !(typeof FormData !== "undefined" && opcoes.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...opcoes.headers,
    },
  });

  let resultado;
  try {
    resultado = await resposta.json();
  } catch {
    throw new Error("O servidor devolveu uma resposta inválida.");
  }
  if (!resposta.ok) {
    throw new Error(
      resultado.mensagem || "Não foi possível concluir o pedido Delivery."
    );
  }
  return resultado;
}

async function criarFormulario(dados, foto) {
  if (!foto?.uri) {
    throw new Error("Seleciona uma fotografia do produto.");
  }

  const formulario = new FormData();
  Object.entries(dados).forEach(([chave, valor]) => {
    formulario.append(chave, valor);
  });

  if (Platform.OS === "web") {
    let ficheiro = foto.file;
    if (!ficheiro) {
      const resposta = await fetch(foto.uri);
      if (!resposta.ok) {
        throw new Error("Não foi possível ler a fotografia selecionada.");
      }
      ficheiro = await resposta.blob();
    }
    formulario.append("foto", ficheiro, foto.fileName || "produto.jpg");
  } else {
    const ficheiro = new ExpoFile(foto.uri);
    formulario.append("foto", ficheiro, foto.fileName || ficheiro.name || "produto.jpg");
  }
  return formulario;
}

export async function criarSolicitacaoDelivery(dados, foto) {
  const formulario = await criarFormulario(dados, foto);
  const resultado = await requisitar("/delivery/pedidos", {
    method: "POST",
    body: formulario,
  });
  return resultado.pedido;
}

export async function listarSolicitacoesDelivery() {
  const resultado = await requisitar("/delivery/pedidos");
  return resultado.pedidos || [];
}

export async function responderPropostaDelivery(id, aceitar) {
  return requisitar(`/delivery/pedidos/${encodeURIComponent(id)}/responder`, {
    method: "PATCH",
    body: JSON.stringify({ aceitar }),
  });
}
