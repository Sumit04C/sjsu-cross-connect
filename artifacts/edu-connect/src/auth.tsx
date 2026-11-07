import { useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider, useClerk, useSignIn, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import "./auth.css";

const clerkPublishableKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

function LoginControl() {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const close = () => {
    setIsOpen(false);
    setEmail("");
    setCode("");
    setStep("email");
    setMessage("");
    setError("");
  };

  const sendCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await signIn.emailCode.sendCode({
        emailAddress: email.trim(),
      });
      if (result.error) throw result.error;
      setStep("code");
      setMessage(`Enter the 6-digit code sent to ${email.trim()}.`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't send a login code. Please check the email and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await signIn.emailCode.verifyCode({ code });
      if (result.error) throw result.error;
      if (signIn.status !== "complete") {
        throw new Error("This account needs another verification step.");
      }
      const finalized = await signIn.finalize();
      if (finalized.error) throw finalized.error;
      close();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "That code didn't work. Check it and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (!isLoaded) return null;

  return (
    <>
      {isSignedIn ? (
        <button
          className="login-trigger"
          type="button"
          onClick={() => clerk.signOut()}
          aria-label={`Log out${user?.primaryEmailAddress?.emailAddress ? ` ${user.primaryEmailAddress.emailAddress}` : ""}`}
        >
          Log out
        </button>
      ) : (
        <button
          className="login-trigger"
          type="button"
          onClick={() => {
            setIsOpen(true);
            setError("");
          }}
        >
          Log in
        </button>
      )}
      {isOpen && (
        <div
          className="login-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            className="login-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
          >
            <button
              className="login-close"
              type="button"
              onClick={close}
              aria-label="Close login"
            >
              ×
            </button>
            <span className="login-eyebrow">EDU CONNECT</span>
            <h2 id="login-title">
              {step === "email" ? "Welcome back." : "Check your inbox."}
            </h2>
            <p className="login-description">
              {step === "email"
                ? "Enter your email and we'll send you a one-time login code."
                : `We sent a 6-digit code to ${email.trim()}.`}
            </p>
            {step === "email" ? (
              <form onSubmit={sendCode}>
                <label className="login-label" htmlFor="login-email">
                  Email address
                </label>
                <input
                  id="login-email"
                  className="login-input"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@university.edu"
                />
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="login-submit" disabled={busy} type="submit">
                  {busy ? "Sending…" : "Send 6-digit code"}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyCode}>
                <label className="login-label" htmlFor="login-code">
                  One-time code
                </label>
                <input
                  id="login-code"
                  className="login-input login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  minLength={6}
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                />
                {message && <p className="login-message" role="status">{message}</p>}
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="login-submit" disabled={busy || code.length !== 6} type="submit">
                  {busy ? "Checking…" : "Log in"}
                </button>
                <button
                  className="login-back"
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                    setMessage("");
                    setError("");
                  }}
                >
                  Use a different email
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}

if (!clerkPublishableKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY for login.");
}

const authRoot = document.getElementById("auth-root");
if (!authRoot) throw new Error("Login mount point is missing.");

createRoot(authRoot).render(
  <ClerkProvider
    publishableKey={clerkPublishableKey}
    proxyUrl={clerkProxyUrl}
  >
    <LoginControl />
  </ClerkProvider>,
);
