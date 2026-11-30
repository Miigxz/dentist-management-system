import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarPlus,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";

const currentYear = new Date().getFullYear();

const Login = () => {
  const { signInWithPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithPassword(email, password);
      navigate("/", { replace: true });
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-base-200 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-primary p-12 text-primary-content lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-28 -top-28 size-96 rounded-full border border-primary-content/10" />
        <div className="absolute -bottom-44 -left-36 size-[34rem] rounded-full border border-primary-content/10" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary-content/15">
            <HeartPulse size={23} aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-wide">
            HAPPY DOCTOR
          </span>
        </div>

        <div className="relative max-w-xl">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-content/20 bg-primary-content/10 px-3 py-1.5 text-xs font-medium">
            <Sparkles size={14} aria-hidden="true" />
            Care that keeps you smiling
          </span>
          <h1 className="text-4xl font-semibold leading-tight xl:text-5xl">
            A calmer way to care for every smile.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-primary-content/75">
            Sign in to manage your clinic, support your team, and keep each day
            running smoothly.
          </p>
          <div className="mt-10 flex items-center gap-3 rounded-2xl border border-primary-content/15 bg-primary-content/10 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-content/15">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium">Your clinic workspace</p>
              <p className="mt-0.5 text-xs text-primary-content/70">
                Secure access for your care team
              </p>
            </div>
          </div>
        </div>
        <p className="relative text-xs text-primary-content/60">
          © {currentYear} Happy Doctor Dental Clinic
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-content">
              <HeartPulse size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">Happy Doctor</p>
              <p className="text-xs text-base-content/60">Dental Clinic</p>
            </div>
          </div>

          <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-xl shadow-base-content/5 sm:p-9">
            <div className="mb-8">
              <p className="text-sm font-medium text-primary">WELCOME BACK</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                Sign in to your account
              </h2>
              <p className="mt-2 text-sm leading-6 text-base-content/60">
                Enter your clinic credentials to continue.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="form-control w-full">
                <span className="label-text mb-2 font-medium">
                  Email address
                </span>
                <span className="input input-bordered flex w-full items-center gap-3 bg-base-100 focus-within:outline-primary">
                  <Mail
                    size={18}
                    className="text-base-content/45"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@clinic.com"
                    className="grow bg-transparent outline-none"
                  />
                </span>
              </label>

              <label className="form-control w-full">
                <span className="label-text mb-2 font-medium">Password</span>
                <span className="input input-bordered flex w-full items-center gap-3 bg-base-100 focus-within:outline-primary">
                  <LockKeyhole
                    size={18}
                    className="text-base-content/45"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="grow bg-transparent outline-none"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="text-base-content/50 hover:text-base-content"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-error/10 px-4 py-3 text-sm text-error"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary mt-5 w-full"
              >
                {loading ? (
                  <span
                    className="loading loading-spinner loading-sm"
                    aria-label="Signing in"
                  />
                ) : (
                  <>
                    Sign in <ArrowRight size={17} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-base-content/40">
              <span className="h-px flex-1 bg-base-300" />
              <span>OR</span>
              <span className="h-px flex-1 bg-base-300" />
            </div>
            <Link to="/create-appointment" className="btn btn-outline w-full">
              <CalendarPlus size={17} aria-hidden="true" />
              Create appointment
            </Link>

            <p className="mt-6 text-center text-xs leading-5 text-base-content/50">
              Need access? Contact your clinic administrator.
            </p>
          </div>
          <p className="mt-6 text-center text-xs text-base-content/45">
            Happy Doctor Dental Clinic · Team portal
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
