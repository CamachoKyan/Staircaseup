import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔥 Cargar sesión al iniciar la app
  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      const sessionUser = data.session?.user ?? null;

      setUser(sessionUser);

      if (sessionUser) {
        await loadProfile(sessionUser.id);
      }

      setLoading(false);
    };

    loadSession();

    // 🔁 Escuchar cambios de auth
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const sessionUser = session?.user ?? null;
        setUser(sessionUser);

        if (sessionUser) {
          await loadProfile(sessionUser.id);
        } else {
          setProfile(null);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  // 🔥 Función para obtener perfil
  const loadProfile = async (userId) => {
  const { data: profileData, error: profileError } = await supabase
    .schema("users")
    .from("profiles")
    .select("first_name, last_name, role")
    .eq("id", userId)
    .single();

  if (!profileError) {
    setProfile(profileData);
  } else {
    console.error("Error cargando perfil:", profileError.message);
    setProfile(null);
  }
};


  const value = {
    user,
    profile,
    role: profile?.role,
    isAdmin: profile?.role === "Administrador",
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
