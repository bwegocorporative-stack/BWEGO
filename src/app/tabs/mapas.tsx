import { Ionicons } from "@expo/vector-icons";
import {
  Camera,
  Map as MapLibreMap,
  UserLocation,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const LUANDA_CENTER: [number, number] = [13.2344, -8.8383];
const OPEN_FREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export default function MapasScreen() {
  const cameraRef = useRef<CameraRef>(null);
  const [textoPesquisa, setTextoPesquisa] = useState("");
  const [pesquisando, setPesquisando] = useState(false);
  const [localizando, setLocalizando] = useState(false);

  const moverCamera = (longitude: number, latitude: number, zoom = 14) => {
    cameraRef.current?.flyTo({
      center: [longitude, latitude],
      zoom,
      duration: 900,
    });
  };

  const localizarUtilizador = async () => {
    try {
      setLocalizando(true);
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permissão necessária",
          "Autoriza o acesso à localização para mostrar a tua posição no mapa.",
        );
        return;
      }

      const posicao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      moverCamera(
        posicao.coords.longitude,
        posicao.coords.latitude,
        15,
      );
    } catch {
      Alert.alert(
        "Falha de localização",
        "Não foi possível obter a tua localização.",
      );
    } finally {
      setLocalizando(false);
    }
  };

  const pesquisarLocal = async () => {
    const consulta = textoPesquisa.trim();
    if (!consulta) return;

    try {
      setPesquisando(true);
      Keyboard.dismiss();

      const parametros = new URLSearchParams({
        format: "json",
        limit: "1",
        countrycodes: "ao",
        q: consulta,
      });

      const resposta = await fetch(
        `https://nominatim.openstreetmap.org/search?${parametros.toString()}`,
        {
          headers: {
            "User-Agent": "BWEGO-App/1.0",
            Accept: "application/json",
          },
        },
      );

      if (!resposta.ok) {
        throw new Error("Falha na resposta do serviço de pesquisa.");
      }

      const resultados = await resposta.json();
      const resultado = Array.isArray(resultados) ? resultados[0] : null;

      if (!resultado) {
        Alert.alert(
          "Local não encontrado",
          "Não encontrámos nenhum local correspondente à tua pesquisa.",
        );
        return;
      }

      const longitude = parseFloat(resultado.lon);
      const latitude = parseFloat(resultado.lat);

      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
        throw new Error("Coordenadas inválidas.");
      }

      moverCamera(longitude, latitude, 15);
    } catch {
      Alert.alert(
        "Falha de rede",
        "Não foi possível pesquisar o local. Verifica a tua ligação.",
      );
    } finally {
      setPesquisando(false);
    }
  };

  return (
    <View style={styles.container}>
      <MapLibreMap
        style={styles.map}
        mapStyle={OPEN_FREEMAP_STYLE}
        attribution
        attributionPosition={{ bottom: 8, right: 8 }}
        logo
      >
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: LUANDA_CENTER,
            zoom: 12,
          }}
        />
        <UserLocation animated accuracy />
      </MapLibreMap>

      <View style={styles.searchContainer}>
        <TextInput
          value={textoPesquisa}
          onChangeText={setTextoPesquisa}
          onSubmitEditing={pesquisarLocal}
          placeholder="Pesquisar local em Angola"
          placeholderTextColor="#94A3B8"
          returnKeyType="search"
          style={styles.searchInput}
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={pesquisarLocal}
          disabled={pesquisando}
          accessibilityRole="button"
          accessibilityLabel="Pesquisar local"
        >
          {pesquisando ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="search" size={20} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.locationButton}
        onPress={localizarUtilizador}
        disabled={localizando}
        accessibilityRole="button"
        accessibilityLabel="Usar minha localização"
      >
        {localizando ? (
          <ActivityIndicator size="small" color="#16A34A" />
        ) : (
          <Ionicons name="locate" size={24} color="#16A34A" />
        )}
      </TouchableOpacity>

      <View style={styles.attribution}>
        <Text style={styles.attributionText}>© OpenStreetMap</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  map: {
    flex: 1,
  },
  searchContainer: {
    position: "absolute",
    top: 54,
    left: 16,
    right: 16,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    paddingLeft: 16,
    paddingRight: 6,
    elevation: 6,
    shadowColor: "#0F172A",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  searchInput: {
    flex: 1,
    height: 54,
    color: "#0F172A",
    fontSize: 15,
  },
  searchButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#16A34A",
  },
  locationButton: {
    position: "absolute",
    right: 16,
    bottom: 52,
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    elevation: 6,
    shadowColor: "#0F172A",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  attribution: {
    position: "absolute",
    right: 8,
    bottom: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  attributionText: {
    color: "#475569",
    fontSize: 9,
  },
});
