// src/components/PrivateRoute.jsx
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

export default function PrivateRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function check() {
      try {
        // Obtener usuario actual
        const { data: { user }, error: userErr } = await supabase.auth.getUser();
        if (userErr || !user) {
          if (mounted) {
            setAllowed(false);
            setLoading(false);
          }
          return;
        }

        // Obtener rol desde users.profiles (schema "users")
        const { data: profile, error: profileErr } = await supabase
          .schema("users")
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        if (profileErr || !profile) {
          if (mounted) {
            setAllowed(false);
            setLoading(false);
          }
          return;
        }

        // Aceptamos solo estos dos roles (ajusta si tus valores son diferentes)
        const role = String(profile.role || "").toLowerCase();
        const allowedRoles = ["bibliotecario", "admin", "administrador"]; // incluimos variantes
        if (allowedRoles.includes(role)) {
          if (mounted) setAllowed(true);
        } else {
          if (mounted) setAllowed(false);
        }
      } catch (err) {
        console.error("PrivateRoute check error:", err);
        if (mounted) setAllowed(false);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    check();
    return () => { mounted = false; };
  }, []);

  if (loading) return <p className="text-center mt-5">Verificando permisos...</p>;
  if (!allowed) return <Navigate to="/not-authorized" replace />;

  return children;
}
