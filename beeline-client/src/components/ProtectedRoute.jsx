
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
  const token = localStorage.getItem("beelineToken");

  let user;

  try {
    user = JSON.parse(
      localStorage.getItem("beelineUser")
    );
  } catch {
    user = null;
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  // Case-insensitive role verification
  const role = String(user.role || "")
    .trim()
    .toLowerCase();

  if (role !== "admin") {
    localStorage.removeItem("beelineToken");
    localStorage.removeItem("beelineUser");

    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
