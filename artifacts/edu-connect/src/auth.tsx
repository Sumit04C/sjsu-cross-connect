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
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"credentials" | "code">("credentials");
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
    setPassword("");
    setCode("");
    setStep("credentials");
    setMode("signin");
    setPendingProfile(null);
    setMessage("");
    setError("");
  };

  const beginSignUp = useCallback(
    (
      emailAddress: string,
      profile: DirectoryProfile | null = null,
      fullName = "",
    ) => {
      const normalizedEmail = emailAddress.trim();
      setEmail(normalizedEmail);
      setDisplayName(fullName);
      setPassword("");
      setStep("credentials");
      setMode("signup");
      setPendingProfile(profile);
      setIsOpen(true);
      setError("");
      setMessage("");
    },
    [],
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
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const normalizedEmail = email.trim();
      if (mode === "signup") {
        const created = await signUp.password({
          emailAddress: normalizedEmail,
          password,
        });
        if (created.error) {
          if (signUp.isTransferable) {
            throw new Error(
              "An account already exists with this email. Choose Log in below.",
            );
          }
          throw created.error;
        }
        const sent = await signUp.verifications.sendEmailCode();
        if (sent.error) throw sent.error;
        setPassword("");
        setMessage(`Enter the 6-digit code sent to ${normalizedEmail}.`);
      } else {
        const passwordResult = await signIn.password({
          emailAddress: normalizedEmail,
          password,
        });
        if (passwordResult.error) throw passwordResult.error;

        const requiresSecondFactor =
          signIn.status === "needs_second_factor" ||
          signIn.status === "needs_client_trust";
        if (!requiresSecondFactor) {
          throw new Error(
            "Password was accepted, but email-code verification is not enabled as a second factor. Sign-in was not completed.",
          );
        }

        const emailCodeFactor = signIn.supportedSecondFactors.find(
          (factor) => factor.strategy === "email_code",
        );
        if (!emailCodeFactor) {
          throw new Error(
            "Email-code verification is not configured as a second factor for this account.",
          );
        }
        const sent = await signIn.mfa.sendEmailCode();
        if (sent.error) throw sent.error;
        setPassword("");
        setMessage(`Enter the 6-digit code sent to ${normalizedEmail}.`);
      }
      setStep("code");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't continue. Check your details and try again.",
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
          const [firstName = ""] = displayName
            .trim()
            .split(/\s+/)
            .filter(Boolean);
          const nameUpdates = {
            ...(missingFields.includes("first_name") && firstName
              ? { firstName }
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
        const result = await signIn.mfa.verifyEmailCode({ code });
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
          : await signIn.mfa.sendEmailCode();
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
    setStep("credentials");
    setPassword("");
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
              {step === "credentials"
                ? mode === "signup"
                  ? "Join the circle."
                  : "Welcome back."
                : "Check your inbox."}
            </h2>
            <p className="login-description">
              {step === "credentials"
                ? mode === "signup"
                  ? "Create an account with your email and password. We'll send a code to verify it."
                  : "Enter your email and password. We'll send a code to finish logging in."
                : mode === "signup"
                  ? `Enter the 6-digit code to verify ${email.trim()} and create your account.`
                  : `We sent a 6-digit code to ${email.trim()}.`}
            </p>
            {step === "credentials" ? (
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
                <label className="login-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  className="login-input"
                  type="password"
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="login-submit" disabled={busy} type="submit">
                  {busy
                    ? mode === "signup"
                      ? "Creating account…"
                      : "Checking password…"
                    : mode === "signup"
                      ? "Create account"
                      : "Continue to code"}
                </button>
                <button
                  className="login-back"
                  type="button"
                  onClick={() => {
                    if (mode === "signup") void signUp.reset();
                    else void signIn.reset();
                    setMode(mode === "signup" ? "signin" : "signup");
                    setStep("credentials");
                    setPassword("");
                    setCode("");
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
