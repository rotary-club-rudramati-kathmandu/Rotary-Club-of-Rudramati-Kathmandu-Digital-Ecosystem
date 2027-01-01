import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@rotary/shared";

// Mirrors the shared invitation schema and supabase/config.jsonc
// (`minimum_password_length: 12`, `password_requirements: ""`).
export const PASSWORD_MESSAGES = {
  required: "Enter a password.",
  tooShort: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  tooLong: `Use no more than ${MAX_PASSWORD_LENGTH} characters.`,
  meetsRequirements: "Your password meets all requirements.",
  confirmRequired: "Confirm your password.",
  mismatch:
    "Passwords do not match. Please enter the same password in both fields.",
  match: "Passwords match.",
} as const;

export type PasswordChecklistItem = {
  id: string;
  label: string;
  met: boolean;
};

export type PasswordValidation = {
  valid: boolean;
  meetsRequirements: boolean;
  passwordsMatch: boolean;
  passwordError?: string;
  confirmPasswordError?: string;
  checklist: PasswordChecklistItem[];
};

export function validateInvitationPasswords(
  password: string,
  confirmPassword: string,
): PasswordValidation {
  const meetsMinimum = password.length >= MIN_PASSWORD_LENGTH;
  const withinMaximum = password.length <= MAX_PASSWORD_LENGTH;
  const meetsRequirements = meetsMinimum && withinMaximum;
  const passwordsMatch =
    password.length > 0 &&
    confirmPassword.length > 0 &&
    password === confirmPassword;

  let passwordError: string | undefined;
  if (password.length === 0) {
    passwordError = PASSWORD_MESSAGES.required;
  } else if (!meetsMinimum) {
    passwordError = PASSWORD_MESSAGES.tooShort;
  } else if (!withinMaximum) {
    passwordError = PASSWORD_MESSAGES.tooLong;
  }

  let confirmPasswordError: string | undefined;
  if (confirmPassword.length === 0) {
    confirmPasswordError = PASSWORD_MESSAGES.confirmRequired;
  } else if (password !== confirmPassword) {
    confirmPasswordError = PASSWORD_MESSAGES.mismatch;
  }

  return {
    valid: meetsRequirements && passwordsMatch,
    meetsRequirements,
    passwordsMatch,
    passwordError,
    confirmPasswordError,
    checklist: [
      {
        id: "password-min-length",
        label: `At least ${MIN_PASSWORD_LENGTH} characters`,
        met: meetsMinimum,
      },
      {
        id: "password-match",
        label: "Passwords match",
        met: passwordsMatch,
      },
    ],
  };
}
