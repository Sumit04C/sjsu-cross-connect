import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  ClerkProvider,
  useClerk,
  useSignIn,
  useSignUp,
  useUser,
} from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import "./auth.css";

const clerkPublishableKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

type DirectoryProfile = {
  name: string;
  school: string;
  role: string;
  major: string;
  minors: string;
  interests: string[];
};

function LoginControl() {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [pendingProfile, setPendingProfile] = useState<DirectoryProfile | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const close = () => {
    setIsOpen(false);
    setEmail("");
    setDisplayName("");
    setCode("");
    setStep("email");
    setMode("signin");
    setPendingProfile(null);
    setMessage("");
    setError("");
  };

  const beginSignUp = useCallback(
    async (
      emailAddress: string,
      profile: DirectoryProfile | null = null,
      fullName = "",
    ) => {
      const normalizedEmail = emailAddress.trim();
      const [firstName = "", ...lastNameParts] = fullName
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const lastName = lastNameParts.join(" ");
      setEmail(normalizedEmail);
      setDisplayName(fullName);
      setMode("signup");
      setPendingProfile(profile);
      setIsOpen(true);
      setError("");
      setMessage("");
      setBusy(true);
      try {
        const created = await signUp.create({
          emailAddress: normalizedEmail,
          ...(firstName ? { firstName } : {}),
          ...(lastName ? { lastName } : {}),
        });
        if (created.error) {
          if (signUp.isTransferable) {
            throw new Error(
              "An account already exists with this email. Choose Log in below.",
            );
          }
          throw created.error;
        }

        setStep("code");
        const sent = await signUp.verifications.sendEmailCode();
        if (sent.error) throw sent.error;
        setMessage(`Enter the 6-digit code sent to ${normalizedEmail}.`);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "We couldn't create the account. Check the email and try again.",
        );
      } finally {
        setBusy(false);
      }
    },
    [signUp],
  );

  useEffect(() => {
    const handleDirectorySignup = (event: Event) => {
      const detail = (event as CustomEvent<DirectoryProfile & { email: string }>)
        .detail;
      if (detail?.email) {
        void beginSignUp(detail.email, detail, detail.name);
      }
    };

    window.addEventListener("edu-connect:begin-signup", handleDirectorySignup);
    return () =>
      window.removeEventListener("edu-connect:begin-signup", handleDirectorySignup);
  }, [beginSignUp]);

  const sendCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === "signup") {
      await beginSignUp(email, pendingProfile, displayName);
      return;
    }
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
      if (mode === "signup") {
        const result = await signUp.verifications.verifyEmailCode({ code });
        if (result.error) throw result.error;
        if (signUp.status !== "complete") {
          const missingFields = signUp.missingFields;
          const [firstName = "", ...lastNameParts] = displayName
            .trim()
            .split(/\s+/)
            .filter(Boolean);
          const lastName = lastNameParts.join(" ");
          const nameUpdates = {
            ...(missingFields.includes("first_name") && firstName
              ? { firstName }
              : {}),
            ...(missingFields.includes("last_name") && lastName
              ? { lastName }
              : {}),
          };
          if (Object.keys(nameUpdates).length > 0) {
            const updated = await signUp.update(nameUpdates);
            if (updated.error) throw updated.error;
          }
        }
        if (signUp.status !== "complete") {
          const missing = signUp.missingFields.map((field) =>
            field.replaceAll("_", " "),
          );
          throw new Error(
            missing.length
              ? `This account still needs: ${missing.join(", ")}.`
              : "This account needs more information before it can be created.",
          );
        }
        const finalized = await signUp.finalize();
        if (finalized.error) throw finalized.error;
        if (pendingProfile) {
          window.dispatchEvent(
            new CustomEvent("edu-connect:profile-created", {
              detail: pendingProfile,
            }),
          );
        }
      } else {
        const result = await signIn.emailCode.verifyCode({ code });
        if (result.error) throw result.error;
        if (signIn.status !== "complete") {
          throw new Error("This account needs another verification step.");
        }
        const finalized = await signIn.finalize();
        if (finalized.error) throw finalized.error;
        if (pendingProfile) {
          window.dispatchEvent(
            new CustomEvent("edu-connect:profile-created", {
              detail: pendingProfile,
            }),
          );
        }
      }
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

  const resendCode = async () => {
    setError("");
    setBusy(true);
    try {
      const result =
        mode === "signup"
          ? await signUp.verifications.sendEmailCode()
          : await signIn.emailCode.sendCode({ emailAddress: email.trim() });
      if (result.error) throw result.error;
      setMessage(`A new 6-digit code was sent to ${email.trim()}.`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't send another code. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const changeEmail = () => {
    if (mode === "signup") void signUp.reset();
    else void signIn.reset();
    setStep("email");
    setCode("");
    setMessage("");
    setError("");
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
              {step === "email"
                ? mode === "signup"
                  ? "Join the circle."
                  : "Welcome back."
                : "Check your inbox."}
            </h2>
            <p className="login-description">
              {step === "email"
                ? mode === "signup"
                  ? "Create an account with your email. We'll send a code to verify it."
                  : "Enter your email and we'll send you a one-time login code."
                : mode === "signup"
                  ? `Enter the 6-digit code to verify ${email.trim()} and create your account.`
                  : `We sent a 6-digit code to ${email.trim()}.`}
            </p>
            {step === "email" ? (
              <form onSubmit={sendCode}>
                {mode === "signup" && (
                  <>
                    <label className="login-label" htmlFor="signup-name">
                      Your name
                    </label>
                    <input
                      id="signup-name"
                      className="login-input"
                      type="text"
                      autoComplete="name"
                      required
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder="e.g. Sam Rivera"
                    />
                  </>
                )}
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
                  {busy
                    ? mode === "signup"
                      ? "Creating account…"
                      : "Sending…"
                    : mode === "signup"
                      ? "Create account"
                      : "Send 6-digit code"}
                </button>
                <button
                  className="login-back"
                  type="button"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup");
                    setError("");
                    setMessage("");
                  }}
                >
                  {mode === "signup"
                    ? "Already have an account? Log in"
                    : "New here? Create an account"}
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
                <button
                  className="login-submit"
                  disabled={busy || code.length !== 6}
                  type="submit"
                >
                  {busy
                    ? "Checking…"
                    : mode === "signup"
                      ? "Verify and create account"
                      : "Log in"}
                </button>
                <button
                  className="login-back"
                  type="button"
                  disabled={busy}
                  onClick={resendCode}
                >
                  Resend code
                </button>
                <button
                  className="login-back"
                  type="button"
                  disabled={busy}
                  onClick={changeEmail}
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
