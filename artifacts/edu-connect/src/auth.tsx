import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  SignIn,
  SignUp,
  ClerkProvider,
  useClerk,
  useSignIn,
  useSignUp,
  useUser,
} from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { trackEvent } from "./analytics";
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
  const { signUp } = useSignUp();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<
    "credentials" | "code" | "reset-code" | "new-password"
  >("credentials");
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const notifiedAuthenticatedUser = useRef<string | null>(null);

  const close = () => {
    setIsOpen(false);
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setStep("credentials");
    setMode("signin");
    setMessage("");
    setError("");
  };

  const beginSignUp = useCallback(
    (emailAddress = "") => {
      const normalizedEmail = emailAddress.trim();
      setEmail(normalizedEmail);
      setPassword("");
      setConfirmPassword("");
      setStep("credentials");
      setMode("signup");
      setIsOpen(true);
      setError("");
      setMessage("");
    },
    [],
  );

  useEffect(() => {
    const handleSignupRequest = () => {
      if (isSignedIn) {
        window.dispatchEvent(
          new CustomEvent("edu-connect:create-profile", {
            detail: { email: user?.primaryEmailAddress?.emailAddress ?? "" },
          }),
        );
        return;
      }
      beginSignUp();
    };

    window.addEventListener("edu-connect:request-signup", handleSignupRequest);
    return () =>
      window.removeEventListener("edu-connect:request-signup", handleSignupRequest);
  }, [beginSignUp, isSignedIn, user]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user?.id) {
      notifiedAuthenticatedUser.current = null;
      return;
    }
    if (notifiedAuthenticatedUser.current === user.id) return;
    notifiedAuthenticatedUser.current = user.id;
    window.dispatchEvent(
      new CustomEvent("edu-connect:account-authenticated", {
        detail: { email: user.primaryEmailAddress?.emailAddress ?? "" },
      }),
    );
  }, [isLoaded, isSignedIn, user?.id, user?.primaryEmailAddress?.emailAddress]);

  useEffect(() => {
    if (!isSignedIn) {
      setIsAccountMenuOpen(false);
      return;
    }
    if (!isAccountMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !accountMenuRef.current?.contains(event.target)
      ) {
        setIsAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsAccountMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isAccountMenuOpen, isSignedIn]);

  const sendCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const normalizedEmail = email.trim();
      if (
        (mode === "signup" || mode === "signin") &&
        !/^[a-z0-9._%+-]+@sjsu\.edu$/i.test(normalizedEmail)
      ) {
        throw new Error("Use your SJSU email address.");
      }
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
      } else if (mode === "signin") {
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

  const startGoogleSignIn = async () => {
    setError("");
    setBusy(true);
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
    const appUrl = `${window.location.origin}${basePath}/`;
    const callbackUrl = `${window.location.origin}${basePath}/${mode === "signup" ? "sign-up" : "sign-in"}/sso-callback`;
    try {
      const ssoParams = {
        strategy: "oauth_google",
        redirectUrl: appUrl,
        redirectCallbackUrl: callbackUrl,
      } as const;
      const result =
        mode === "signup"
          ? await signUp.sso(ssoParams)
          : await signIn.sso(ssoParams);
      if (result.error) throw result.error;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Google sign-in could not be started. Please try again.",
      );
      setBusy(false);
    }
  };

  const startPasswordReset = async () => {
    const emailInput = document.getElementById(
      "login-email",
    ) as HTMLInputElement | null;
    if (!emailInput?.reportValidity()) return;

    const normalizedEmail = email.trim();
    setEmail(normalizedEmail);
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const created = await signIn.create({ identifier: normalizedEmail });
      if (!created.error) {
        await signIn.resetPasswordEmailCode.sendCode();
      }
    } catch {
      // Keep the response the same whether or not an account exists.
    } finally {
      setMode("reset");
      setStep("reset-code");
      setPassword("");
      setConfirmPassword("");
      setCode("");
      setMessage(
        "If an account exists for this email, a reset code should arrive shortly. Check your inbox and spam folder.",
      );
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
        trackEvent("account_action_completed", { action: "sign_up" });
      } else if (step === "reset-code") {
        const result = await signIn.resetPasswordEmailCode.verifyCode({ code });
        if (result.error || signIn.status !== "needs_new_password") {
          throw new Error(
            "That reset code couldn't be verified. Check it or request another code.",
          );
        }
        setCode("");
        setPassword("");
        setConfirmPassword("");
        setStep("new-password");
        setMessage("Choose a new password for your account.");
        return;
      } else {
        const result = await signIn.mfa.verifyEmailCode({ code });
        if (result.error) throw result.error;
        if (signIn.status !== "complete") {
          throw new Error("This account needs another verification step.");
        }
        const finalized = await signIn.finalize();
        if (finalized.error) throw finalized.error;
        trackEvent("account_action_completed", {
          action: mode === "reset" ? "password_reset" : "sign_in",
        });
      }
      close();
    } catch (cause) {
      setError(
        step === "reset-code"
          ? "That reset code couldn't be verified. Check it or request another code."
          : cause instanceof Error
            ? cause.message
            : "That code didn't work. Check it and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const submitNewPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Those passwords don't match.");
      return;
    }

    setBusy(true);
    try {
      const result = await signIn.resetPasswordEmailCode.submitPassword({
        password,
      });
      if (result.error) throw result.error;

      if (signIn.status === "complete") {
        const finalized = await signIn.finalize();
        if (finalized.error) throw finalized.error;
        trackEvent("account_action_completed", { action: "password_reset" });
        close();
        return;
      }

      if (
        signIn.status === "needs_second_factor" ||
        signIn.status === "needs_client_trust"
      ) {
        const emailCodeFactor = signIn.supportedSecondFactors.find(
          (factor) => factor.strategy === "email_code",
        );
        if (!emailCodeFactor) {
          throw new Error(
            "Your password was reset, but email-code verification isn't available for this account.",
          );
        }
        const sent = await signIn.mfa.sendEmailCode();
        if (sent.error) throw sent.error;
        setPassword("");
        setConfirmPassword("");
        setCode("");
        setStep("code");
        setMessage(
          `Your password was reset. Enter the 6-digit code sent to ${email.trim()} to finish signing in.`,
        );
        return;
      }

      throw new Error(
        "Your password reset needs another verification step. Please try again.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn't save that password. Check the requirements and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const resendCode = async () => {
    setError("");
    setBusy(true);
    try {
      if (step === "reset-code") {
        try {
          await signIn.resetPasswordEmailCode.sendCode();
        } catch {
          // Keep resend responses generic to avoid revealing account existence.
        }
        setMessage(
          "If an account exists for this email, another reset code should arrive shortly.",
        );
        return;
      }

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
    else {
      void signIn.reset();
      setMode("signin");
    }
    setStep("credentials");
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setMessage("");
    setError("");
  };

  if (!isLoaded) return null;

  const title =
    step === "credentials"
      ? mode === "signup"
        ? "Join the circle."
        : "Welcome back."
      : step === "new-password"
        ? "Choose a new password."
        : "Check your inbox.";
  const description =
    step === "credentials"
      ? mode === "signup"
        ? "Create an account with your email and password. We'll send a code to verify it."
        : "Enter your email and password. We'll send a code to finish logging in."
      : step === "reset-code"
        ? `If an account exists for ${email.trim()}, a reset code was sent. Enter it below.`
        : step === "new-password"
          ? "Your code is verified. Set and confirm your new password."
          : mode === "signup"
            ? `Enter the 6-digit code to verify ${email.trim()} and create your account.`
            : mode === "reset"
              ? `Your password was reset. Enter the 6-digit code sent to ${email.trim()} to finish signing in.`
              : `We sent a 6-digit code to ${email.trim()}.`;

  return (
    <>
      {isSignedIn ? (
        <div className="account-menu" ref={accountMenuRef}>
          <button
            className="login-trigger account-menu-trigger"
            type="button"
            data-testid="button-account-menu"
            aria-haspopup="menu"
            aria-expanded={isAccountMenuOpen}
            onClick={() => setIsAccountMenuOpen((open) => !open)}
          >
            Account <span aria-hidden="true">⌄</span>
          </button>
          {isAccountMenuOpen && (
            <div className="account-menu-list" role="menu">
              <button
                className="account-menu-item"
                type="button"
                role="menuitem"
                data-testid="button-create-profile"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  window.dispatchEvent(
                    new CustomEvent("edu-connect:create-profile", {
                      detail: {
                        email: user?.primaryEmailAddress?.emailAddress ?? "",
                      },
                    }),
                  );
                }}
              >
                Create profile
              </button>
              <button
                className="account-menu-item"
                type="button"
                role="menuitem"
                data-testid="button-edit-profile"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  window.dispatchEvent(
                    new CustomEvent("edu-connect:edit-profile", {
                      detail: {
                        email: user?.primaryEmailAddress?.emailAddress ?? "",
                      },
                    }),
                  );
                }}
              >
                Edit profile
              </button>
              <button
                className="account-menu-item"
                type="button"
                role="menuitem"
                data-testid="button-log-out"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  void clerk.signOut();
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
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
            <h2 id="login-title">{title}</h2>
            <p className="login-description">{description}</p>
            {step === "credentials" ? (
              <>
              <button
                className="login-google"
                type="button"
                disabled={busy}
                onClick={() => void startGoogleSignIn()}
              >
                <span className="google-mark" aria-hidden="true">G</span>
                {mode === "signup" ? "Continue with Google" : "Sign in with Google"}
              </button>
              <div className="login-divider" aria-hidden="true"><span>or continue with email</span></div>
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
                  placeholder="firstname.lastname@sjsu.edu"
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
                {mode === "signin" && (
                  <button
                    className="login-forgot"
                    type="button"
                    disabled={busy}
                    onClick={startPasswordReset}
                  >
                    Forgot password?
                  </button>
                )}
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
                    if (mode === "signin") {
                      void signIn.reset();
                      setMode("signup");
                      setStep("credentials");
                      setError("");
                      setMessage("");
                      return;
                    }
                    void signUp.reset();
                    setMode("signin");
                    setStep("credentials");
                    setPassword("");
                    setConfirmPassword("");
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
              </>
            ) : step === "reset-code" ? (
              <form onSubmit={verifyCode}>
                <label className="login-label" htmlFor="reset-code">
                  Password reset code
                </label>
                <input
                  id="reset-code"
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
                  {busy ? "Checking…" : "Verify reset code"}
                </button>
                <button
                  className="login-back"
                  type="button"
                  disabled={busy}
                  onClick={resendCode}
                >
                  Resend reset code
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
            ) : step === "new-password" ? (
              <form onSubmit={submitNewPassword}>
                <label className="login-label" htmlFor="new-password">
                  New password
                </label>
                <input
                  id="new-password"
                  className="login-input"
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <label className="login-label" htmlFor="confirm-password">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  className="login-input"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
                {message && <p className="login-message" role="status">{message}</p>}
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="login-submit" disabled={busy} type="submit">
                  {busy ? "Saving password…" : "Save new password"}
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
                      : mode === "reset"
                        ? "Finish logging in"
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

function AuthApp() {
  if (isSignInRoute) {
    return (
      <SignIn
        routing="path"
        path={signInPath}
        signUpUrl={signUpPath}
        fallbackRedirectUrl={`${authBasePath}/`}
      />
    );
  }
  if (isSignUpRoute) {
    return (
      <SignUp
        routing="path"
        path={signUpPath}
        signInUrl={signInPath}
        fallbackRedirectUrl={`${authBasePath}/`}
      />
    );
  }
  return <LoginControl />;
}

const authBasePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const signInPath = `${authBasePath}/sign-in`;
const signUpPath = `${authBasePath}/sign-up`;
const currentPath = window.location.pathname;
const isSignInRoute =
  currentPath === signInPath || currentPath.startsWith(`${signInPath}/`);
const isSignUpRoute =
  currentPath === signUpPath || currentPath.startsWith(`${signUpPath}/`);
if (isSignInRoute || isSignUpRoute) {
  document.body.classList.add("clerk-auth-route-mode");
}

createRoot(authRoot).render(
  <ClerkProvider
    publishableKey={clerkPublishableKey}
    proxyUrl={clerkProxyUrl}
  >
    <AuthApp />
  </ClerkProvider>,
);
