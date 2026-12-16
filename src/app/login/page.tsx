"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
import { useShop } from "@/components/shop-provider";
import { apiJson } from "@/lib/client-api";

export default function LoginPage() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, refreshUser, refreshShopData, signOut } = useShop();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name");
    const email = formData.get("email");
    const password = formData.get("password");
    if (typeof email !== "string" || typeof password !== "string") {
      setMessage("Enter your email and password to continue.");
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    try {
      await apiJson(isRegistering ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          ...(isRegistering && typeof name === "string" ? { name } : {}),
          email,
          password,
        }),
      });
      await Promise.all([refreshUser(), refreshShopData()]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    setMessage("");
    try {
      await signOut();
      setIsRegistering(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign out. Try again.");
    }
  }

  return (
    <main className="page-main">
      <section className="auth-page">
        <div className="auth-card">
          <div className="auth-icon"><UserRound size={22} /></div>
          <span className="eyebrow">WELCOME TO SHOPSMART</span>
          {user ? (
            <div className="signed-in-panel">
              <h1>Welcome, {user.name}</h1>
              <p>Signed in as {user.email}</p>
              <button type="button" className="primary-button auth-submit" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          ) : (
            <>
              <h1>{isRegistering ? "Create your account" : "Welcome back"}</h1>
              <p>Sign in to keep your shopping experience close at hand.</p>
              <form onSubmit={handleSubmit}>
                {isRegistering && (
                  <label>
                    Name
                    <input name="name" autoComplete="name" required placeholder="Your name" />
                  </label>
                )}
                <label>
                  Email address
                  <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
                </label>
                <label>
                  Password
                  <input name="password" type="password" autoComplete={isRegistering ? "new-password" : "current-password"} minLength={8} required placeholder="At least 8 characters" />
                </label>
                <button type="submit" className="primary-button auth-submit" disabled={isSubmitting}>
                  {isSubmitting ? "Please wait..." : isRegistering ? "Create account" : "Sign in"}
                  {!isSubmitting && <ArrowRight size={16} />}
                </button>
              </form>
              <button
                type="button"
                className="text-button auth-switch"
                onClick={() => {
                  setIsRegistering((registering) => !registering);
                  setMessage("");
                }}
              >
                {isRegistering ? "Already have an account? Sign in" : "New to ShopSmart? Create an account"}
              </button>
            </>
          )}
          {message && <p className="form-message" role="alert">{message}</p>}
          <p className="auth-note">Your account is stored locally in the ShopSmart SQLite database. Passwords are never stored in plain text.</p>
          <Link href="/products" className="continue-shopping">Continue browsing</Link>
        </div>
      </section>
    </main>
  );
}
