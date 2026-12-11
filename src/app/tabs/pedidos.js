import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import {
  criarSolicitacaoDelivery,
  listarSolicitacoesDelivery,
  responderPropostaDelivery,
} from "../../services/delivery";
import { listarComprasMarket } from "../../services/market";

const FILTROS = [
  "Todos",
  "A aguardar aprovação",
  "A aguardar confirmação",
  "Confirmado",
  "Em preparação",
  "Pronto",
  "A aguardar motorista",
  "A caminho",
  "A aguardar pagamento",
  "Concluído",
  "Entregue",
  "Cancelado",
  "Reembolsado",
];

function estadoPedido(estado) {
  const estados = {
    aguardando_aprovacao: ["A aguardar aprovação", "#E89B35"],
    aguardando_confirmacao: ["A aguardar confirmação", "#5475CF"],
    em_preparacao: ["Em preparação", "#E89B35"],
    preparando: ["Em preparação", "#E89B35"],
    pronto: ["Pronto", "#E89B35"],
    aguardando_motorista: ["A aguardar motorista", "#E89B35"],
    a_caminho: ["A caminho", "#5475CF"],
    em_entrega: ["A caminho", "#5475CF"],
    pendente: ["A aguardar pagamento", "#E89B35"],
    confirmado: ["Confirmado", "#16A36A"],
    concluido: ["Concluído", "#16A36A"],
    entregue: ["Entregue", "#16A36A"],
    cancelado: ["Cancelado", "#E65B5B"],
    reembolsado: ["Reembolsado", "#777777"],
  };
  return estados[estado] || ["Em processamento", "#777777"];
}

function estadoPagamento(estado) {
  const estados = {
    pendente: "A aguardar pagamento",
    pago: "Pago",
    falhado: "Falhado",
    cancelado: "Cancelado",
    reembolsado: "Reembolsado",
  };
  return estados[estado] || "Não disponível";
}

function metodoPagamento(metodo) {
  const metodos = {
    carteira: "Bwé Wallet",
    multicaixa_express: "Multicaixa Express",
    transferencia: "Transferência bancária",
  };
  return metodos[metodo] || metodo;
}

function formatarKz(valor) {
  if (valor === null || valor === undefined || valor === "") return "A cotar";
  return `${Number(valor).toLocaleString("pt-AO")} Kz`;
}

function formatarData(valor) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime())
    ? "Data não disponível"
    : data.toLocaleString("pt-AO", { dateStyle: "medium", timeStyle: "short" });
}

export default function PedidosScreen() {
  const [pedidos, setPedidos] = useState([]);
  const [filtro, setFiltro] = useState("Todos");
  const [modalDelivery, setModalDelivery] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [nomeProduto, setNomeProduto] = useState("");
  const [descricaoProduto, setDescricaoProduto] = useState("");
  const [fotoProduto, setFotoProduto] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [aEnviar, setAEnviar] = useState(false);
  const [aResponderId, setAResponderId] = useState(null);
  const [erro, setErro] = useState("");

  const carregarPedidos = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const [solicitacoes, compras] = await Promise.all([
        listarSolicitacoesDelivery(),
        listarComprasMarket(),
      ]);
      const pedidosDelivery = solicitacoes.map((pedido) => ({
        ...pedido,
        servico: "Bwé Delivery",
        descricao: pedido.nome_produto,
        preco: pedido.preco,
        data: pedido.created_at,
        icon: "bicycle-outline",
        cor: "#16A36A",
        estadoLabel: estadoPedido(pedido.estado)[0],
        estadoCor: estadoPedido(pedido.estado)[1],
        tipo: "delivery",
      }));
      const pedidosMarket = compras.map((pedido) => {
        const [estadoLabel, estadoCor] = estadoPedido(pedido.estado);
        const farmacia = pedido.tipo === "farmacia";
        const descricao = (pedido.itens || [])
          .map((item) => `${item.quantidade} × ${item.nome}`)
          .join(", ");
        return {
          ...pedido,
          servico: farmacia ? "Bwé Farma" : "Bwé Market",
          descricao: descricao || pedido.parceiro_nome || "Compra de produtos",
          preco: pedido.valor_total,
          data: pedido.created_at,
          icon: farmacia ? "medkit-outline" : "cart-outline",
          cor: farmacia ? "#E89B35" : "#5475CF",
          estadoLabel:
            pedido.estado_pagamento === "pendente"
              ? "A aguardar pagamento"
              : estadoLabel,
          estadoCor:
            pedido.estado_pagamento === "pendente" ? "#E89B35" : estadoCor,
          tipo: "compra",
        };
      });
      setPedidos([...pedidosDelivery, ...pedidosMarket]);
    } catch (error) {
      setErro(error.message || "Não foi possível carregar os pedidos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregarPedidos();
    }, [carregarPedidos]),
  );

  const pedidosFiltrados = pedidos.filter((pedido) => {
    if (filtro === "Todos") return true;
    return pedido.estadoLabel === filtro;
  });

  const abrirServico = (servico) => {
    if (servico === "Delivery") {
      setErro("");
      setModalDelivery(true);
      return;
    }
    router.push({
      pathname: "/market",
      params: { tipo: servico === "Farmácia" ? "farmacia" : "mercado" },
    });
  };

  const abrirPedido = (pedido) => {
    setModalDelivery(false);
    setPedidoSelecionado(pedido);
  };

  const escolherFotoProduto = async () => {
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!resultado.canceled && resultado.assets?.[0]) {
        setFotoProduto(resultado.assets[0]);
      }
    } catch (error) {
      setErro(error.message || "Não foi possível abrir as fotografias.");
    }
  };

  const enviarSolicitacao = async () => {
    if (!nomeProduto.trim() || !descricaoProduto.trim() || !fotoProduto) {
      setErro("Indica o nome, a descrição e uma fotografia do produto.");
      return;
    }
    setAEnviar(true);
    setErro("");
    try {
      await criarSolicitacaoDelivery(
        {
          nome_produto: nomeProduto.trim(),
          descricao: descricaoProduto.trim(),
        },
        fotoProduto,
      );
      setNomeProduto("");
      setDescricaoProduto("");
      setFotoProduto(null);
      setModalDelivery(false);
      await carregarPedidos();
      Alert.alert(
        "Solicitação enviada",
        "O administrador irá analisar o pedido e enviar uma proposta de preço.",
      );
    } catch (error) {
      setErro(error.message || "Não foi possível enviar a solicitação.");
    } finally {
      setAEnviar(false);
    }
  };

  const responderProposta = async (pedido, aceitar) => {
    setAResponderId(String(pedido.id));
    setErro("");
    try {
      await responderPropostaDelivery(pedido.id, aceitar);
      await carregarPedidos();
      if (aceitar) {
        Alert.alert(
          "Pedido confirmado",
          "O pedido de Delivery entrou em preparação.",
        );
      }
    } catch (error) {
      setErro(error.message || "Não foi possível responder à proposta.");
    } finally {
      setAResponderId(null);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>BWÉ-GO</Text>
            <Text style={styles.title}>Os meus pedidos</Text>
            <Text style={styles.subtitle}>Acompanha as tuas encomendas.</Text>
          </View>

          <TouchableOpacity style={styles.notification}>
            <Ionicons name="notifications-outline" size={24} color="#101820" />
          </TouchableOpacity>
        </View>

        {/* RESUMO */}
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>
              {String(pedidos.length).padStart(1, "0")}
            </Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.summaryItem}>
            <Text style={[styles.summaryNumber, { color: "#E89B35" }]}>
              {String(
                pedidos.filter((pedido) =>
                  [
                    "A aguardar aprovação",
                    "A aguardar confirmação",
                    "Em preparação",
                    "A caminho",
                  ].includes(pedido.estadoLabel),
                ).length,
              ).padStart(1, "0")}
            </Text>
            <Text style={styles.summaryLabel}>Em curso</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.summaryItem}>
            <Text style={[styles.summaryNumber, { color: "#16A36A" }]}>
              {String(
                pedidos.filter((pedido) =>
                  ["Concluído", "Entregue"].includes(pedido.estadoLabel),
                )
                  .length,
              ).padStart(1, "0")}
            </Text>
            <Text style={styles.summaryLabel}>Concluídos</Text>
          </View>
        </View>

        {/* SERVIÇOS */}
        <Text style={styles.sectionTitle}>Os nossos serviços</Text>

        <View style={styles.services}>
          <TouchableOpacity
            style={styles.serviceCard}
            onPress={() => abrirServico("Delivery")}
          >
            <View style={[styles.serviceIcon, { backgroundColor: "#E5F5ED" }]}>
              <Ionicons name="bicycle-outline" size={25} color="#16A36A" />
            </View>
            <Text style={styles.serviceTitle}>Delivery</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.serviceCard}
            onPress={() => abrirServico("Farmácia")}
          >
            <View style={[styles.serviceIcon, { backgroundColor: "#FCEFE2" }]}>
              <Ionicons name="medkit-outline" size={25} color="#E89B35" />
            </View>
            <Text style={styles.serviceTitle}>Farmácia</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.serviceCard}
            onPress={() => abrirServico("Mercado")}
          >
            <View style={[styles.serviceIcon, { backgroundColor: "#E8EEFF" }]}>
              <Ionicons name="cart-outline" size={25} color="#5475CF" />
            </View>
            <Text style={styles.serviceTitle}>Mercado</Text>
          </TouchableOpacity>
        </View>

        {/* FILTROS */}
        <Text style={styles.sectionTitle}>Histórico de pedidos</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
        >
          <View style={styles.filters}>
            {FILTROS.map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setFiltro(item)}
                style={[
                  styles.filterButton,
                  filtro === item && styles.filterActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    filtro === item && styles.filterTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* LISTA DE PEDIDOS */}
        {erro ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{erro}</Text>
            <TouchableOpacity onPress={() => void carregarPedidos()}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : carregando ? (
          <ActivityIndicator
            style={styles.loading}
            size="large"
            color="#16A36A"
          />
        ) : pedidosFiltrados.length > 0 ? (
          pedidosFiltrados.map((pedido) => (
            <View key={`${pedido.tipo}-${pedido.id}`} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View
                  style={[
                    styles.orderIcon,
                    { backgroundColor: `${pedido.cor}18` },
                  ]}
                >
                  <Ionicons name={pedido.icon} size={27} color={pedido.cor} />
                </View>

                <View style={styles.orderInfo}>
                  <Text style={styles.orderTitle}>{pedido.servico}</Text>

                  <Text style={styles.orderDescription}>
                    {pedido.descricao}
                  </Text>

                  <Text style={styles.orderId}>Pedido #{pedido.id}</Text>
                </View>

                <View style={styles.orderAmount}>
                  <Text style={styles.orderAmountLabel}>
                    {pedido.estado_pagamento === "pago" ? "Total" : "A pagar"}
                  </Text>
                  <Text style={styles.orderPrice}>
                    {formatarKz(pedido.preco)}
                  </Text>
                </View>
              </View>

              {pedido.tipo === "delivery" && pedido.foto_url ? (
                <Image
                  source={{ uri: pedido.foto_url }}
                  style={styles.historyProductImage}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.divider} />

              <View style={styles.orderFooter}>
                <View style={styles.orderStatus}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: pedido.estadoCor },
                    ]}
                  />

                  <Text
                    style={[styles.statusText, { color: pedido.estadoCor }]}
                  >
                    {pedido.estadoLabel}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={() => abrirPedido(pedido)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver detalhes do pedido ${pedido.codigo_pedido || pedido.id}`}
                >
                  <Text style={styles.detailsText}>Ver pedido</Text>

                  <Ionicons name="chevron-forward" size={16} color="#16A36A" />
                </TouchableOpacity>
              </View>

              <Text style={styles.orderDate}>
                <Ionicons name="calendar-outline" size={12} color="#999" />{" "}
                {formatarData(pedido.data)}
              </Text>
              {pedido.tipo === "delivery" &&
              pedido.estado === "aguardando_confirmacao" ? (
                <View style={styles.proposalBox}>
                  <Text style={styles.proposalTitle}>
                    Proposta do Bwé Delivery
                  </Text>
                  {!!pedido.resposta_admin && (
                    <Text style={styles.proposalText}>
                      {pedido.resposta_admin}
                    </Text>
                  )}
                  <Text style={styles.proposalPrice}>
                    Preço: {formatarKz(pedido.preco)}
                  </Text>
                  <View style={styles.proposalActions}>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      disabled={aResponderId === String(pedido.id)}
                      onPress={() => void responderProposta(pedido, true)}
                    >
                      <Text style={styles.acceptButtonText}>
                        Confirmar pedido
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.declineButton}
                      disabled={aResponderId === String(pedido.id)}
                      onPress={() => void responderProposta(pedido, false)}
                    >
                      <Text style={styles.declineButtonText}>Recusar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={55} color="#BBBBBB" />

            <Text style={styles.emptyTitle}>Nenhum pedido encontrado</Text>

            <Text style={styles.emptyDescription}>
              Ainda não tens pedidos nesta categoria.
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={modalDelivery}
        transparent
        animationType="slide"
        onRequestClose={() => !aEnviar && setModalDelivery(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.deliverySheet}
            contentContainerStyle={styles.deliveryContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Pedir por Delivery</Text>
                <Text style={styles.modalSubtitle}>
                  Envia os detalhes para receber uma proposta de preço.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalDelivery(false)}
                disabled={aEnviar}
                accessibilityRole="button"
                accessibilityLabel="Fechar pedido Delivery"
              >
                <Ionicons
                  name="close-circle-outline"
                  size={27}
                  color="#667085"
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.fieldLabel}>Nome do produto</Text>
            <TextInput
              style={styles.formInput}
              value={nomeProduto}
              onChangeText={setNomeProduto}
              placeholder="Ex.: encomenda ou produto"
              placeholderTextColor="#98A2B3"
              maxLength={200}
            />
            <Text style={styles.fieldLabel}>Descrição</Text>
            <TextInput
              style={[styles.formInput, styles.descriptionInput]}
              value={descricaoProduto}
              onChangeText={setDescricaoProduto}
              placeholder="Descreve o produto e as informações importantes"
              placeholderTextColor="#98A2B3"
              multiline
              textAlignVertical="top"
              maxLength={3000}
            />
            <Text style={styles.fieldLabel}>Fotografia do produto</Text>
            <TouchableOpacity
              style={styles.photoButton}
              onPress={() => void escolherFotoProduto()}
              accessibilityRole="button"
            >
              <Ionicons name="camera-outline" size={21} color="#16A36A" />
              <Text style={styles.photoButtonText}>
                {fotoProduto ? "Alterar fotografia" : "Escolher fotografia"}
              </Text>
            </TouchableOpacity>
            {fotoProduto?.uri ? (
              <Image
                source={{ uri: fotoProduto.uri }}
                style={styles.productPreview}
                resizeMode="cover"
              />
            ) : null}
            {erro ? <Text style={styles.errorText}>{erro}</Text> : null}
            <TouchableOpacity
              style={[styles.submitButton, aEnviar && styles.disabledButton]}
              onPress={() => void enviarSolicitacao()}
              disabled={aEnviar}
              accessibilityRole="button"
            >
              {aEnviar ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Enviar solicitação</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={Boolean(pedidoSelecionado)}
        transparent
        animationType="slide"
        onRequestClose={() => setPedidoSelecionado(null)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            style={styles.deliverySheet}
            contentContainerStyle={styles.deliveryContent}
          >
            {pedidoSelecionado ? (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.detailHeading}>
                    <View
                      style={[
                        styles.serviceIcon,
                        { backgroundColor: `${pedidoSelecionado.cor}18` },
                      ]}
                    >
                      <Ionicons
                        name={pedidoSelecionado.icon}
                        size={24}
                        color={pedidoSelecionado.cor}
                      />
                    </View>
                    <View style={styles.detailHeadingText}>
                      <Text style={styles.modalTitle}>
                        {pedidoSelecionado.servico}
                      </Text>
                      <Text style={styles.modalSubtitle}>
                        Pedido {pedidoSelecionado.codigo_pedido || `#${pedidoSelecionado.id}`}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => setPedidoSelecionado(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Fechar detalhes do pedido"
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={27}
                      color="#667085"
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.detailStatus}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: pedidoSelecionado.estadoCor },
                    ]}
                  />
                  <Text
                    style={[
                      styles.detailStatusText,
                      { color: pedidoSelecionado.estadoCor },
                    ]}
                  >
                    {pedidoSelecionado.estadoLabel}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Data do pedido</Text>
                  <Text style={styles.detailValue}>
                    {formatarData(pedidoSelecionado.data)}
                  </Text>
                </View>

                {pedidoSelecionado.tipo === "delivery" ? (
                  <>
                    {pedidoSelecionado.foto_url ? (
                      <Image
                        source={{ uri: pedidoSelecionado.foto_url }}
                        style={styles.detailProductImage}
                        resizeMode="cover"
                      />
                    ) : null}
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Produto</Text>
                      <Text style={styles.detailValue}>
                        {pedidoSelecionado.nome_produto}
                      </Text>
                    </View>
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Descrição</Text>
                      <Text style={styles.detailValue}>
                        {pedidoSelecionado.descricao || "Sem descrição adicional."}
                      </Text>
                    </View>
                    {pedidoSelecionado.resposta_admin ? (
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>Mensagem do Bwé Delivery</Text>
                        <Text style={styles.detailValue}>
                          {pedidoSelecionado.resposta_admin}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.detailTotalRow}>
                      <Text style={styles.detailLabel}>Preço proposto</Text>
                      <Text style={styles.detailTotal}>
                        {formatarKz(pedidoSelecionado.preco)}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Empresa</Text>
                      <Text style={styles.detailValue}>
                        {pedidoSelecionado.parceiro_nome || "Não identificada"}
                      </Text>
                    </View>
                    <Text style={styles.detailSectionTitle}>Produtos</Text>
                    {(pedidoSelecionado.itens || []).map((item, index) => (
                      <View
                        key={`${item.produto_id || item.nome}-${index}`}
                        style={styles.detailItem}
                      >
                        <View style={styles.detailItemInfo}>
                          <Text style={styles.detailValue}>
                            {item.quantidade} × {item.nome}
                          </Text>
                          <Text style={styles.detailLabel}>
                            {formatarKz(item.preco_unitario)} cada
                          </Text>
                        </View>
                        <Text style={styles.detailItemTotal}>
                          {formatarKz(item.subtotal)}
                        </Text>
                      </View>
                    ))}
                    {pedidoSelecionado.endereco_entrega ? (
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>Endereço de entrega</Text>
                        <Text style={styles.detailValue}>
                          {pedidoSelecionado.endereco_entrega}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.detailSection}>
                      <Text style={styles.detailLabel}>Pagamento</Text>
                      <Text style={styles.detailValue}>
                        {estadoPagamento(pedidoSelecionado.estado_pagamento)}
                        {pedidoSelecionado.metodo_pagamento
                          ? ` · ${metodoPagamento(pedidoSelecionado.metodo_pagamento)}`
                          : ""}
                      </Text>
                    </View>
                    {pedidoSelecionado.referencia ? (
                      <View style={styles.detailSection}>
                        <Text style={styles.detailLabel}>Referência</Text>
                        <Text style={styles.detailValue}>
                          {pedidoSelecionado.referencia}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.detailTotalRow}>
                      <Text style={styles.detailLabel}>Total</Text>
                      <Text style={styles.detailTotal}>
                        {formatarKz(pedidoSelecionado.valor_total)}
                      </Text>
                    </View>
                  </>
                )}
              </>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
  },

  header: {
    marginTop: 55,
    marginBottom: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brand: {
    fontSize: 11,
    fontWeight: "900",
    color: "#16A36A",
    letterSpacing: 2,
  },

  title: {
    fontSize: 24,
    fontWeight: "900",
    color: "#101820",
    marginTop: 5,
  },

  subtitle: {
    fontSize: 12,
    color: "#888",
    marginTop: 6,
  },

  notification: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#F4F6F5",
    justifyContent: "center",
    alignItems: "center",
  },

  summary: {
    flexDirection: "row",
    backgroundColor: "#F8FAF9",
    borderRadius: 20,
    paddingVertical: 22,
    justifyContent: "space-around",
    alignItems: "center",
  },

  summaryItem: {
    alignItems: "center",
    flex: 1,
  },

  summaryNumber: {
    fontSize: 23,
    fontWeight: "900",
    color: "#101820",
  },

  summaryLabel: {
    fontSize: 11,
    color: "#888",
    marginTop: 6,
  },

  separator: {
    height: 40,
    width: 1,
    backgroundColor: "#E5E5E5",
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#101820",
    marginTop: 28,
    marginBottom: 15,
  },

  services: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },

  serviceCard: {
    flex: 1,
    backgroundColor: "#F8FAF9",
    borderRadius: 17,
    paddingVertical: 16,
    alignItems: "center",
  },

  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  serviceTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#101820",
    marginTop: 10,
  },

  filterScroll: {
    flexGrow: 0,
    marginBottom: 18,
  },

  filters: {
    flexDirection: "row",
    gap: 8,
  },

  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#F4F6F5",
  },

  filterActive: {
    backgroundColor: "#16A36A",
  },

  filterText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#777",
  },

  filterTextActive: {
    color: "#FFFFFF",
  },

  orderCard: {
    borderWidth: 1,
    borderColor: "#EEEEEE",
    borderRadius: 18,
    padding: 15,
    marginBottom: 15,
    backgroundColor: "#FFFFFF",
  },

  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  orderIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  orderInfo: {
    flex: 1,
    marginLeft: 12,
  },

  orderTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#101820",
  },

  orderDescription: {
    fontSize: 11,
    color: "#777",
    marginTop: 4,
  },

  orderId: {
    fontSize: 10,
    color: "#999",
    marginTop: 5,
  },

  orderPrice: {
    fontSize: 12,
    fontWeight: "900",
    color: "#101820",
    marginTop: 3,
  },
  orderAmount: {
    alignItems: "flex-end",
  },
  orderAmountLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#777",
  },
  historyProductImage: {
    width: "100%",
    height: 170,
    borderRadius: 13,
    marginTop: 12,
    backgroundColor: "#F4F6F5",
  },

  divider: {
    height: 1,
    backgroundColor: "#EEEEEE",
    marginVertical: 13,
  },

  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  orderStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 10,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },

  detailsButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  detailsText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#16A36A",
  },

  orderDate: {
    fontSize: 10,
    color: "#999",
    marginTop: 13,
  },

  empty: {
    alignItems: "center",
    paddingVertical: 45,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#101820",
    marginTop: 15,
  },

  emptyDescription: {
    fontSize: 12,
    color: "#888",
    marginTop: 7,
  },
  loading: {
    marginVertical: 36,
  },
  errorBox: {
    padding: 14,
    marginBottom: 14,
    borderRadius: 12,
    backgroundColor: "#FEF3F2",
  },
  errorText: {
    color: "#B42318",
    fontSize: 12,
    lineHeight: 18,
  },
  retryText: {
    color: "#16A36A",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 8,
  },
  proposalBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 13,
    backgroundColor: "#F4F8F5",
  },
  proposalTitle: {
    color: "#101820",
    fontSize: 13,
    fontWeight: "900",
  },
  proposalText: {
    color: "#667085",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 6,
  },
  proposalPrice: {
    color: "#16A36A",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 8,
  },
  proposalActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  acceptButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    backgroundColor: "#16A36A",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  acceptButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  declineButton: {
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#E65B5B",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 13,
  },
  declineButtonText: {
    color: "#C03939",
    fontSize: 11,
    fontWeight: "800",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(16, 24, 32, 0.45)",
  },
  deliverySheet: {
    maxHeight: "92%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  deliveryContent: {
    padding: 20,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 18,
  },
  modalTitle: {
    color: "#101820",
    fontSize: 20,
    fontWeight: "900",
  },
  modalSubtitle: {
    color: "#777",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  detailHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  detailHeadingText: {
    flex: 1,
  },
  detailStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F8FAF9",
    marginBottom: 8,
  },
  detailStatusText: {
    fontSize: 13,
    fontWeight: "900",
  },
  detailSection: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF0F2",
  },
  detailSectionTitle: {
    color: "#101820",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 16,
    marginBottom: 5,
  },
  detailLabel: {
    color: "#667085",
    fontSize: 11,
    fontWeight: "700",
  },
  detailValue: {
    color: "#101820",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  detailProductImage: {
    width: "100%",
    height: 190,
    borderRadius: 13,
    marginVertical: 10,
    backgroundColor: "#F4F6F5",
  },
  detailItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF0F2",
  },
  detailItemInfo: {
    flex: 1,
  },
  detailItemTotal: {
    color: "#101820",
    fontSize: 12,
    fontWeight: "800",
  },
  detailTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
  },
  detailTotal: {
    color: "#16A36A",
    fontSize: 16,
    fontWeight: "900",
  },
  fieldLabel: {
    color: "#344054",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 7,
    marginTop: 12,
  },
  formInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#E4E7EC",
    borderRadius: 12,
    paddingHorizontal: 12,
    color: "#101820",
    backgroundColor: "#FFFFFF",
  },
  descriptionInput: {
    minHeight: 105,
    paddingTop: 12,
  },
  photoButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#D0E8D9",
    borderRadius: 12,
    backgroundColor: "#F4FAF6",
  },
  photoButtonText: {
    color: "#16804A",
    fontSize: 12,
    fontWeight: "800",
  },
  productPreview: {
    width: "100%",
    height: 190,
    borderRadius: 13,
    marginTop: 12,
  },
  submitButton: {
    minHeight: 49,
    borderRadius: 13,
    backgroundColor: "#16A36A",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.65,
  },
});
