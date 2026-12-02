import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";

import { requestRecovery } from "../../api/recovery";
import {
  RecoveryLayout,
  recoveryStyles,
} from "../../components/recovery/RecoveryLayout";
import {
  beginRecovery,
  type RecoveryChannel,
} from "../../services/recoverySession";

const requestSchema = z
  .object({
    channel: z.enum(["phone", "email"]),
    identifier: z.string().trim().min(1, "Introdu o teu número ou email."),
  })
  .superRefine(({ channel, identifier }, context) => {
    const isValid =
      channel === "phone"
        ? /^\+2449\d{8}$/.test(
            identifier.startsWith("+244")
              ? identifier
              : `+244${identifier}`,
          )
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);

    if (!isValid) {
      context.addIssue({
        code: "custom",
        path: ["identifier"],
        message:
          channel === "phone"
            ? "Introduz um número angolano válido, por exemplo 923456789."
            : "Introduz um endereço de email válido.",
      });
    }
  });

type RequestValues = z.infer<typeof requestSchema>;

function normalizarIdentificador(
  channel: RecoveryChannel,
  identifier: string,
) {
  const trimmed = identifier.trim();

  if (channel === "phone" && !trimmed.startsWith("+244")) {
    return `+244${trimmed}`;
  }

  return channel === "email" ? trimmed.toLowerCase() : trimmed;
}

export default function RecoveryRequestScreen() {
  const [requestError, setRequestError] = useState("");
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { channel: "phone", identifier: "" },
  });
  const channel = useWatch({ control, name: "channel" });

  const submit = handleSubmit(async ({ channel: selected, identifier }) => {
    setRequestError("");
    const normalized = normalizarIdentificador(selected, identifier);

    try {
      await requestRecovery({ channel: selected, identifier: normalized });
      beginRecovery(selected, normalized);
      router.push("/recovery/verify");
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o código. Tenta novamente.",
      );
    }
  });

  return (
    <RecoveryLayout
      title="Recuperar conta"
      subtitle="Escolhe como queres receber o código de recuperação."
      step={1}
    >
      <Text style={styles.label}>Enviar o código por</Text>
      <View style={styles.channelSelector}>
        {(["phone", "email"] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: channel === option }}
            onPress={() => {
              setValue("channel", option, {
                shouldDirty: true,
                shouldValidate: true,
              });
              setRequestError("");
            }}
            style={[
              styles.channelOption,
              channel === option && styles.channelSelected,
            ]}
          >
            <Text
              style={[
                styles.channelText,
                channel === option && styles.channelTextSelected,
              ]}
            >
              {option === "phone" ? "Telefone (SMS)" : "Email"}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={recoveryStyles.fieldLabel}>
        {channel === "phone" ? "Número de telefone" : "Endereço de email"}
      </Text>
      <Controller
        control={control}
        name="identifier"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            accessibilityLabel={
              channel === "phone" ? "Número de telefone" : "Endereço de email"
            }
            accessibilityHint={
              channel === "phone"
                ? "Introduz o número angolano com ou sem o indicativo mais 244."
                : "Introduz o email associado à tua conta."
            }
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={
              channel === "phone" ? "phone-pad" : "email-address"
            }
            maxLength={channel === "phone" ? 13 : 190}
            onBlur={onBlur}
            onChangeText={(text) => {
              onChange(text);
              setRequestError("");
            }}
            placeholder={
              channel === "phone" ? "923456789 ou +244923456789" : "nome@email.com"
            }
            placeholderTextColor="#8A93A1"
            returnKeyType="done"
            style={recoveryStyles.input}
            value={value}
          />
        )}
      />
      {errors.identifier?.message ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.fieldError}>
          {errors.identifier.message}
        </Text>
      ) : null}
      {requestError ? (
        <Text accessibilityLiveRegion="polite" style={recoveryStyles.error}>
          {requestError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar código de recuperação"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void submit()}
        style={[
          recoveryStyles.button,
          isSubmitting && recoveryStyles.buttonDisabled,
        ]}
      >
        <Text style={recoveryStyles.buttonText}>
          {isSubmitting ? "A enviar..." : "Enviar código"}
        </Text>
      </Pressable>
    </RecoveryLayout>
  );
}

const styles = StyleSheet.create({
  label: {
    color: "#25364D",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 10,
  },
  channelSelector: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  channelOption: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#DCE3ED",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  channelSelected: {
    borderColor: "#173B70",
    backgroundColor: "#EEF3FA",
  },
  channelText: {
    color: "#687386",
    fontSize: 14,
    fontWeight: "700",
  },
  channelTextSelected: {
    color: "#173B70",
  },
});
