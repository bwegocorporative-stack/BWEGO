export type RecoveryChannel = "phone" | "email";

type RecoveryContext = {
  channel: RecoveryChannel;
  identifier: string;
  resetToken?: string;
};

let recoveryContext: RecoveryContext | null = null;

export function beginRecovery(channel: RecoveryChannel, identifier: string) {
  recoveryContext = { channel, identifier };
}

export function getRecoveryContext() {
  return recoveryContext;
}

export function setRecoveryResetToken(resetToken: string) {
  if (!recoveryContext) {
    throw new Error("O pedido de recuperação já não está disponível.");
  }

  recoveryContext = { ...recoveryContext, resetToken };
}

export function clearRecovery() {
  recoveryContext = null;
}
