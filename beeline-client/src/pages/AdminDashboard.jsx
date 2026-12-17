import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

function AdminDashboard() {
  const navigate = useNavigate();
  let user;

  try {
    user = JSON.parse(localStorage.getItem("beelineUser") || "null");
  } catch {
    user = null;
  }

  const handleLogout = () => {
    localStorage.removeItem("beelineToken");
    localStorage.removeItem("beelineUser");
    navigate("/login", { replace: true });
  };

  const displayName = user?.nameWithInitials || user?.fullName || "Administrator";

  return (
    <div className="min-h-screen bg-[#f7f5fa] text-[#292038]">
      <header className="border-b border-[#ebe6f1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#60338f] text-lg font-extrabold text-white">
              B
            </div>
            <div>
              <p className="font-extrabold text-[#352b43]">BeeLine</p>
              <p className="text-xs text-[#898193]">Administrator portal</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-[#e5deed] px-4 py-2 text-sm font-semibold text-[#60338f] transition hover:bg-[#f7f3fb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60338f]"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex items-center gap-3 text-sm font-semibold text-[#8051b2]">
          <LayoutDashboard size={18} />
          Admin dashboard
        </div>

        <section className="rounded-2xl bg-gradient-to-r from-[#39205b] to-[#70469b] px-7 py-9 text-white shadow-lg shadow-purple-100 sm:px-10">
          <p className="text-sm font-semibold text-purple-200">WELCOME BACK</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{displayName}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-purple-100">
            You are signed in to the BeeLine administrator portal.
          </p>
        </section>

        <section className="mt-8 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl border border-[#ebe6f1] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h2 className="font-bold">Administrator access</h2>
                <p className="text-sm text-[#898193]">Your account is authenticated</p>
              </div>
            </div>
            <p className="mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              Role: {user?.role || "Admin"}
            </p>
          </article>

          <article className="rounded-2xl border border-[#ebe6f1] bg-white p-6 shadow-sm">
            <h2 className="font-bold">Account details</h2>
            <div className="mt-5 space-y-4 text-sm">
              <p className="flex items-center gap-3 text-[#5e5668]">
                <UserRound size={17} className="text-[#8051b2]" />
                {user?.fullName || user?.nameWithInitials || "Administrator"}
              </p>
              {user?.email && (
                <p className="flex items-center gap-3 text-[#5e5668]">
                  <Mail size={17} className="text-[#8051b2]" />
                  {user.email}
                </p>
              )}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
