import { API_URL } from "../config/api";
import { obterToken } from "./authSession";

async function requisitar(caminho, opcoes = {}) {
  const token = await obterToken();
  if (!token) {
    throw new Error("Inicia sessão para aceder ao Bwé Market.");
  }

  const resposta = await fetch(`${API_URL}${caminho}`, {
    ...opcoes,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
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
      resultado.mensagem || "Não foi possível concluir o pedido ao mercado."
    );
  }
  return resultado;
}

export async function listarEmpresasMarket(pesquisa = "", tiposEmpresa = []) {
  const tipos = [...new Set(tiposEmpresa)];
  const tiposParaConsultar = tipos.length ? tipos : [null];
  const resultados = await Promise.all(
    tiposParaConsultar.map(async (tipoEmpresa) => {
      const parametros = new URLSearchParams({ ativo: "1" });
      if (tipoEmpresa) parametros.set("tipo_empresa", tipoEmpresa);
      if (pesquisa.trim()) parametros.set("pesquisa", pesquisa.trim());
      const resultado = await requisitar(`/parceiros?${parametros.toString()}`);
      return resultado.parceiros || [];
    })
  );
  return [...new Map(resultados.flat().map((parceiro) => [String(parceiro.id), parceiro])).values()];
}

export async function listarProdutosMarket(parceiroId, pesquisa = "") {
  const parametros = new URLSearchParams({
    parceiro_id: String(parceiroId),
    ativo: "1",
    pagina: "1",
    limite: "100",
  });
  if (pesquisa.trim()) parametros.set("pesquisa", pesquisa.trim());
  const resultado = await requisitar(`/produtos?${parametros.toString()}`);
  return resultado.produtos || [];
}

export async function finalizarCompraMarket(dados) {
  const resultado = await requisitar("/market/pedidos", {
    method: "POST",
    body: JSON.stringify(dados),
  });
  return resultado.pedido;
}

export async function listarComprasMarket() {
  const resultado = await requisitar("/market/pedidos");
  return resultado.pedidos || [];
}
