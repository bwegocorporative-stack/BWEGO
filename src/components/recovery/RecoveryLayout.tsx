import type { PropsWithChildren } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

type RecoveryLayoutProps = PropsWithChildren<{
  title: string;
  subtitle: string;
  step: 1 | 2 | 3;
}>;

export function RecoveryLayout({
  title,
  subtitle,
  step,
  children,
}: RecoveryLayoutProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={() => {
                if (step === 1) {
                  router.replace("/login");
                } else {
                  router.back();
                }
              }}
              style={styles.backButton}
            >
              <Text style={styles.backText}>‹</Text>
            </Pressable>
            <Text style={styles.brand}>BWÉ GO</Text>
            <View style={styles.steps} accessibilityLabel={`Etapa ${step} de 3`}>
              {[1, 2, 3].map((item) => (
                <View
                  key={item}
                  style={[styles.step, item <= step && styles.stepActive]}
                />
              ))}
            </View>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const recoveryStyles = StyleSheet.create({
  fieldLabel: {
    color: "#25364D",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#DCE3ED",
    borderRadius: 14,
    backgroundColor: "#FAFBFD",
    color: "#173B70",
    fontSize: 16,
    paddingHorizontal: 15,
    marginBottom: 8,
  },
  fieldError: {
    color: "#B42318",
    fontSize: 13,
    marginBottom: 12,
  },
  error: {
    color: "#B42318",
    fontSize: 14,
    marginVertical: 12,
    textAlign: "center",
  },
  button: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: "#F5B51B",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    paddingHorizontal: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#173B70",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  secondaryText: {
    color: "#173B70",
    fontSize: 14,
    fontWeight: "700",
  },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#173B70",
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },
  content: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  header: {
    backgroundColor: "#173B70",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 44,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 34,
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "900",
    textAlign: "center",
    marginTop: -38,
  },
  steps: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 38,
  },
  step: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  stepActive: {
    backgroundColor: "#F5B51B",
  },
  form: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: -24,
    borderRadius: 22,
    padding: 22,
    elevation: 4,
    shadowColor: "#173B70",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  title: {
    color: "#173B70",
    fontSize: 24,
    fontWeight: "900",
  },
  subtitle: {
    color: "#687386",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 26,
  },
});
