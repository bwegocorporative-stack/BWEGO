import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatarDistanciaRestante } from "../utils/distancia";

export default function DistanciaDestino({ distanciaKm }) {
  const distancia = formatarDistanciaRestante(distanciaKm);

  return (
    <View style={styles.container}>
      <Ionicons name="navigate-outline" size={20} color="#16A36A" />
      <View>
        <Text style={styles.label}>Distância aproximada até ao destino</Text>
        <Text style={styles.value}>
          {distancia || "A atualizar localização..."}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: "#EAF6F0",
  },
  label: {
    color: "#526176",
    fontSize: 11,
    fontWeight: "700",
  },
  value: {
    color: "#173B70",
    fontSize: 15,
    fontWeight: "900",
    marginTop: 2,
  },
});
