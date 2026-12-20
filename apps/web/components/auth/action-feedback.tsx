import type { FormActionState } from "@/app/actions/auth";

export function ActionFeedback({ state }: { state: FormActionState }) {
  if (state.error) {
    return (
      <p className="text-[14px] leading-relaxed text-error" role="alert">
        {state.error}
      </p>
    );
  }

  if (state.message) {
    return (
      <p className="text-[14px] leading-relaxed text-success" role="status">
        {state.message}
      </p>
    );
  }

  return null;
}
