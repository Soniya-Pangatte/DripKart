import { create } from "zustand";
import { supabase } from "./supabaseClient";

const POST_AUTH_REDIRECT_KEY = "dripkart_post_auth_redirect";

let authSubscription = null;
let initPromise = null;

function sanitizeRedirectPath(path) {
  if (typeof path !== "string") return "/";
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  return path;
}

export function savePostAuthRedirect(path) {
  try {
    const safePath = sanitizeRedirectPath(path);
    if (safePath !== "/") {
      sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, safePath);
    } else {
      sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function consumePostAuthRedirect() {
  try {
    const saved = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    return sanitizeRedirectPath(saved || "/");
  } catch {
    return "/";
  }
}

function formatAuthError(err, fallbackMessage) {
  const message = err?.message || fallbackMessage;
  if (/invalid login credentials/i.test(message)) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (/email not confirmed/i.test(message)) {
    return "Please verify your email address before logging in.";
  }
  if (/user already registered/i.test(message)) {
    return "An account with this email already exists. Please log in instead.";
  }
  return message;
}

export const useAuthStore = create((set, get) => ({
  user: null,
  session: null,
  loading: false,
  oauthLoading: false,
  authInitialized: false,
  isPasswordRecovery: false,
  error: null,

  setUser: (user) => set({ user }),
  clearError: () => set({ error: null }),
  resetTransientState: () => set({ error: null, loading: false, oauthLoading: false }),

  initializeAuth: async () => {
    if (!authSubscription) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        set((state) => ({
          session: session ?? null,
          user: session?.user ?? null,
          authInitialized: true,
          isPasswordRecovery:
            event === "PASSWORD_RECOVERY"
              ? true
              : event === "SIGNED_OUT"
                ? false
                : state.isPasswordRecovery,
        }));
      });
      authSubscription = subscription;
    }

    if (initPromise) {
      return initPromise;
    }

    initPromise = (async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          await supabase.auth.signOut().catch(() => {});
          set({
            session: null,
            user: null,
            authInitialized: true,
          });
          return null;
        }

        const session = data?.session ?? null;
        set({
          session,
          user: session?.user ?? null,
          authInitialized: true,
        });
        return session;
      } catch {
        set({
          session: null,
          user: null,
          authInitialized: true,
        });
        return null;
      }
    })();

    return initPromise;
  },

  signUp: async ({ email, password, firstName, lastName, gender }) => {
    set({ loading: true, error: null });
    try {
      const cleanEmail = email.trim();
      const cleanFirstName = firstName.trim();
      const cleanLastName = lastName.trim();

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            first_name: cleanFirstName,
            last_name: cleanLastName,
            full_name: `${cleanFirstName} ${cleanLastName}`.trim(),
            gender,
          },
        },
      });

      if (error) throw error;

      // Supabase returns an empty identities array without an error when email confirmation
      // is enabled and the email is already registered.
      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        throw new Error(
          "An account with this email already exists. Please log in instead."
        );
      }

      if (data?.session) {
        set({
          user: data.session.user ?? data.user ?? null,
          session: data.session,
          authInitialized: true,
        });
      }

      return {
        ...data,
        requiresEmailConfirmation: !data?.session,
      };
    } catch (err) {
      const message = formatAuthError(err, "Unable to create account.");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },

  signIn: async ({ email, password }) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      set({
        user: data.user ?? data.session?.user ?? null,
        session: data.session ?? null,
        authInitialized: true,
      });

      return data;
    } catch (err) {
      const message = formatAuthError(err, "Unable to sign in.");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },

  signInWithGoogle: async (redirectPath = "/") => {
    if (get().oauthLoading || get().loading) {
      return null;
    }

    set({ oauthLoading: true, error: null });
    try {
      savePostAuthRedirect(redirectPath);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
      return data;
    } catch (err) {
      const message = formatAuthError(
        err,
        "Unable to start Google sign in. Please try again."
      );
      set({ error: message, oauthLoading: false });
      throw new Error(message);
    }
  },

  resetPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      return true;
    } catch (err) {
      const message = formatAuthError(
        err,
        "Unable to send password reset email."
      );
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },

  updatePassword: async (newPassword) => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      set({
        user: data?.user ?? get().user,
        isPasswordRecovery: false,
      });
      return data;
    } catch (err) {
      const message = formatAuthError(err, "Unable to update password.");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      set({
        user: null,
        session: null,
        isPasswordRecovery: false,
      });
    } catch (err) {
      const message = formatAuthError(err, "Unable to sign out.");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },
}));