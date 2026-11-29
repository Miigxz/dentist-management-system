import { Router } from "express";
import { createSupabaseClient } from "../config/database.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter your email and password.",
    });
  }

  try {
    const { data, error } = await createSupabaseClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session || !data.user) {
      return res.status(401).json({
        success: false,
        message: "Email or password is incorrect.",
      });
    }

    return res.json({
      success: true,
      data: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
        user: { id: data.user.id, email: data.user.email },
      },
    });
  } catch (error) {
    console.error("Login request failed:", error);
    return res.status(500).json({
      success: false,
      message: "Sign in is temporarily unavailable.",
    });
  }
});

router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body ?? {};
  if (typeof refreshToken !== "string" || !refreshToken) {
    return res.status(400).json({
      success: false,
      message: "A refresh token is required.",
    });
  }

  try {
    const { data, error } = await createSupabaseClient().auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session || !data.user) {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please sign in again.",
      });
    }

    return res.json({
      success: true,
      data: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
        user: { id: data.user.id, email: data.user.email },
      },
    });
  } catch (error) {
    console.error("Session refresh failed:", error);
    return res.status(500).json({
      success: false,
      message: "Could not refresh your session.",
    });
  }
});

router.get("/session", requireAuth, (req, res) => {
  return res.json({
    success: true,
    data: { user: { id: req.user.id, email: req.user.email } },
  });
});

export default router;
