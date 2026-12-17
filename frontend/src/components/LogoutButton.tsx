
import { useState } from "react";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LogoutButton = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-gray-600 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      <LogOut size={18} />
      {loading ? "Signing out..." : "Logout"}
    </button>
  );
};

export default LogoutButton;
