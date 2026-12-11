import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import {
  marcarNotificacoesComoLidas,
  obterNotificacoes,
} from "../../services/notificacoes";

export default function NotificationsScreen() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    setErro("");
    try {
      const resultado = await obterNotificacoes();
      setNotificacoes(resultado.notificacoes || []);
      if (resultado.nao_lidas > 0) {
        await marcarNotificacoesComoLidas();
        setNotificacoes((lista) =>
          lista.map((notificacao) => ({ ...notificacao, lida: 1 })),
        );
      }
    } catch (error) {
      setErro(error.message || "Não foi possível carregar as notificações.");
    } finally {
      setACarregar(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setACarregar(true);
      void carregar();
    }, [carregar]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Notificações</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={aCarregar} onRefresh={() => void carregar()} />
        }
      >
        {erro ? (
          <Text accessibilityLiveRegion="polite" style={styles.message}>
            {erro}
          </Text>
        ) : null}
        {aCarregar && notificacoes.length === 0 ? (
          <ActivityIndicator color="#173B70" size="large" />
        ) : notificacoes.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={42} color="#8995A6" />
            <Text style={styles.emptyText}>Ainda não tens notificações.</Text>
          </View>
        ) : (
          notificacoes.map((notificacao) => (
            <View
              key={notificacao.id}
              style={[styles.card, !notificacao.lida && styles.unreadCard]}
            >
              <View style={styles.icon}>
                <Ionicons
                  name={notificacao.tipo === "pedido" ? "receipt-outline" : "wallet-outline"}
                  size={21}
                  color="#173B70"
                />
              </View>
              <View style={styles.content}>
                <Text style={styles.cardTitle}>{notificacao.titulo}</Text>
                <Text style={styles.cardMessage}>{notificacao.mensagem}</Text>
                <Text style={styles.date}>
                  {new Date(notificacao.criado_em).toLocaleString()}
                </Text>
              </View>
              {!notificacao.lida ? <View style={styles.unreadDot} /> : null}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },
  header: {
    minHeight: 90,
    paddingTop: 42,
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: "#173B70",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },
  headerSpacer: {
    width: 40,
  },
  list: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 15,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    gap: 12,
  },
  unreadCard: {
    borderLeftWidth: 3,
    borderLeftColor: "#F5B51B",
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EEF3FA",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    color: "#172B4D",
    fontSize: 15,
    fontWeight: "800",
  },
  cardMessage: {
    color: "#475569",
    fontSize: 14,
    lineHeight: 20,
  },
  date: {
    color: "#8995A6",
    fontSize: 11,
    marginTop: 3,
  },
  unreadDot: {
    width: 8,
    height: 8,
    marginTop: 5,
    borderRadius: 4,
    backgroundColor: "#D93025",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    color: "#687386",
    fontSize: 15,
  },
  message: {
    padding: 20,
    color: "#B42318",
    textAlign: "center",
  },
});
