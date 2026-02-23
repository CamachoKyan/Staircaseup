// hooks/useAuth.js
import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mfaTicket, setMfaTicket] = useState(null);
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [loginInProgress, setLoginInProgress] = useState(false);
  
  // Refs para evitar bucles
  const loginInProgressRef = useRef(false);
  const mfaVerifiedRef = useRef(false);

  useEffect(() => {
    loginInProgressRef.current = loginInProgress;
  }, [loginInProgress]);

  useEffect(() => {
    mfaVerifiedRef.current = mfaVerified;
  }, [mfaVerified]);

  useEffect(() => {
    const init = async () => {
      console.log("[AUTH DEBUG] Initializing auth...");
      const { data } = await supabase.auth.getSession();
      
      if (data.session) {
        // Verificar si la sesión tiene MFA completado
        const isMfaCompleted = await checkIfMfaCompleted(data.session);
        if (isMfaCompleted) {
          console.log("[AUTH DEBUG] Session has completed MFA, setting user");
          setUser(data.session.user);
          setMfaVerified(true);
        } else {
          console.log("[AUTH DEBUG] Session exists but MFA not completed");
          // No establecer usuario hasta que MFA esté completo
          setUser(null);
        }
      } else {
        setUser(null);
      }
      
      setLoading(false);
    };

    init();

    // Listener optimizado
    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[AUTH DEBUG] Auth state change:", event);
      
      // Si estamos en medio de un proceso de login, ignoramos eventos automáticos
      if (loginInProgressRef.current) {
        console.log("[AUTH DEBUG] Login in progress, ignoring auth state change");
        return;
      }
      
      switch (event) {
        case 'SIGNED_IN':
          if (session) {
            const isMfaCompleted = await checkIfMfaCompleted(session);
            if (isMfaCompleted) {
              console.log("[AUTH DEBUG] SIGNED_IN with completed MFA");
              setUser(session.user);
              setMfaVerified(true);
            } else {
              console.log("[AUTH DEBUG] SIGNED_IN but MFA not completed, waiting...");
              setUser(null);
            }
          }
          break;
          
        case 'MFA_CHALLENGE_VERIFIED':
          console.log("[AUTH DEBUG] MFA challenge verified");
          setMfaVerified(true);
          setRequiresMfa(false);
          if (session?.user) {
            setUser(session.user);
          }
          break;
          
        case 'SIGNED_OUT':
          console.log("[AUTH DEBUG] SIGNED_OUT");
          setUser(null);
          setMfaTicket(null);
          setRequiresMfa(false);
          setMfaVerified(false);
          break;
          
        default:
          console.log("[AUTH DEBUG] Other event:", event);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Función para verificar si MFA está completado en una sesión
  const checkIfMfaCompleted = async (session) => {
    if (!session?.access_token) return false;
    
    try {
      // Decodificar token para verificar AAL
      const payload = JSON.parse(atob(session.access_token.split('.')[1]));
      console.log("[AUTH DEBUG] Token payload AAL:", payload.aal);
      
      // AAL2 significa MFA completado
      if (payload.aal === 'aal2') {
        return true;
      }
      
      // Si es AAL1, verificar si el usuario tiene MFA habilitado
      if (payload.aal === 'aal1' || !payload.aal) {
        // Verificar factors del usuario
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const hasActiveTotp = factors.totp?.some(factor => 
          factor.status === 'verified' && factor.factor_type === 'totp'
        );
        
        // Si no tiene MFA activo, la sesión es válida
        if (!hasActiveTotp) {
          return true;
        }
        
        // Si tiene MFA pero la sesión es AAL1, necesita completar MFA
        return false;
      }
      
      return false;
    } catch (err) {
      console.error("[AUTH DEBUG] Error checking MFA completion:", err);
      return false;
    }
  };

  // FUNCIÓN REGISTER AÑADIDA
  const register = async (email, password, firstName, lastName) => {
    console.log("[AUTH DEBUG] Starting registration for:", email);
    
    try {
      // Registrar usuario en Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (error) {
        console.error("[AUTH DEBUG] Registration error:", error);
        throw error;
      }

      console.log("[AUTH DEBUG] Registration successful:", data);

      // Opcional: Crear perfil de usuario en tu tabla de base de datos
      if (data.user) {
        try {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email: data.user.email,
              first_name: firstName,
              last_name: lastName,
              created_at: new Date().toISOString(),
            });

          if (profileError) {
            console.warn("[AUTH DEBUG] Profile creation warning:", profileError);
            // No lanzar error aquí para no bloquear el registro
            // El usuario puede crear su perfil más tarde
          }
        } catch (profileErr) {
          console.warn("[AUTH DEBUG] Profile creation error:", profileErr);
        }
      }

      return data.user;
    } catch (err) {
      console.error("[AUTH DEBUG] Registration failed:", err);
      throw err;
    }
  };

  // Función para iniciar sesión con control total
  const login = async (email, password) => {
    console.log("[AUTH DEBUG] Starting controlled login for:", email);
    
    setLoginInProgress(true);
    setRequiresMfa(false);
    setMfaTicket(null);
    setMfaVerified(false);

    try {
      // 1. Login inicial
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setLoginInProgress(false);
        throw error;
      }

      console.log("[AUTH DEBUG] Initial login response:", data);

      // 2. Verificar si hay ticket MFA inmediato
      if (data?.mfa?.ticket) {
        console.log("[AUTH DEBUG] MFA ticket received immediately");
        setMfaTicket(data.mfa.ticket);
        setRequiresMfa(true);
        setLoginInProgress(false);
        return { 
          mfaRequired: true, 
          ticket: data.mfa.ticket 
        };
      }

      // 3. Esperar un momento para que se establezca la sesión
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 4. Obtener sesión actual
      const { data: sessionData } = await supabase.auth.getSession();
      console.log("[AUTH DEBUG] Session after login:", sessionData);

      if (!sessionData.session) {
        throw new Error("No se pudo establecer la sesión");
      }

      // 5. Verificar estado MFA
      const isMfaCompleted = await checkIfMfaCompleted(sessionData.session);
      
      if (!isMfaCompleted) {
        console.log("[AUTH DEBUG] MFA verification required");
        
        // Verificar si hay ticket en la sesión
        if (sessionData.session?.mfa?.ticket) {
          setMfaTicket(sessionData.session.mfa.ticket);
          setRequiresMfa(true);
          setLoginInProgress(false);
          return { 
            mfaRequired: true, 
            ticket: sessionData.session.mfa.ticket 
          };
        }
        
        // Si no hay ticket, crear challenge
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totpFactor = factors.totp?.find(f => f.status === 'verified');
        
        if (totpFactor) {
          const { data: challengeData } = await supabase.auth.mfa.challenge({
            factorId: totpFactor.id
          });
          
          if (challengeData?.id) {
            console.log("[AUTH DEBUG] Created MFA challenge");
            setRequiresMfa(true);
            setLoginInProgress(false);
            return { 
              mfaRequired: true,
              factorId: totpFactor.id,
              challengeId: challengeData.id
            };
          }
        }
        
        // Si llegamos aquí y el usuario tiene MFA pero no pudimos iniciar verificación
        throw new Error("Error iniciando verificación MFA");
      }

      // 6. Si MFA está completado o no es requerido
      console.log("[AUTH DEBUG] Login successful, MFA not required or already completed");
      setUser(sessionData.session.user);
      setMfaVerified(true);
      setLoginInProgress(false);
      return { user: sessionData.session.user };

    } catch (err) {
      console.error("[AUTH DEBUG] Login error:", err);
      setLoginInProgress(false);
      setRequiresMfa(false);
      throw err;
    }
  };

  // Verificar código TOTP
  const verifyOtp = async (totpCode, factorId = null, challengeId = null) => {
    console.log("[AUTH DEBUG] Verifying OTP code");
    
    try {
      let verificationResult;
      
      if (mfaTicket) {
        verificationResult = await supabase.auth.verifyOtp({
          type: "totp",
          token: totpCode.trim(),
          ticket: mfaTicket,
        });
      } else if (factorId && challengeId) {
        verificationResult = await supabase.auth.mfa.verify({
          factorId,
          challengeId,
          code: totpCode.trim(),
        });
      } else {
        throw new Error("Información de verificación incompleta");
      }

      console.log("[AUTH DEBUG] OTP verification result:", verificationResult);

      if (verificationResult.error) {
        throw verificationResult.error;
      }

      // Actualizar estado
      setMfaVerified(true);
      setRequiresMfa(false);
      setMfaTicket(null);
      
      // Obtener sesión actualizada
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user) {
        setUser(sessionData.session.user);
      }
      
      return sessionData.session?.user;

    } catch (err) {
      console.error("[AUTH DEBUG] OTP verification error:", err);
      
      // Si el error es de código inválido, mantener el estado MFA
      if (err.message.includes("expired") || err.message.includes("invalid ticket")) {
        setMfaTicket(null);
        setRequiresMfa(false);
      }
      
      throw err;
    }
  };

  // Verificar si el usuario puede acceder
  const canAccess = () => {
    if (!user) return false;
    
    // Si MFA está verificado o no es requerido
    if (mfaVerified || !requiresMfa) {
      return true;
    }
    
    return false;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setMfaTicket(null);
    setRequiresMfa(false);
    setMfaVerified(false);
    setLoginInProgress(false);
  };

  return { 
    user, 
    register, // AÑADIDO
    login, 
    logout, 
    verifyOtp, 
    loading, 
    mfaTicket,
    requiresMfa,
    mfaVerified,
    loginInProgress,
    canAccess
  };
}