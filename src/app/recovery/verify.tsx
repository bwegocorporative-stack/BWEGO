import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { z } from "zod";

import { requestRecovery, verifyRecovery } from "../../api/recovery";
import {
  RecoveryLayout,
  recoveryStyles,
} from "../../components/recovery/RecoveryLayout";
import {
  getRecoveryContext,
  setRecoveryResetToken,
} from "../../services/recoverySession";

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Introdu o código de 6 dígitos."),
});

type CodeValues = z.infer<typeof codeSchema>;

export default function RecoveryVerifyScreen() {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const [formError, setFormError] = useState("");
  const context = getRecoveryContext();
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (!context) {
      router.replace("/recovery/request");
    }
  }, [context]);

  useEffect(() => {
    if (secondsLeft === 0) {
      return;
    }

    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft]);

  if (!context) {
    return null;
  }

  const submit = handleSubmit(async ({ code }) => {
    setFormError("");

    try {
      const result = await verifyRecovery({
        channel: context.channel,
        identifier: context.identifier,
        code,
      });
      setRecoveryResetToken(result.resetToken);
      router.replace("/recovery/reset");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível verificar o código. Tenta novamente.",
      );
    }
  });

  const resend = async () => {
    if (secondsLeft > 0 || isResending) {
      return;
    }

    setFormError("");
    setIsResending(true);

    try {
      await requestRecovery({
        channel: context.channel,
        identifier: context.identifier,
      });
      setSecondsLeft(60);
      setValue("code", "");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível reenviar o código. Tenta novamente.",
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <RecoveryLayout
      title="Verificar identidade"
      subtitle={`Introduz o código de 6 dígitos enviado para ${context.identifier}.`}
      step={2}
    >
      <Text style={recoveryStyles.fieldLabel}>Código de verificação</Text>
      <Controller
        control={control}
        name="code"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            accessibilityLabel="Código de verificação de 6 dígitos"
            accessibilityHint="Introduz o código recebido por SMS ou email."
            autoComplete={
              Platform.OS === "android" ? "sms-otp" : "one-time-code"
            }
            autoCorrect={false}
            keyboardType="number-pad"
            maxLength={6}
            onBlur={onBlur}
            onChangeText={(text) => {
              onChange(text.replace(/\D/g, "").slice(0, 6));
              setFormError("");
            }}
            returnKeyType="done"
            style={[recoveryStyles.input, styles.codeInput]}
            value={value}
          />
        )}
      />
      {errors.code?.message ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.fieldError}>
          {errors.code.message}
        </Text>
      ) : null}
      {formError ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.error}>
          {formError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Verificar código"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void submit()}
        style={[
          recoveryStyles.button,
          isSubmitting && recoveryStyles.buttonDisabled,
        ]}
      >
        <Text style={recoveryStyles.buttonText}>
          {isSubmitting ? "A verificar..." : "Verificar"}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reenviar código"
        accessibilityState={{ disabled: secondsLeft > 0 || isResending }}
        disabled={secondsLeft > 0 || isResending}
        onPress={resend}
        style={recoveryStyles.secondaryButton}
      >
        <Text
          style={[
            recoveryStyles.secondaryText,
            secondsLeft > 0 && styles.resendDisabled,
          ]}
        >
          {secondsLeft > 0
            ? `Podes pedir outro código em ${secondsLeft}s`
            : isResending
              ? "A reenviar..."
              : "Reenviar código"}
        </Text>
      </Pressable>
    </RecoveryLayout>
  );
}

const styles = StyleSheet.create({
  codeInput: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 8,
  },
  resendDisabled: {
    color: "#8A93A1",
  },
});
