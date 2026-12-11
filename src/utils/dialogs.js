import { Alert, Platform } from "react-native";

export function confirmarAcao({
  titulo,
  mensagem,
  textoConfirmacao,
  textoCancelamento,
  destrutivo = false,
  aoConfirmar,
}) {
  const confirmar = () => {
    void aoConfirmar();
  };

  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (window.confirm(`${titulo}\n\n${mensagem}`)) confirmar();
    return;
  }

  Alert.alert(titulo, mensagem, [
    { text: textoCancelamento, style: "cancel" },
    {
      text: textoConfirmacao,
      style: destrutivo ? "destructive" : "default",
      onPress: confirmar,
    },
  ]);
}

export function mostrarAlerta(titulo, mensagem) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(`${titulo}\n\n${mensagem}`);
    return;
  }

  Alert.alert(titulo, mensagem);
}
