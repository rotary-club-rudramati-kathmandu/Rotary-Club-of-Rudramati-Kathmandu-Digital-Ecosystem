import type { Metadata } from "next";
import { AuthCallbackClient } from "./callback-client";

export const metadata: Metadata = {
  title: "Confirm account",
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return <AuthCallbackClient />;
}
