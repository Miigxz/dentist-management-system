import { createSupabaseClient } from "../config/database.js";

const requireAuth = async (req, res, next) => {
  const authorization = req.get("authorization");
  const accessToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : null;

  if (!accessToken) {
    return res.status(401).json({
      success: false,
      message: "Please sign in to continue.",
    });
  }

  try {
    const authClient = createSupabaseClient();
    const { data, error } = await authClient.auth.getUser(accessToken);
    if (error || !data.user) {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please sign in again.",
      });
    }

    req.user = data.user;
    req.supabase = createSupabaseClient({
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
    return next();
  } catch (error) {
    return next(error);
  }
};

export default requireAuth;
