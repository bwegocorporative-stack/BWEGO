import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { Alert, Pressable, Text, TextInput } from "react-native";
import { z } from "zod";

import { resetRecoveryPassword } from "../../api/recovery";
import {
  RecoveryLayout,
  recoveryStyles,
} from "../../components/recovery/RecoveryLayout";
import {
  clearRecovery,
  getRecoveryContext,
} from "../../services/recoverySession";

const passwordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "A palavra-passe deve ter pelo menos 8 caracteres."),
    confirmation: z.string().min(1, "Confirma a nova palavra-passe."),
  })
  .refine((values) => values.newPassword === values.confirmation, {
    path: ["confirmation"],
    message: "As palavras-passe não coincidem.",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

export default function ResetPasswordScreen() {
  const [formError, setFormError] = useState("");
  const context = getRecoveryContext();
  const resetToken = context?.resetToken;
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: "", confirmation: "" },
  });

  useEffect(() => {
    if (!resetToken) {
      router.replace("/recovery/request");
    }
  }, [resetToken]);

  if (!resetToken) {
    return null;
  }

  const submit = handleSubmit(async ({ newPassword }) => {
    setFormError("");

    try {
      await resetRecoveryPassword(resetToken, newPassword);
      clearRecovery();
      Alert.alert(
        "Palavra-passe actualizada",
        "Já podes iniciar sessão com a tua nova palavra-passe.",
        [{ text: "Iniciar sessão", onPress: () => router.replace("/login") }],
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível actualizar a palavra-passe. Tenta novamente.",
      );
    }
  });

  return (
    <RecoveryLayout
      title="Nova palavra-passe"
      subtitle="Define uma palavra-passe com pelo menos 8 caracteres."
      step={3}
    >
      <Text style={recoveryStyles.fieldLabel}>Nova palavra-passe</Text>
      <Controller
        control={control}
        name="newPassword"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            accessibilityLabel="Nova palavra-passe"
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Pelo menos 8 caracteres"
            placeholderTextColor="#8A93A1"
            secureTextEntry
            style={recoveryStyles.input}
            value={value}
          />
        )}
      />
      {errors.newPassword?.message ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.fieldError}>
          {errors.newPassword.message}
        </Text>
      ) : null}

      <Text style={recoveryStyles.fieldLabel}>Confirmar palavra-passe</Text>
      <Controller
        control={control}
        name="confirmation"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            accessibilityLabel="Confirmar palavra-passe"
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            onBlur={onBlur}
            onChangeText={onChange}
            placeholder="Repete a nova palavra-passe"
            placeholderTextColor="#8A93A1"
            secureTextEntry
            style={recoveryStyles.input}
            value={value}
          />
        )}
      />
      {errors.confirmation?.message ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.fieldError}>
          {errors.confirmation.message}
        </Text>
      ) : null}
      {formError ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.error}>
          {formError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Actualizar palavra-passe"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void submit()}
        style={[
          recoveryStyles.button,
          isSubmitting && recoveryStyles.buttonDisabled,
        ]}
      >
        <Text style={recoveryStyles.buttonText}>
          {isSubmitting ? "A actualizar..." : "Actualizar palavra-passe"}
        </Text>
      </Pressable>
    </RecoveryLayout>
  );
}
