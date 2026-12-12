import { logoutAction } from "@/app/actions/auth";

export function LogoutForm() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center justify-center rounded-[4px] border border-line-strong px-5 text-[14px] font-semibold text-navy hover:border-navy"
      >
        Sign out
      </button>
    </form>
  );
}
