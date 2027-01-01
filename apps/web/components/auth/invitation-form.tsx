"use client";

import {
  useActionState,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@rotary/shared";
import { acceptInvitationAction, type FormActionState } from "@/app/actions/auth";
import {
  PASSWORD_MESSAGES,
  validateInvitationPasswords,
  type PasswordChecklistItem,
} from "@/lib/password-validation";
import { ActionFeedback } from "./action-feedback";

const initialState: FormActionState = {};

function inputClass(hasError: boolean) {
  return `mt-2 min-h-12 w-full rounded-[4px] border px-3 text-[15px] font-normal text-navy focus:outline-none ${
    hasError
      ? "border-error focus:border-error"
      : "border-line-strong focus:border-royal"
  }`;
}

export function InlineFieldMessage({
  id,
  error,
  success,
}: {
  id: string;
  error?: string;
  success?: string;
}) {
  const message = error ?? success;
  return (
    <p
      id={id}
      role={error ? "alert" : "status"}
      className={
        message
          ? `mt-2 text-[13px] leading-relaxed ${error ? "text-error" : "text-success"}`
          : undefined
      }
    >
      {message}
    </p>
  );
}

export function PasswordChecklist({ items }: { items: PasswordChecklistItem[] }) {
  return (
    <ul
      id="password-checklist"
      aria-label="Password requirements"
      className="mt-2 space-y-1"
    >
      {items.map((item) => (
        <li
          key={item.id}
          className={`flex items-center gap-2 text-[12px] ${item.met ? "text-success" : "text-muted"}`}
        >
          <span
            aria-hidden="true"
            className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
              item.met
                ? "border-success bg-success text-white"
                : "border-line-strong bg-white text-muted"
            }`}
          >
            {item.met ? "✓" : "○"}
          </span>
          <span>
            <span className="sr-only">{item.met ? "Met: " : "Not met: "}</span>
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

type PasswordFieldsProps = {
  password: string;
  confirmPassword: string;
  passwordError?: string;
  confirmPasswordError?: string;
  showPasswordSuccess: boolean;
  showConfirmSuccess: boolean;
  checklist: PasswordChecklistItem[];
  onChangePassword: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
  passwordRef?: RefObject<HTMLInputElement | null>;
  confirmRef?: RefObject<HTMLInputElement | null>;
};

export function PasswordFields({
  password,
  confirmPassword,
  passwordError,
  confirmPasswordError,
  showPasswordSuccess,
  showConfirmSuccess,
  checklist,
  onChangePassword,
  onChangeConfirmPassword,
  passwordRef,
  confirmRef,
}: PasswordFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-[14px] font-semibold text-navy" htmlFor="password">
          Create a password
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => onChangePassword(event.target.value)}
            aria-invalid={Boolean(passwordError)}
            aria-describedby="password-error password-checklist"
            className={inputClass(Boolean(passwordError))}
          />
        </label>
        <InlineFieldMessage
          id="password-error"
          error={passwordError}
          success={
            showPasswordSuccess ? PASSWORD_MESSAGES.meetsRequirements : undefined
          }
        />
        <PasswordChecklist items={checklist} />
      </div>
      <div>
        <label className="block text-[14px] font-semibold text-navy" htmlFor="confirm-password">
          Confirm password
          <input
            ref={confirmRef}
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            value={confirmPassword}
            onChange={(event) => onChangeConfirmPassword(event.target.value)}
            aria-invalid={Boolean(confirmPasswordError)}
            aria-describedby="confirm-password-error"
            className={inputClass(Boolean(confirmPasswordError))}
          />
        </label>
        <InlineFieldMessage
          id="confirm-password-error"
          error={confirmPasswordError}
          success={showConfirmSuccess ? PASSWORD_MESSAGES.match : undefined}
        />
      </div>
    </>
  );
}

export function InvitationAcceptanceForm() {
  const [state, formAction, isPending] = useActionState(
    acceptInvitationAction,
    initialState,
  );
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [editedSinceSubmit, setEditedSinceSubmit] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const validation = validateInvitationPasswords(password, confirmPassword);
  const fieldErrors = editedSinceSubmit ? undefined : state.fieldErrors;

  const displayNameError = fieldErrors?.displayName;
  const passwordError =
    fieldErrors?.password ??
    (submitted || password.length > 0 ? validation.passwordError : undefined);
  const confirmPasswordError =
    fieldErrors?.confirmPassword ??
    (submitted || confirmPassword.length > 0
      ? validation.confirmPasswordError
      : undefined);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setSubmitted(true);
    setEditedSinceSubmit(false);
    if (!validation.valid) {
      event.preventDefault();
      if (validation.passwordError) {
        passwordRef.current?.focus();
      } else {
        confirmRef.current?.focus();
      }
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setEditedSinceSubmit(true);
  }

  function handleConfirmPasswordChange(value: string) {
    setConfirmPassword(value);
    setEditedSinceSubmit(true);
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="mt-7 space-y-5"
    >
      <div>
        <label className="block text-[14px] font-semibold text-navy" htmlFor="display-name">
          Your name
          <input
            id="display-name"
            name="displayName"
            type="text"
            autoComplete="name"
            required
            minLength={1}
            maxLength={120}
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.target.value);
              setEditedSinceSubmit(true);
            }}
            aria-invalid={Boolean(displayNameError)}
            aria-describedby="display-name-error"
            className={inputClass(Boolean(displayNameError))}
          />
        </label>
        <InlineFieldMessage id="display-name-error" error={displayNameError} />
      </div>
      <PasswordFields
        password={password}
        confirmPassword={confirmPassword}
        passwordError={passwordError}
        confirmPasswordError={confirmPasswordError}
        showPasswordSuccess={!passwordError && validation.meetsRequirements}
        showConfirmSuccess={!confirmPasswordError && validation.passwordsMatch}
        checklist={validation.checklist}
        onChangePassword={handlePasswordChange}
        onChangeConfirmPassword={handleConfirmPasswordChange}
        passwordRef={passwordRef}
        confirmRef={confirmRef}
      />
      <ActionFeedback state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-12 items-center justify-center rounded-[4px] bg-royal px-5 text-[15px] font-semibold text-white hover:bg-royal-dark disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? "Creating account…" : "Complete invitation"}
      </button>
    </form>
  );
}
