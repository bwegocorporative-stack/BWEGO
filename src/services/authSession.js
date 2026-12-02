
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { File as ExpoFile } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

import { API_URL } from '../config/api';

// ==========================================
// CHAVES DE ARMAZENAMENTO
// ==========================================

const TOKEN_KEY = 'bwego.authToken';
const USER_KEY = 'bwego.authUser';
const PICKER_SESSION_KEY = 'bwego.pickerSession';
const REMEMBER_SESSION_KEY = 'bwego.rememberSession';

// ==========================================
// CACHE DA SESSÃO
// ==========================================

let tokenCache = null;
let userCache = null;
let lembrarSessaoCache = false;

// ==========================================
// UTILITÁRIOS
// ==========================================

function construirUrl(endpoint) {
  if (!API_URL) {
    throw new Error('A URL da API não está configurada.');
  }

  return `${API_URL.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`;
}

async function interpretarResposta(resposta) {
  const texto = await resposta.text();

  if (!texto) {
    return {};
  }

  try {
    return JSON.parse(texto);
  } catch {
    return {
      mensagem: texto || 'Resposta inválida do servidor.',
    };
  }
}

function criarErro(resultado, mensagemPadrao, status) {
  const erro = new Error(
    resultado?.mensagem || mensagemPadrao
  );

  erro.status = status;

  return erro;
}

function guardarUsuarioWeb(usuario) {
  if (typeof window === 'undefined') {
    return;
  }

  const armazenamento = window.sessionStorage.getItem(TOKEN_KEY)
    ? window.sessionStorage
    : window.localStorage;

  armazenamento.setItem(USER_KEY, JSON.stringify(usuario));
}

async function guardarUsuario(usuario) {
  if (Platform.OS === 'web') {
    guardarUsuarioWeb(usuario);
    return;
  }

  await SecureStore.setItemAsync(
    USER_KEY,
    JSON.stringify(usuario)
  );
}

// ==========================================
// GUARDAR SESSÃO
// ==========================================

export async function guardarSessao(token, usuario, lembrarSessao) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token de autenticação inválido.');
  }

  if (!usuario || typeof usuario !== 'object') {
    throw new Error('Dados do utilizador inválidos.');
  }

  const manterSessao = Boolean(lembrarSessao);

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      const armazenamento = manterSessao
        ? window.localStorage
        : window.sessionStorage;

      const outroArmazenamento = manterSessao
        ? window.sessionStorage
        : window.localStorage;

      outroArmazenamento.removeItem(TOKEN_KEY);
      outroArmazenamento.removeItem(USER_KEY);

      armazenamento.setItem(TOKEN_KEY, token);
      armazenamento.setItem(USER_KEY, JSON.stringify(usuario));
    }
  } else {
    await SecureStore.deleteItemAsync(PICKER_SESSION_KEY);

    if (manterSessao) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);

      await SecureStore.setItemAsync(
        USER_KEY,
        JSON.stringify(usuario)
      );

      await SecureStore.setItemAsync(
        REMEMBER_SESSION_KEY,
        'true'
      );
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);

      await SecureStore.setItemAsync(
        REMEMBER_SESSION_KEY,
        'false'
      );
    }
  }

  // Actualizar o cache depois de guardar os dados.
  tokenCache = token;
  userCache = usuario;
  lembrarSessaoCache = manterSessao;
}

// ==========================================
// PREPARAR SESSÃO PARA ABRIR A GALERIA
// ==========================================

export async function prepararSessaoParaGaleria() {
  if (Platform.OS === 'web') {
    return;
  }

  const sessaoGuardada = await SecureStore.getItemAsync(
    REMEMBER_SESSION_KEY
  );

  const sessaoLembrada =
    lembrarSessaoCache || sessaoGuardada === 'true';

  if (sessaoLembrada) {
    return;
  }

  const token = await obterToken();

  if (!token) {
    throw new Error(
      'Não existe uma sessão activa para actualizar a fotografia.'
    );
  }

  const usuario = await obterUsuario();

  // Guardar temporariamente a sessão para sobreviver
  // ao encerramento do processo Android durante a galeria.
  await SecureStore.setItemAsync(TOKEN_KEY, token);

  if (usuario) {
    await SecureStore.setItemAsync(
      USER_KEY,
      JSON.stringify(usuario)
    );
  }

  // Marcar apenas depois de guardar os dados.
  await SecureStore.setItemAsync(
    PICKER_SESSION_KEY,
    'true'
  );
}

// ==========================================
// LIMPAR SESSÃO TEMPORÁRIA DA GALERIA
// ==========================================

export async function limparSessaoTemporariaGaleria() {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const sessaoTemporaria = await SecureStore.getItemAsync(
      PICKER_SESSION_KEY
    );

    if (sessaoTemporaria !== 'true') {
      return;
    }

    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    await SecureStore.deleteItemAsync(PICKER_SESSION_KEY);

    // Não limpar tokenCache e userCache:
    // a sessão continua disponível em memória enquanto
    // a aplicação permanecer aberta.
  } catch (erro) {
    console.warn(
      'Erro ao limpar sessão temporária da galeria:',
      erro
    );
  }
}

// ==========================================
// OBTER TOKEN
// ==========================================

export async function obterToken() {
  if (tokenCache) {
    return tokenCache;
  }

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return null;
    }

    tokenCache =
      window.sessionStorage.getItem(TOKEN_KEY) ||
      window.localStorage.getItem(TOKEN_KEY);

    return tokenCache;
  }

  tokenCache = await SecureStore.getItemAsync(TOKEN_KEY);

  return tokenCache;
}

// ==========================================
// OBTER UTILIZADOR
// ==========================================

export async function obterUsuario() {
  if (userCache) {
    return userCache;
  }

  let usuarioGuardado = null;

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return null;
    }

    usuarioGuardado =
      window.sessionStorage.getItem(USER_KEY) ||
      window.localStorage.getItem(USER_KEY);
  } else {
    usuarioGuardado = await SecureStore.getItemAsync(USER_KEY);
  }

  if (!usuarioGuardado) {
    return null;
  }

  try {
    userCache = JSON.parse(usuarioGuardado);
    return userCache;
  } catch {
    console.warn('Os dados guardados do utilizador são inválidos.');
    return null;
  }
}

// ==========================================
// CARREGAR PERFIL
// ==========================================

export async function carregarPerfilUsuario() {
  const token = await obterToken();

  if (!token) {
    return null;
  }

  const resposta = await fetch(
    construirUrl('/usuarios/perfil'),
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const resultado = await interpretarResposta(resposta);

  if (resposta.status === 401) {
    await terminarSessao();
  }

  if (!resposta.ok) {
    throw criarErro(
      resultado,
      'Não foi possível carregar o perfil.',
      resposta.status
    );
  }

  if (!resultado.usuario) {
    throw new Error('O servidor não devolveu os dados do utilizador.');
  }

  userCache = resultado.usuario;

  await guardarUsuario(userCache);

  return userCache;
}

// ==========================================
// ACTUALIZAR PERFIL
// ==========================================

export async function atualizarPerfilUsuario(dados) {
  const token = await obterToken();

  if (!token) {
    return null;
  }

  const resposta = await fetch(
    construirUrl('/usuarios/perfil'),
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dados),
    }
  );

  const resultado = await interpretarResposta(resposta);

  if (resposta.status === 401) {
    await terminarSessao();
  }

  if (!resposta.ok) {
    throw criarErro(
      resultado,
      'Não foi possível actualizar o perfil.',
      resposta.status
    );
  }

  if (!resultado.usuario) {
    throw new Error('O servidor não devolveu o perfil actualizado.');
  }

  userCache = resultado.usuario;

  await guardarUsuario(userCache);

  return userCache;
}

// ==========================================
// ACTUALIZAR FOTO DE PERFIL
// ==========================================

export async function atualizarFotoPerfil(foto) {
  const token = await obterToken();

  if (!token) {
    throw new Error(
      'A sessão não está disponível. Inicia sessão novamente antes de alterar a fotografia.'
    );
  }

  if (!foto || !foto.uri) {
    throw new Error(
      'Não foi possível ler a imagem seleccionada.'
    );
  }

  const dados = new FormData();

  if (Platform.OS === 'web') {
    if (!foto.file) {
      throw new Error(
        'Não foi possível obter o ficheiro da fotografia.'
      );
    }

    dados.append(
      'foto',
      foto.file,
      foto.fileName || 'perfil.jpg'
    );
  } else {
    // Utilizar a API File do Expo para ler a imagem local.
    const arquivo = new ExpoFile(foto.uri);

    dados.append(
      'foto',
      arquivo,
      foto.fileName || arquivo.name || 'perfil.jpg'
    );
  }

  const resposta = await expoFetch(
    construirUrl('/usuarios/perfil/foto'),
    {
      method: 'PUT',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: dados,
    }
  );

  const resultado = await interpretarResposta(resposta);

  if (resposta.status === 401) {
    await terminarSessao();
  }

  if (!resposta.ok) {
    throw criarErro(
      resultado,
      'Não foi possível actualizar a fotografia de perfil.',
      resposta.status
    );
  }

  if (!resultado.usuario) {
    throw new Error(
      'O servidor não devolveu os dados actualizados do utilizador.'
    );
  }

  userCache = resultado.usuario;

  await guardarUsuario(userCache);

  return userCache;
}

// ==========================================
// ALTERAR PALAVRA-PASSE
// ==========================================

export async function alterarPalavraPasse(dados) {
  const token = await obterToken();

  if (!token) {
    return null;
  }

  const resposta = await fetch(
    construirUrl('/usuarios/alterar-senha'),
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dados),
    }
  );

  const resultado = await interpretarResposta(resposta);

  if (resposta.status === 401) {
    await terminarSessao();
  }

  if (!resposta.ok) {
    throw criarErro(
      resultado,
      'Não foi possível alterar a palavra-passe.',
      resposta.status
    );
  }

  return resultado;
}

// ==========================================
// TERMINAR SESSÃO
// ==========================================

export async function terminarSessao() {
  tokenCache = null;
  userCache = null;
  lembrarSessaoCache = false;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(USER_KEY);

      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    }

    return;
  }

  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
    SecureStore.deleteItemAsync(PICKER_SESSION_KEY),
    SecureStore.deleteItemAsync(REMEMBER_SESSION_KEY),
  ]);
}
