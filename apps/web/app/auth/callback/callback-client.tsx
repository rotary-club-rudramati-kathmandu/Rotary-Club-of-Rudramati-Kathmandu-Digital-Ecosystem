"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authCallbackResponseSchema } from "@rotary/shared";
import {
  getAuthCallbackDestination,
  getAuthCallbackFailureMessage,
  getImplicitAuthSessionFromHash,
} from "@/lib/auth-callback";

// A link that never resolves must not leave the page in a loading state.
const SESSION_TIMEOUT_MS = 20_000;

const TIMEOUT_ERROR = "timeout";

async function withTimeout<T>(operation: PromiseLike<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(TIMEOUT_ERROR)),
      SESSION_TIMEOUT_MS,
    );
  });

  try {
    return await Promise.race([Promise.resolve(operation), timeout]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Keep a support trail without secrets: only the checkpoint, an HTTP-like
 * status, and the error name/code are logged, never tokens, cookies, or email
 * addresses.
 */
function reportCallbackFailure(
  checkpoint: string,
  status?: number,
  error?: unknown,
) {
  const detail =
    typeof error === "object" && error !== null
      ? [
          "name" in error ? String(error.name) : null,
          "code" in error ? String(error.code) : null,
        ]
          .filter(Boolean)
          .join(":")
      : "";
  const parts = [
    `checkpoint=${checkpoint}`,
    status === undefined ? null : `status=${status}`,
    detail ? `error=${detail}` : null,
  ].filter(Boolean);

  console.warn(`[auth-callback] ${parts.join(" ")}`);
}

function errorStatus(error: unknown) {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = error.status;
    if (typeof status === "number" && status >= 100 && status <= 599) {
      return status;
    }
  }

  return undefined;
}

/**
 * The browser never creates a Supabase client and never writes an auth cookie.
 * It reads the link tokens, hands them to `/auth/complete-session`, and lets the
 * server verify them and set the HttpOnly session cookie. This keeps one flow
 * for every entry point and stops the browser client from fighting an existing
 * session cookie it cannot read.
 */
export function AuthCallbackClient() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your secure link…");
  const started = useRef(false);

  useEffect(() => {
    // A second effect run (React StrictMode) must not consume the one-time
    // link tokens twice or race two session exchanges.
    if (started.current) {
      return;
    }
    started.current = true;

    let checkpoint = "effect-started";

    function fail(nextMessage: string, status?: number, error?: unknown) {
      reportCallbackFailure(checkpoint, status, error);
      setMessage(nextMessage);
    }

    async function completeAuthentication() {
      try {
        const callbackUrl = new URL(window.location.href);
        const flow = callbackUrl.searchParams.get("flow");
        const invitationToken = callbackUrl.searchParams.get("invitation");
        const authorizationCode = callbackUrl.searchParams.get("code");

        // A link that Supabase already rejected never produces a session.
        const linkError = getAuthCallbackFailureMessage(window.location.href);
        if (linkError) {
          checkpoint = "link-error";
          fail(linkError);
          return;
        }

        // Read the hash before anything can consume or rewrite the URL.
        const linkSession = getImplicitAuthSessionFromHash(
          window.location.hash,
        );

        // Keep the one-time tokens out of the address bar and history.
        checkpoint = "replace-state";
        const cleanUrl = `${callbackUrl.pathname}${
          flow === "recovery" ? "?flow=recovery" : ""
        }`;
        window.history.replaceState(null, "", cleanUrl);

        checkpoint = "complete-session-request";
        const body: {
          invitationToken?: string;
          code?: string;
          accessToken?: string;
          refreshToken?: string;
          next?: string;
          flow?: string;
        } = {};
        if (authorizationCode) {
          body.code = authorizationCode;
        } else if (linkSession) {
          body.accessToken = linkSession.accessToken;
          body.refreshToken = linkSession.refreshToken;
        }
        if (invitationToken) {
          body.invitationToken = invitationToken;
        }
        const next = callbackUrl.searchParams.get("next");
        if (next) {
          body.next = next;
        }
        if (flow) {
          body.flow = flow;
        }

        const response = await withTimeout(
          fetch("/auth/complete-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            cache: "no-store",
            body: JSON.stringify(body),
          }),
        );

        checkpoint = "complete-session-response";
        const responseData: unknown = await response.json();
        const completion = authCallbackResponseSchema.safeParse(responseData);

        if (!response.ok || !completion.success || !completion.data.ok) {
          fail(
            (completion.success && completion.data.message) ||
              "This invitation could not be verified.",
            response.status,
          );
          return;
        }

        checkpoint = "navigate";
        const destination =
          completion.data.destination ??
          getAuthCallbackDestination(Boolean(invitationToken), flow);
        // Full navigation ensures newly written auth cookies are applied on the
        // next request (important for recovery and role-aware redirects).
        window.location.assign(destination);
      } catch (error) {
        const timedOut =
          error instanceof Error && error.message === TIMEOUT_ERROR;
        fail(
          timedOut
            ? "The secure link took too long to confirm. Check your connection, then open the link again."
            : "The secure link could not be completed. Request a new invitation or contact the club.",
          errorStatus(error),
          error,
        );
      }
    }

    void completeAuthentication();
  }, [router]);

  return (
    <main id="main" className="shell max-w-3xl py-12 lg:py-16">
      <section
        className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8"
        aria-live="polite"
      >
        <p className="eyebrow">Secure account link</p>
        <h1 className="section-title mt-5 text-[1.75rem]">
          Confirming your account
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-body">{message}</p>
      </section>
    </main>
  );
}
