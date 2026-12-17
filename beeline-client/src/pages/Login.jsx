import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ArrowRight,
  Fingerprint,
  ScrollText,
  KeyRound,
  LifeBuoy,
} from "lucide-react";

import api from "../services/api";

/* -------------------------------------------------------------------------- */
/*  Floating money                                                            */
/* -------------------------------------------------------------------------- */

// Seeded random so the layout stays the same between re-renders
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildMoney({ seed, bills, coins }) {
  const rand = seededRandom(seed);
  const items = [];

  for (let i = 0; i < bills; i++) {
    items.push({
      id: `bill-${i}`,
      type: "bill",
      symbol: i % 3 === 0 ? "$" : "Rs",
      left: 2 + rand() * 94,
      scale: 0.7 + rand() * 0.9,
      duration: 18 + rand() * 16,
      delay: -rand() * 34,
      sway: (rand() - 0.5) * 160,
      rot0: (rand() - 0.5) * 50,
      rot1: (rand() - 0.5) * 120,
      opacity: 0.14 + rand() * 0.26,
      blur: rand() > 0.7 ? 1.5 : 0,
    });
  }

  for (let i = 0; i < coins; i++) {
    items.push({
      id: `coin-${i}`,
      type: "coin",
      symbol: i % 2 === 0 ? "$" : "Rs",
      left: 2 + rand() * 94,
      scale: 0.6 + rand() * 0.8,
      duration: 14 + rand() * 14,
      delay: -rand() * 28,
      sway: (rand() - 0.5) * 120,
      rot0: 0,
      rot1: 0,
      opacity: 0.18 + rand() * 0.28,
      blur: rand() > 0.75 ? 1.5 : 0,
      spin: 2.5 + rand() * 3,
    });
  }

  return items;
}

/* -------------------------------------------------------------------------- */
/*  Keyframes (the only custom CSS - everything else is Tailwind utilities)   */
/* -------------------------------------------------------------------------- */

const keyframes = `
  @keyframes bl-rise {
    0%   { transform: translate3d(0,0,0) rotate(var(--r0)) scale(var(--s)); opacity: 0; }
    12%  { opacity: var(--o); }
    85%  { opacity: var(--o); }
    100% { transform: translate3d(var(--sway), calc(var(--travel) * -1), 0) rotate(var(--r1)) scale(var(--s)); opacity: 0; }
  }
  @keyframes bl-coin-spin { to { transform: rotateY(360deg); } }
  @keyframes bl-draw { 0% { stroke-dashoffset: 1; } 55%,100% { stroke-dashoffset: 0; } }
  @keyframes bl-area { 0%,45% { opacity: 0; } 65%,100% { opacity: 1; } }
  @keyframes bl-pulse { 0%,100% { transform: scale(1); opacity: .9; } 50% { transform: scale(2.4); opacity: 0; } }
  @keyframes bl-drift { 0%,100% { transform: translate(0,0) rotate(0); } 50% { transform: translate(14px,-18px) rotate(8deg); } }
  @keyframes bl-blob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(40px,-30px) scale(1.12); } }
  @keyframes bl-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @keyframes bl-card-in { from { opacity: 0; transform: translateY(24px) scale(.985); } to { opacity: 1; transform: none; } }
  @keyframes bl-form-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  @keyframes bl-shake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-6px); } 40%,80% { transform: translateX(6px); } }
  @keyframes bl-bar { 0%,100% { width: 3rem; } 50% { width: 1.25rem; } }

  /* Pieces that Tailwind can't express as single utilities */
  .bl-btn::after {
    content: ""; position: absolute; inset: 0;
    background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.28) 50%, transparent 70%);
    transform: translateX(-120%); transition: transform .8s ease;
  }
  .bl-btn:not(:disabled):hover::after { transform: translateX(120%); }

  @media (prefers-reduced-motion: reduce) {
    .bl-anim, .bl-anim * { animation: none !important; }
    .bl-money { opacity: 0 !important; }
    .bl-line { stroke-dashoffset: 0 !important; }
  }
`;

/* -------------------------------------------------------------------------- */
/*  Money pieces                                                              */
/* -------------------------------------------------------------------------- */

function Banknote({ symbol }) {
  const value = symbol === "$" ? "10" : "100";
  return (
    <div className="relative flex h-[34px] w-[68px] items-center justify-center overflow-hidden rounded-md border border-white/40 bg-gradient-to-br from-white/25 to-white/10 shadow-[0_4px_14px_rgba(20,5,45,0.25)]">
      <div className="absolute inset-[3px] rounded-[4px] border border-white/25" />
      <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-white/50 bg-white/15 text-[10px] font-extrabold text-white">
        {symbol}
      </div>
      <span className="absolute left-1.5 top-[3px] text-[6px] font-bold text-white/80">{value}</span>
      <span className="absolute bottom-[3px] right-1.5 text-[6px] font-bold text-white/80">{value}</span>
    </div>
  );
}

function Coin({ symbol, spin }) {
  return (
    <div style={{ perspective: 400 }}>
      <div
        className="bl-anim flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/50 bg-gradient-to-br from-amber-200/50 to-amber-400/25 text-[11px] font-extrabold text-white shadow-[0_4px_12px_rgba(20,5,45,0.25)] [animation:bl-coin-spin_var(--spin)_linear_infinite] [transform-style:preserve-3d]"
        style={{ "--spin": `${spin}s` }}
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/40">
          {symbol}
        </div>
      </div>
    </div>
  );
}

function FloatingMoney({ seed, bills, coins, travel, className = "" }) {
  const items = useMemo(() => buildMoney({ seed, bills, coins }), [seed, bills, coins]);

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {items.map((item) => (
        <div
          key={item.id}
          className="bl-anim bl-money absolute -bottom-24 will-change-transform [animation:bl-rise_var(--d)_linear_var(--delay)_infinite]"
          style={{
            left: `${item.left}%`,
            filter: item.blur ? `blur(${item.blur}px)` : undefined,
            "--d": `${item.duration}s`,
            "--delay": `${item.delay}s`,
            "--sway": `${item.sway}px`,
            "--r0": `${item.rot0}deg`,
            "--r1": `${item.rot1}deg`,
            "--s": item.scale,
            "--o": item.opacity,
            "--travel": travel,
          }}
        >
          {item.type === "bill" ? <Banknote symbol={item.symbol} /> : <Coin symbol={item.symbol} spin={item.spin} />}
        </div>
      ))}
    </div>
  );
}

/* Line chart that draws itself behind the left panel content */
function GrowthChart() {
  return (
    <svg
      className="bl-anim pointer-events-none absolute inset-x-0 bottom-0 h-[46%] w-full"
      viewBox="0 0 600 260"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bl-area-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        className="[animation:bl-area_9s_ease-in-out_infinite]"
        d="M0 220 L70 196 L130 208 L200 160 L270 172 L340 112 L410 128 L480 66 L540 84 L600 28 L600 260 L0 260 Z"
        fill="url(#bl-area-fill)"
      />
      <path
        className="bl-line [animation:bl-draw_9s_ease-in-out_infinite] [stroke-dasharray:1] [stroke-dashoffset:1]"
        pathLength="1"
        d="M0 220 L70 196 L130 208 L200 160 L270 172 L340 112 L410 128 L480 66 L540 84 L600 28"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        className="[animation:bl-pulse_2s_ease-out_infinite] [transform-box:fill-box] [transform-origin:center]"
        cx="600"
        cy="28"
        r="5"
        fill="#fff"
      />
    </svg>
  );
}

/* Glass information cards that fill the side space on wide screens */
function InfoChip({ icon: Icon, title, text, className = "", delay = "0s" }) {
  return (
    <div
      className={`bl-anim absolute hidden w-60 items-start gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4 text-white shadow-[0_12px_40px_rgba(0,0,0,0.25)] backdrop-blur-md [animation:bl-bob_7s_ease-in-out_infinite] min-[1700px]:flex ${className}`}
      style={{ animationDelay: delay }}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-purple-100">
        <Icon size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-xs leading-5 text-purple-200/80">{text}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Login page                                                                */
/* -------------------------------------------------------------------------- */

const fieldBox =
  "group/field flex h-14 items-center gap-3 rounded-xl border border-[#e8e2ef] bg-[#fcfbfe] px-4 transition-all duration-300 focus-within:-translate-y-0.5 focus-within:border-[#8051b2] focus-within:bg-white focus-within:shadow-[0_8px_24px_rgba(128,81,178,0.12)] focus-within:ring-4 focus-within:ring-purple-100";

const fieldIcon =
  "shrink-0 text-[#977bb5] transition-colors group-focus-within/field:text-[#60338f]";

const rise = "bl-anim [animation:bl-form-in_.7s_cubic-bezier(.22,1,.36,1)_both]";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const showError = (message) => {
    setError(message);
    setShakeKey((k) => k + 1);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!email.trim() || !password) {
      showError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const data = response.data;

      if (!data.success) {
        showError(data.message || "Login failed.");
        return;
      }

      if (String(data.user?.role || "").trim().toLowerCase() !== "admin") {
        showError("You are not authorized to access the admin panel.");
        return;
      }

      if (!data.token || !data.user) {
        showError("Invalid server response. Please try again.");
        return;
      }

      localStorage.setItem("beelineToken", data.token);
      localStorage.setItem("beelineUser", JSON.stringify(data.user));

      setSuccess(true);
      setTimeout(() => navigate("/admin/dashboard", { replace: true }), 1000);
    } catch (err) {
      showError(
        err.response?.data?.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const stagger = (i) => ({ animationDelay: `${0.25 + i * 0.09}s` });

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#150827] via-[#2a1450] to-[#48247c]">
      <style>{keyframes}</style>

      {success && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-[100] flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-5 py-4 text-sm text-[#292038] shadow-xl"
        >
          <ShieldCheck size={21} className="shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold">Login successful</p>
            <p className="mt-0.5 text-[#898193]">Redirecting to the admin dashboard...</p>
          </div>
        </div>
      )}

      {/* ---------------- Full-page background ---------------- */}

      {/* Grid, fading out toward the edges */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
        aria-hidden="true"
      />

      {/* Glowing colour pools */}
      <div className="bl-anim pointer-events-none absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-[#8051b2]/30 blur-[120px] [animation:bl-blob_16s_ease-in-out_infinite]" />
      <div className="bl-anim pointer-events-none absolute -bottom-40 -right-32 h-[36rem] w-[36rem] rounded-full bg-[#a77bd6]/20 blur-[130px] [animation:bl-blob_20s_ease-in-out_infinite_reverse]" />

      {/* Large decorative rings */}
      <div className="bl-anim pointer-events-none absolute -left-48 bottom-10 h-[30rem] w-[30rem] rounded-full border-[60px] border-white/[0.03] [animation:bl-drift_24s_ease-in-out_infinite]" />
      <div className="bl-anim pointer-events-none absolute -right-40 top-4 h-[26rem] w-[26rem] rounded-full border-[50px] border-white/[0.03] [animation:bl-drift_28s_ease-in-out_infinite_reverse]" />

      {/* Money rising across the whole page */}
      <FloatingMoney seed={7} bills={16} coins={12} travel="125vh" />

      {/* ---------------- Top bar ---------------- */}

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2 text-sm font-medium text-purple-100/90">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          BeeLine Admin Console
        </div>

        <a
          href="mailto:support@beeline.lk"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-purple-100 backdrop-blur transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <LifeBuoy size={15} />
          Need help?
        </a>
      </header>

      {/* ---------------- Main ---------------- */}

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-6 sm:px-8">
        {/* Side info cards (shown on screens 1700px and wider) */}
        <InfoChip
          icon={Fingerprint}
          title="Authorized access only"
          text="Only verified administrators can sign in to this portal."
          className="left-[3%] top-[22%]"
        />
        <InfoChip
          icon={ScrollText}
          title="Activity tracking"
          text="Administrative actions are recorded for accountability."
          className="left-[5%] bottom-[20%]"
          delay="-3s"
        />
        <InfoChip
          icon={KeyRound}
          title="Role-based permissions"
          text="Each administrator sees only what their role allows."
          className="right-[3%] top-[30%]"
          delay="-5s"
        />
        <InfoChip
          icon={ShieldCheck}
          title="Protected session"
          text="Sign out when you finish, especially on shared devices."
          className="right-[5%] bottom-[16%]"
          delay="-1.5s"
        />

        {/* Card */}
        <div className="bl-anim relative grid min-h-[650px] w-full max-w-6xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-[0_30px_90px_rgba(0,0,0,0.45)] ring-1 ring-white/10 [animation:bl-card-in_.8s_cubic-bezier(.22,1,.36,1)_both] lg:grid-cols-2">
          {/* LEFT BRANDING SECTION */}

          <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#48247c] via-[#60338f] to-[#8051b2] p-12 text-white lg:flex xl:p-16">
            <div className="bl-anim absolute -right-24 -top-24 h-80 w-80 rounded-full border-[45px] border-white/5 [animation:bl-drift_18s_ease-in-out_infinite]" />
            <div className="bl-anim absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[55px] border-white/5 [animation:bl-drift_22s_ease-in-out_infinite_reverse]" />

            <GrowthChart />
            <FloatingMoney seed={42} bills={9} coins={6} travel="950px" />

            {/* Brand */}
            <div className="relative z-10 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-white text-2xl font-extrabold">
                B
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">
                BeeLine
              </h1>
            </div>

            {/* Main content */}
            <div className="relative z-10 max-w-lg">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-widest text-purple-100 backdrop-blur-sm">
                <ShieldCheck size={15} />
                SECURE ADMIN PORTAL
              </div>

              <h2 className="text-4xl font-extrabold leading-tight text-white xl:text-5xl">
                Smarter Financial
                <br />
                Management.
              </h2>

              <p className="mt-6 max-w-md text-base leading-8 text-purple-100">
                Manage investments, shareholders and financial operations
                through one secure and intelligent platform.
              </p>

              <div className="mt-10 flex items-center gap-3">
                <div className="bl-anim h-1.5 w-12 rounded-full bg-white [animation:bl-bar_4s_ease-in-out_infinite]" />
                <div className="h-1.5 w-5 rounded-full bg-white/30" />
                <div className="h-1.5 w-5 rounded-full bg-white/30" />
              </div>
            </div>

            {/* Footer */}
            <div className="relative z-10 border-t border-white/15 pt-6 text-sm text-purple-200">
              © 2026 BeeLine Investment (Pvt) Ltd.
              <p className="mt-1 text-xs text-purple-300">All rights reserved.</p>
            </div>
          </section>

          {/* RIGHT LOGIN SECTION */}

          <section className="flex flex-col justify-center px-7 py-12 sm:px-14 lg:px-12 xl:px-20">
            {/* Mobile logo */}
            <div className={`${rise} mb-12 flex items-center gap-3 lg:hidden`} style={stagger(0)}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#60338f] text-xl font-extrabold text-white">
                B
              </div>
              <span className="text-2xl font-extrabold text-[#60338f]">BeeLine</span>
            </div>

            {/* Heading */}
            <div className={`${rise} mb-9`} style={stagger(0)}>
              <p className="mb-3 text-xs font-bold tracking-[0.2em] text-[#8051b2]">
                ADMINISTRATOR PORTAL
              </p>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#292038] sm:text-4xl">
                Welcome Back!
              </h2>
              <p className="mt-3 text-sm leading-7 text-[#898193]">
                Please enter your credentials to access your BeeLine
                administrator account.
              </p>
            </div>

            {/* Login form */}
            <form onSubmit={handleLogin} className="space-y-6">
              {/* Email */}
              <div className={rise} style={stagger(1)}>
                <label htmlFor="email" className="mb-2.5 block text-sm font-semibold text-[#352b43]">
                  Email Address
                </label>
                <div className={fieldBox}>
                  <Mail size={19} className={fieldIcon} />
                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                    className="w-full bg-transparent text-sm text-[#352b43] outline-none placeholder:text-[#b1a9ba]"
                  />
                </div>
              </div>

              {/* Password */}
              <div className={rise} style={stagger(2)}>
                <label htmlFor="password" className="mb-2.5 block text-sm font-semibold text-[#352b43]">
                  Password
                </label>
                <div className={fieldBox}>
                  <LockKeyhole size={19} className={fieldIcon} />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full bg-transparent text-sm text-[#352b43] outline-none placeholder:text-[#b1a9ba]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="shrink-0 text-[#977bb5] transition hover:text-[#60338f]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Error message (re-keyed so the shake replays each time) */}
              {error && (
                <div
                  key={shakeKey}
                  role="alert"
                  className="bl-anim rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 [animation:bl-shake_.45s_ease-in-out]"
                >
                  {error}
                </div>
              )}

              {/* Login button */}
              <div className={rise} style={stagger(3)}>
                <button
                  type="submit"
                  disabled={loading}
                  className="bl-btn group relative flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#60338f] to-[#8051b2] font-bold text-white shadow-lg shadow-purple-200 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-purple-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60338f] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight
                        size={19}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Security footer */}
            <div
              className={`${rise} mt-10 flex items-center justify-center gap-2 text-xs text-[#938a9d]`}
              style={stagger(4)}
            >
              <LockKeyhole size={15} className="text-[#8051b2]" />
              Secure Administrator Access
            </div>
          </section>
        </div>
      </main>

      {/* ---------------- Page footer ---------------- */}

      <footer className="relative z-10 flex flex-col items-center justify-between gap-2 px-6 pb-6 text-xs text-purple-200/70 sm:flex-row sm:px-10">
        <p>© 2026 BeeLine Investment (Pvt) Ltd.</p>
        <nav className="flex items-center gap-6">
          <a href="#" className="transition hover:text-white">Privacy Policy</a>
          <a href="#" className="transition hover:text-white">Terms of Use</a>
          <a href="mailto:support@beeline.lk" className="transition hover:text-white">Support</a>
        </nav>
      </footer>
    </div>
  );
}

export default Login;