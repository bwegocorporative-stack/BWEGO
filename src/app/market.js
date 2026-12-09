import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  finalizarCompraMarket,
  listarComprasMarket,
  listarEmpresasMarket,
  listarProdutosMarket,
} from "../services/market";

function formatarKz(valor) {
  const numero = Number(valor || 0);
  return `${Number.isFinite(numero) ? numero.toLocaleString("pt-AO") : "0"} Kz`;
}

export default function MarketScreen() {
  const { tipo } = useLocalSearchParams();
  const tiposEmpresa = useMemo(
    () =>
      tipo === "farmacia"
        ? ["farmacia"]
        : tipo === "mercado"
          ? ["supermercado", "mercearia", "loja"]
          : [],
    [tipo]
  );
  const [empresas, setEmpresas] = useState([]);
  const [empresa, setEmpresa] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [carrinho, setCarrinho] = useState({});
  const [compras, setCompras] = useState([]);
  const [pesquisa, setPesquisa] = useState("");
  const [versaoPesquisa, setVersaoPesquisa] = useState(0);
  const [modo, setModo] = useState("lojas");
  const [checkoutAberto, setCheckoutAberto] = useState(false);
  const [endereco, setEndereco] = useState("");
  const [metodo, setMetodo] = useState("carteira");
  const [referenciaPendente, setReferenciaPendente] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [aCarregarProdutos, setACarregarProdutos] = useState(false);
  const [aFinalizar, setAFinalizar] = useState(false);
  const [erro, setErro] = useState("");

  const carregarEmpresas = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setEmpresas(await listarEmpresasMarket("", tiposEmpresa));
    } catch (error) {
      setErro(error.message || "Não foi possível carregar as empresas.");
    } finally {
      setCarregando(false);
    }
  }, [tiposEmpresa]);

  const carregarCompras = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setCompras(await listarComprasMarket());
    } catch (error) {
      setErro(error.message || "Não foi possível carregar o histórico.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (modo === "historico") {
        void carregarCompras();
      } else if (!empresa) {
        void carregarEmpresas();
      }
    }, [carregarCompras, carregarEmpresas, empresa, modo])
  );

  useEffect(() => {
    if (!empresa) return;
    let ativo = true;
    listarProdutosMarket(empresa.id, pesquisa)
      .then((resultado) => {
        if (ativo) setProdutos(resultado);
      })
      .catch((error) => {
        if (ativo) setErro(error.message || "Não foi possível carregar os produtos.");
      })
      .finally(() => {
        if (ativo) setACarregarProdutos(false);
      });
    return () => {
      ativo = false;
    };
  }, [empresa, pesquisa, versaoPesquisa]);

  const itensCarrinho = useMemo(
    () =>
      Object.entries(carrinho)
        .map(([id, quantidade]) => {
          const produto = produtos.find((item) => String(item.id) === id);
          return produto ? { produto, quantidade } : null;
        })
        .filter(Boolean),
    [carrinho, produtos]
  );
  const subtotal = itensCarrinho.reduce(
    (total, item) =>
      total +
      Number(item.produto.preco_promocional || item.produto.preco || 0) *
        item.quantidade,
    0
  );
  const quantidadeCarrinho = Object.values(carrinho).reduce(
    (total, quantidade) => total + quantidade,
    0
  );

  const alterarQuantidade = (produtoId, delta) => {
    setCarrinho((atual) => {
      const novaQuantidade = (atual[String(produtoId)] || 0) + delta;
      const proximo = { ...atual };
      if (novaQuantidade <= 0) {
        delete proximo[String(produtoId)];
      } else {
        proximo[String(produtoId)] = novaQuantidade;
      }
      return proximo;
    });
  };

  const confirmarCompra = async () => {
    if (!endereco.trim()) {
      Alert.alert("Endereço obrigatório", "Indica o endereço para entrega.");
      return;
    }
    if (!itensCarrinho.length) return;

    setAFinalizar(true);
    setErro("");
    try {
      const pedido = await finalizarCompraMarket({
        parceiro_id: empresa.id,
        endereco_entrega: endereco.trim(),
        metodo_pagamento: metodo,
        itens: itensCarrinho.map(({ produto, quantidade }) => ({
          produto_id: produto.id,
          quantidade,
        })),
      });
      setCarrinho({});
      setCheckoutAberto(false);
      if (pedido.estado_pagamento === "pago") {
        Alert.alert(
          "Compra concluída",
          `Pedido ${pedido.codigo_pedido} pago com Bwé Go Wallet.`
        );
      } else {
        setReferenciaPendente({
          codigo: pedido.codigo_pedido,
          referencia: pedido.referencia,
          total: pedido.valor_total,
        });
      }
      setModo("historico");
      setEmpresa(null);
      try {
        setCompras(await listarComprasMarket());
      } catch {
        setErro(
          "A compra foi criada, mas não foi possível atualizar o histórico. Usa o botão de atualizar para tentar novamente."
        );
      }
    } catch (error) {
      setErro(error.message || "Não foi possível finalizar a compra.");
    } finally {
      setAFinalizar(false);
    }
  };

  const voltarLojas = () => {
    setEmpresa(null);
    setProdutos([]);
    setPesquisa("");
    setErro("");
    setModo("lojas");
  };

  const abrirEmpresa = (item) => {
    setEmpresa(item);
    setPesquisa("");
    setProdutos([]);
    setErro("");
    setACarregarProdutos(true);
  };

  const pesquisarProdutos = (valor) => {
    setPesquisa(valor);
    setErro("");
    setACarregarProdutos(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (empresa ? voltarLojas() : router.back())}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="arrow-back" size={21} color="#173B70" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.brand}>
            {tipo === "farmacia" ? "BWÉ FARMA" : "BWÉ MARKET"}
          </Text>
          <Text style={styles.title}>
            {modo === "historico"
              ? "As minhas compras"
              : empresa?.nome_comercial ||
                (tipo === "farmacia"
                  ? "Escolhe uma farmácia"
                  : tipo === "mercado"
                    ? "Escolhe um mercado ou loja"
                    : "Escolhe uma empresa")}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.historyButton, modo === "historico" && styles.activeHistory]}
          onPress={() => {
            setModo(modo === "historico" ? "lojas" : "historico");
            setEmpresa(null);
          }}
          accessibilityRole="button"
          accessibilityLabel="Alternar histórico de compras"
        >
          <Ionicons
            name={modo === "historico" ? "storefront-outline" : "receipt-outline"}
            size={21}
            color={modo === "historico" ? "#FFFFFF" : "#173B70"}
          />
        </TouchableOpacity>
      </View>

      {empresa && modo !== "historico" ? (
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color="#667085" />
          <TextInput
            style={styles.searchInput}
            value={pesquisa}
            onChangeText={pesquisarProdutos}
            placeholder="Pesquisar produtos"
            placeholderTextColor="#98A2B3"
            returnKeyType="search"
          />
        </View>
      ) : null}

      {erro ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{erro}</Text>
          <TouchableOpacity
            onPress={() =>
              modo === "historico"
                ? void carregarCompras()
                : empresa
                  ? setVersaoPesquisa((valor) => valor + 1)
                  : void carregarEmpresas()
            }
          >
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {carregando || aCarregarProdutos ? (
          <ActivityIndicator style={styles.loader} size="large" color="#173B70" />
        ) : modo === "historico" ? (
          compras.length ? (
            compras.map((pedido) => (
              <View key={pedido.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  {pedido.parceiro_logo ? (
                    <Image
                      source={{ uri: pedido.parceiro_logo }}
                      style={styles.companyLogo}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.companyLogoFallback}>
                      <Ionicons name="storefront-outline" size={21} color="#173B70" />
                    </View>
                  )}
                  <View style={styles.orderHeading}>
                    <Text style={styles.companyName}>
                      {pedido.parceiro_nome || "Empresa"}
                    </Text>
                    <Text style={styles.orderNumber}>
                      Compra #{pedido.codigo_pedido}
                    </Text>
                  </View>
                  <Text style={styles.orderTotal}>
                    {formatarKz(pedido.valor_total)}
                  </Text>
                </View>
                <View style={styles.divider} />
                {(pedido.itens || []).map((item) => (
                  <View key={`${pedido.id}-${item.produto_id}`} style={styles.historyItem}>
                    {item.imagem_url ? (
                      <Image
                        source={{ uri: item.imagem_url }}
                        style={styles.historyProductImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.historyProductFallback}>
                        <Ionicons name="cube-outline" size={17} color="#173B70" />
                      </View>
                    )}
                    <View style={styles.historyProductInfo}>
                      <Text style={styles.productName}>{item.nome}</Text>
                      <Text style={styles.muted}>
                        {item.quantidade} × {formatarKz(item.preco_unitario)}
                      </Text>
                    </View>
                    <Text style={styles.lineTotal}>{formatarKz(item.subtotal)}</Text>
                  </View>
                ))}
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.lineTotal}>{formatarKz(pedido.subtotal)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Estado do pagamento</Text>
                  <Text style={styles.paymentState}>
                    {pedido.estado_pagamento === "pago"
                      ? "Pago"
                      : "A aguardar confirmação"}
                  </Text>
                </View>
                {pedido.estado_pagamento !== "pago" && pedido.referencia ? (
                  <Text style={styles.referenceText}>
                    Referência: {pedido.referencia}
                  </Text>
                ) : null}
              </View>
            ))
          ) : (
            <View style={styles.empty}>
              <Ionicons name="receipt-outline" size={44} color="#AAB4C2" />
              <Text style={styles.emptyTitle}>Ainda não tens compras</Text>
              <Text style={styles.muted}>
                As compras concluídas e pendentes aparecerão aqui.
              </Text>
            </View>
          )
        ) : empresa ? (
          produtos.length ? (
            produtos.map((produto) => {
              const quantidade = carrinho[String(produto.id)] || 0;
              return (
                <View key={produto.id} style={styles.productCard}>
                  {produto.imagem_url ? (
                    <Image
                      source={{ uri: produto.imagem_url }}
                      style={styles.productImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.productImageFallback}>
                      <Ionicons name="cube-outline" size={25} color="#173B70" />
                    </View>
                  )}
                  <View style={styles.productDetails}>
                    <Text style={styles.productName}>{produto.nome}</Text>
                    {!!produto.descricao && (
                      <Text style={styles.muted} numberOfLines={2}>
                        {produto.descricao}
                      </Text>
                    )}
                    <Text style={styles.productPrice}>
                      {formatarKz(produto.preco_promocional || produto.preco)}
                    </Text>
                  </View>
                  {quantidade ? (
                    <View style={styles.quantityControl}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => alterarQuantidade(produto.id, -1)}
                        accessibilityRole="button"
                        accessibilityLabel={`Diminuir ${produto.nome}`}
                      >
                        <Ionicons name="remove" size={18} color="#173B70" />
                      </TouchableOpacity>
                      <Text style={styles.quantity}>{quantidade}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => alterarQuantidade(produto.id, 1)}
                        accessibilityRole="button"
                        accessibilityLabel={`Aumentar ${produto.nome}`}
                      >
                        <Ionicons name="add" size={18} color="#173B70" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => alterarQuantidade(produto.id, 1)}
                      accessibilityRole="button"
                      accessibilityLabel={`Adicionar ${produto.nome} ao carrinho`}
                    >
                      <Ionicons name="add" size={20} color="#173B70" />
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          ) : (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={42} color="#AAB4C2" />
              <Text style={styles.emptyTitle}>Nenhum produto encontrado</Text>
            </View>
          )
        ) : empresas.length ? (
          empresas.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.companyCard}
              onPress={() => abrirEmpresa(item)}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              {item.logo_url ? (
                <Image
                  source={{ uri: item.logo_url }}
                  style={styles.companyLogo}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.companyLogoFallback}>
                  <Ionicons name="storefront-outline" size={24} color="#173B70" />
                </View>
              )}
              <View style={styles.companyInfo}>
                <Text style={styles.companyName}>{item.nome_comercial}</Text>
                <Text style={styles.muted}>
                  {[item.municipio, item.provincia].filter(Boolean).join(", ") ||
                    item.tipo_empresa ||
                    "Empresa Bwé Market"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8995A6" />
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.empty}>
            <Ionicons name="storefront-outline" size={44} color="#AAB4C2" />
            <Text style={styles.emptyTitle}>Sem empresas disponíveis</Text>
            <Text style={styles.muted}>
              Tenta novamente mais tarde.
            </Text>
          </View>
        )}
      </ScrollView>

      {!!empresa && modo !== "historico" && quantidadeCarrinho > 0 ? (
        <TouchableOpacity
          style={styles.cartBar}
          onPress={() => setCheckoutAberto(true)}
          accessibilityRole="button"
        >
          <View style={styles.cartQuantity}>
            <Text style={styles.cartQuantityText}>{quantidadeCarrinho}</Text>
          </View>
          <Text style={styles.cartLabel}>Ver carrinho</Text>
          <Text style={styles.cartTotal}>{formatarKz(subtotal)}</Text>
          <Ionicons name="arrow-forward" size={19} color="#173B70" />
        </TouchableOpacity>
      ) : null}

      <Modal
        visible={checkoutAberto}
        transparent
        animationType="slide"
        onRequestClose={() => !aFinalizar && setCheckoutAberto(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.checkoutSheet}>
            <View style={styles.modalHeading}>
              <View>
                <Text style={styles.checkoutTitle}>Finalizar compra</Text>
                <Text style={styles.muted}>
                  {quantidadeCarrinho} produto(s) · {formatarKz(subtotal)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setCheckoutAberto(false)}
                disabled={aFinalizar}
                accessibilityRole="button"
                accessibilityLabel="Fechar checkout"
              >
                <Ionicons name="close-circle-outline" size={27} color="#667085" />
              </TouchableOpacity>
            </View>
            <Text style={styles.fieldLabel}>Endereço de entrega</Text>
            <TextInput
              style={[styles.addressInput, styles.multilineInput]}
              value={endereco}
              onChangeText={setEndereco}
              placeholder="Rua, bairro e município"
              placeholderTextColor="#98A2B3"
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.fieldLabel}>Método de pagamento</Text>
            {[
              { value: "carteira", label: "Bwé Wallet", icon: "wallet-outline" },
              { value: "multicaixa_express", label: "Multicaixa Express", icon: "phone-portrait-outline" },
            ].map((opcao) => (
              <TouchableOpacity
                key={opcao.value}
                style={[
                  styles.paymentOption,
                  metodo === opcao.value && styles.paymentOptionSelected,
                ]}
                onPress={() => setMetodo(opcao.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: metodo === opcao.value }}
              >
                <Ionicons name={opcao.icon} size={20} color="#173B70" />
                <Text style={styles.paymentOptionText}>{opcao.label}</Text>
                <Ionicons
                  name={metodo === opcao.value ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={metodo === opcao.value ? "#16A36A" : "#98A2B3"}
                />
              </TouchableOpacity>
            ))}
            {erro ? <Text style={styles.errorText}>{erro}</Text> : null}
            <TouchableOpacity
              style={[styles.checkoutButton, aFinalizar && styles.disabledButton]}
              onPress={() => void confirmarCompra()}
              disabled={aFinalizar}
              accessibilityRole="button"
            >
              {aFinalizar ? (
                <ActivityIndicator color="#173B70" />
              ) : (
                <Text style={styles.checkoutButtonText}>Confirmar compra</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!referenciaPendente}
        transparent
        animationType="fade"
        onRequestClose={() => setReferenciaPendente(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.referenceSheet}>
            <View style={styles.referenceIcon}>
              <Ionicons name="receipt-outline" size={28} color="#173B70" />
            </View>
            <Text style={styles.checkoutTitle}>Pagamento Multicaixa Express</Text>
            <Text style={styles.muted}>
              Compra #{referenciaPendente?.codigo}
            </Text>
            <Text style={styles.referenceAmount}>
              {formatarKz(referenciaPendente?.total)}
            </Text>
            <Text style={styles.referenceLabel}>Estado do pagamento</Text>
            <Text style={styles.referenceCode}>
              {referenciaPendente?.referencia || "A aguardar confirmação"}
            </Text>
            <Text style={styles.referenceNote}>
              O pedido ficará pendente até à confirmação do pagamento Multicaixa Express.
            </Text>
            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={() => setReferenciaPendente(null)}
              accessibilityRole="button"
            >
              <Text style={styles.checkoutButtonText}>Entendi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FB" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F4F8",
  },
  headerText: { flex: 1 },
  brand: { color: "#16A36A", fontSize: 10, fontWeight: "900", letterSpacing: 1.4 },
  title: { color: "#173B70", fontSize: 19, fontWeight: "900", marginTop: 3 },
  historyButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F4F8",
  },
  activeHistory: { backgroundColor: "#173B70" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5EAF1",
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 13,
  },
  searchInput: { flex: 1, height: 46, color: "#173B70", fontSize: 14 },
  content: { padding: 16, paddingBottom: 105, gap: 11 },
  loader: { marginTop: 32 },
  companyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 14,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
  },
  companyLogo: { width: 52, height: 52, borderRadius: 15, backgroundColor: "#EDF1F6" },
  companyLogoFallback: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF0FA",
  },
  companyInfo: { flex: 1, gap: 4 },
  companyName: { color: "#173B70", fontSize: 14, fontWeight: "900" },
  muted: { color: "#758195", fontSize: 11, lineHeight: 16 },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 11,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
  },
  productImage: { width: 70, height: 70, borderRadius: 13, backgroundColor: "#EDF1F6" },
  productImageFallback: {
    width: 70,
    height: 70,
    borderRadius: 13,
    backgroundColor: "#EAF0FA",
    alignItems: "center",
    justifyContent: "center",
  },
  productDetails: { flex: 1, gap: 4 },
  productName: { color: "#173B70", fontSize: 13, fontWeight: "800" },
  productPrice: { color: "#16A36A", fontSize: 13, fontWeight: "900", marginTop: 3 },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: "#FFF2C9",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  quantityButton: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#EAF0FA",
    alignItems: "center",
    justifyContent: "center",
  },
  quantity: { minWidth: 17, textAlign: "center", color: "#173B70", fontWeight: "900" },
  cartBar: {
    position: "absolute",
    bottom: 12,
    left: 16,
    right: 16,
    height: 58,
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 15,
    backgroundColor: "#F5B51B",
    elevation: 5,
  },
  cartQuantity: {
    width: 27,
    height: 27,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  cartQuantityText: { color: "#173B70", fontSize: 12, fontWeight: "900" },
  cartLabel: { flex: 1, color: "#173B70", fontSize: 14, fontWeight: "900" },
  cartTotal: { color: "#173B70", fontSize: 13, fontWeight: "900" },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 14,
    gap: 11,
  },
  orderHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  orderHeading: { flex: 1, gap: 3 },
  orderNumber: { color: "#758195", fontSize: 10 },
  orderTotal: { color: "#173B70", fontSize: 12, fontWeight: "900" },
  divider: { height: 1, backgroundColor: "#EDF0F4" },
  historyItem: { flexDirection: "row", alignItems: "center", gap: 9 },
  historyProductImage: { width: 38, height: 38, borderRadius: 10, backgroundColor: "#EDF1F6" },
  historyProductFallback: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EAF0FA",
    alignItems: "center",
    justifyContent: "center",
  },
  historyProductInfo: { flex: 1, gap: 2 },
  lineTotal: { color: "#173B70", fontSize: 11, fontWeight: "800" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { color: "#667085", fontSize: 11 },
  paymentState: { color: "#16A36A", fontSize: 11, fontWeight: "800" },
  referenceText: { color: "#173B70", fontSize: 11, fontWeight: "700" },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 50, gap: 10 },
  emptyTitle: { color: "#173B70", fontSize: 15, fontWeight: "900" },
  errorBox: {
    margin: 16,
    marginBottom: 0,
    padding: 12,
    backgroundColor: "#FEF3F2",
    borderRadius: 12,
    gap: 6,
  },
  errorText: { color: "#B42318", fontSize: 12 },
  retryText: { color: "#173B70", fontWeight: "800", fontSize: 12 },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(16,24,40,0.5)",
  },
  checkoutSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  modalHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  checkoutTitle: { color: "#173B70", fontSize: 18, fontWeight: "900" },
  fieldLabel: { color: "#344054", fontSize: 12, fontWeight: "800", marginTop: 3 },
  addressInput: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#E5EAF1",
    borderRadius: 12,
    padding: 12,
    color: "#173B70",
    fontSize: 13,
  },
  multilineInput: { height: 70 },
  paymentOption: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#E5EAF1",
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  paymentOptionSelected: { borderColor: "#16A36A", backgroundColor: "#F1FBF6" },
  paymentOptionText: { flex: 1, color: "#173B70", fontSize: 12, fontWeight: "700" },
  checkoutButton: {
    minHeight: 50,
    borderRadius: 13,
    backgroundColor: "#F5B51B",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  checkoutButtonText: { color: "#173B70", fontSize: 14, fontWeight: "900" },
  disabledButton: { opacity: 0.6 },
  referenceSheet: {
    margin: 20,
    padding: 22,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    gap: 10,
  },
  referenceIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: "#EAF0FA",
    alignItems: "center",
    justifyContent: "center",
  },
  referenceAmount: { color: "#173B70", fontSize: 22, fontWeight: "900", marginTop: 3 },
  referenceLabel: { color: "#667085", fontSize: 11, marginTop: 6 },
  referenceCode: {
    color: "#173B70",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  referenceNote: { color: "#758195", fontSize: 11, lineHeight: 16, textAlign: "center" },
});
