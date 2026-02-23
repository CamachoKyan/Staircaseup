import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { FaShieldAlt, FaQrcode, FaCheckCircle, FaTimesCircle, FaKey, FaMobileAlt } from "react-icons/fa";

export default function TwoFactorAuth() {
  const [loading, setLoading] = useState(false);
  const [factor, setFactor] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [totpCode, setTotpCode] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [error, setError] = useState("");
  const [secret, setSecret] = useState("");

  // Listar factores MFA del usuario al cargar
  useEffect(() => {
    async function fetchFactors() {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        //console.error("[MFA DEBUG] listFactors error:", error);
        setError(error.message);
      } else {
        //console.log("[MFA DEBUG] listFactors result:", data);
        const totpFactor = data?.totp?.[0];
        if (totpFactor) {
          setFactor({
            factorId: totpFactor.id,
            status: totpFactor.status,
            friendly_name: totpFactor.friendly_name
          });
          if (totpFactor.status === "unverified" && totpFactor.totp) {
            setQrCode(totpFactor.totp.qr_code);
            setSecret(totpFactor.totp.secret);
          }
        }
      }
    }
    fetchFactors();
  }, []);

  // Iniciar enroll TOTP
  async function startEnroll() {
    setLoading(true);
    setError("");
    try {
      //console.log("[MFA DEBUG] Iniciando enroll...");
      
      // Primero eliminamos cualquier factor existente no verificado
      const { data: existingFactors } = await supabase.auth.mfa.listFactors();
      const existingTotp = existingFactors?.totp?.find(f => f.status === "unverified");
      
      if (existingTotp) {
        await supabase.auth.mfa.unenroll({ 
          factorId: existingTotp.id 
        });
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendly_name: "My TOTP",
        issuer: "Biblioteca App"
      });

      if (error) throw error;
      if (!data || !data.id) throw new Error("No se obtuvo factor TOTP de enroll()");

      const factorData = {
        factorId: data.id,
        status: "unverified",
        friendly_name: "My TOTP"
      };
      
      setFactor(factorData);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setChallenge(null);
      setTotpCode("");
      
      console.log("[MFA DEBUG] Factor enrollado:", factorData);
    } catch (err) {
      console.error("[MFA DEBUG] Error startEnroll:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Crear challenge para verify
  async function createChallenge() {
    if (!factor || !factor.factorId) {
      setError("No hay factor disponible para crear challenge.");
      return;
    }
    
    // Validar que el factor no esté ya verificado
    if (factor.status === "verified") {
      setError("Este factor ya está verificado. Si quieres configurar uno nuevo, primero desactiva el actual.");
      return;
    }
    
    setLoading(true);
    setError("");
    try {
      console.log("[MFA DEBUG] Creando challenge para verify...:", factor.factorId);
      const { data, error } = await supabase.auth.mfa.challenge({
        factorId: factor.factorId,
      });
      
      if (error) throw error;
      if (!data || !data.id) throw new Error("No se pudo crear challenge para verify.");

      // Guardar tanto el challengeId como el factorId
      setChallenge({ 
        challengeId: data.id,
        factorId: factor.factorId 
      });
      //console.log("[MFA DEBUG] challenge result:", data);
    } catch (err) {
      //console.error("[MFA DEBUG] Error createChallenge:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Verificar TOTP - CORREGIDO: pasar ambos parámetros
  async function verifyTotp() {
    if (!challenge || !challenge.challengeId || !challenge.factorId) {
      setError("No hay challenge pendiente para verificar.");
      return;
    }
    
    const code = totpCode.trim().replace(/\s/g, '');
    if (!code) {
      setError("Ingresa el código TOTP.");
      return;
    }
    
    if (!/^\d{6}$/.test(code)) {
      setError("El código debe tener exactamente 6 dígitos numéricos.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      console.log("[MFA DEBUG] Llamando a verify...:", {
        factorId: challenge.factorId,
        challengeId: challenge.challengeId,
        code: code,
      });

      const { data, error } = await supabase.auth.mfa.verify({
        factorId: challenge.factorId,
        challengeId: challenge.challengeId,
        code: code,
      });

      if (error) throw error;

      //console.log("[MFA DEBUG] verify result:", data);
      
      setFactor(prev => prev ? {...prev, status: "verified"} : null);
      setChallenge(null);
      setTotpCode("");
      setQrCode("");
      setSecret("");
      
      alert("✅ TOTP verificado con éxito! La autenticación de dos factores está ahora activa.");
      
      const { data: factorsData } = await supabase.auth.mfa.listFactors();
      //console.log("[MFA DEBUG] Factores actualizados:", factorsData);
    } catch (err) {
      //console.error("[MFA DEBUG] Error verifyTotp:", err);
      setError(err.message || "Error al verificar el código. Asegúrate de que el código sea correcto y no haya expirado.");
    } finally {
      setLoading(false);
    }
  }

  // Desactivar MFA
  async function disableMfa() {
    if (!factor || !factor.factorId) {
      setError("No hay factor MFA para desactivar.");
      return;
    }
    
    setLoading(true);
    setError("");
    try {
      const { error } = await supabase.auth.mfa.unenroll({ 
        factorId: factor.factorId 
      });
      
      if (error) throw error;
      
      setFactor(null);
      setChallenge(null);
      setQrCode("");
      setSecret("");
      setTotpCode("");
      alert("❌ MFA desactivado correctamente!");
    } catch (err) {
      //console.error("[MFA DEBUG] Error disableMfa:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      maxWidth: "500px",
      margin: "0 auto",
      padding: "24px",
      background: "rgba(20, 21, 25, 0.85)",
      backdropFilter: "blur(12px)",
      border: "1px solid rgba(74, 78, 107, 0.3)",
      borderRadius: "16px",
      color: "#e0e0ff"
    }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: "24px" }}>
        <FaShieldAlt style={{ fontSize: "24px", color: "#5d6399", marginRight: "12px" }} />
        <h2 style={{ margin: 0, color: "#e0e0ff" }}>Autenticación en Dos Pasos</h2>
      </div>

      {error && (
        <div style={{
          padding: "12px",
          marginBottom: "20px",
          background: "rgba(220, 53, 69, 0.15)",
          border: "1px solid rgba(220, 53, 69, 0.3)",
          borderRadius: "8px",
          color: "#ff6b7d",
          fontSize: "14px"
        }}>
          <FaTimesCircle style={{ marginRight: "8px" }} />
          {error}
        </div>
      )}

      {/* Estado: No hay factor configurado */}
      {!factor && (
        <div>
          <p style={{ color: "#a0a0d0", marginBottom: "24px" }}>
            Añade una capa extra de seguridad a tu cuenta. Se te pedirá un código además de tu contraseña.
          </p>
          <button 
            onClick={startEnroll} 
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              fontSize: "16px",
              fontWeight: "600",
              background: "linear-gradient(135deg, #4a4e6b 0%, #5d6399 100%)",
              color: "white",
              border: "none",
              borderRadius: "10px",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.3s ease",
              opacity: loading ? 0.7 : 1
            }}
            onMouseEnter={(e) => !loading && (e.target.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => !loading && (e.target.style.transform = "translateY(0)")}
          >
            {loading ? "Configurando..." : "Activar Autenticación en Dos Pasos"}
          </button>
        </div>
      )}

      {/* Estado: Factor verificado */}
      {factor && factor.status === "verified" && (
        <div>
          <div style={{
            display: "flex",
            alignItems: "center",
            padding: "16px",
            marginBottom: "24px",
            background: "rgba(25, 135, 84, 0.15)",
            border: "1px solid rgba(25, 135, 84, 0.3)",
            borderRadius: "12px",
            color: "#4ade80"
          }}>
            <FaCheckCircle style={{ fontSize: "20px", marginRight: "12px" }} />
            <div>
              <strong style={{ display: "block" }}>Autenticación en dos pasos ACTIVADA</strong>
              <small style={{ opacity: 0.8, fontSize: "14px" }}>Tu cuenta está protegida con 2FA</small>
            </div>
          </div>
          <button 
            onClick={disableMfa} 
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              fontSize: "16px",
              background: "rgba(220, 53, 69, 0.1)",
              color: "#dc3545",
              border: "1px solid rgba(220, 53, 69, 0.3)",
              borderRadius: "10px",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.3s ease",
              opacity: loading ? 0.7 : 1
            }}
            onMouseEnter={(e) => !loading && (e.target.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => !loading && (e.target.style.transform = "translateY(0)")}
          >
            {loading ? "Desactivando..." : "Desactivar Autenticación en Dos Pasos"}
          </button>
        </div>
      )}

      {/* Estado: Factor no verificado con QR */}
      {factor && factor.status === "unverified" && qrCode && (
        <div>
          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}>
              <FaMobileAlt style={{ fontSize: "20px", color: "#5d6399", marginRight: "8px" }} />
              <h3 style={{ margin: 0, color: "#e0e0ff", fontSize: "18px" }}>Escanear Código QR</h3>
            </div>
            
            <p style={{ color: "#a0a0d0", marginBottom: "20px", fontSize: "14px" }}>
              Escanea este código con tu app de autenticación (Google Authenticator, Authy, etc.)
            </p>
            
            {/* QR mejorado */}
            <div style={{
              display: "inline-block",
              background: "#ffffff",
              borderRadius: "12px",
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.2)",
              border: "2px solid rgba(74, 78, 107, 0.2)"
            }}>
              <img 
                src={qrCode} 
                alt="QR Code para 2FA" 
                style={{ 
                  imageRendering: 'pixelated',
                  width: "370", 
                  height: "370",
                  display: "block"
                }}
              />
            </div>
            
            <div style={{
              padding: "12px",
              background: "rgba(30, 31, 38, 0.7)",
              borderRadius: "8px",
              marginBottom: "20px",
              color: "#a0a0d0",
              fontSize: "13px"
            }}>
              <FaKey style={{ marginRight: "6px", fontSize: "12px" }} />
              <strong>Clave secreta:</strong> {secret}
            </div>
          </div>
          
          {!challenge ? (
            <button 
              onClick={createChallenge} 
              disabled={loading}
              style={{
                width: "100%",
                padding: "14px",
                fontSize: "16px",
                fontWeight: "600",
                background: "linear-gradient(135deg, #4a4e6b 0%, #5d6399 100%)",
                color: "white",
                border: "none",
                borderRadius: "10px",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.3s ease",
                opacity: loading ? 0.7 : 1
              }}
              onMouseEnter={(e) => !loading && (e.target.style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => !loading && (e.target.style.transform = "translateY(0)")}
            >
              {loading ? "Preparando..." : "Continuar con la Verificación"}
            </button>
          ) : (
            <div>
              <div style={{ display: "flex", alignItems: "center", marginBottom: "16px" }}>
                <FaQrcode style={{ fontSize: "20px", color: "#5d6399", marginRight: "12px" }} />
                <h3 style={{ margin: 0, color: "#e0e0ff", fontSize: "18px" }}>Ingresar Código</h3>
              </div>
              
              <p style={{ color: "#a0a0d0", marginBottom: "16px", fontSize: "14px" }}>
                Ingresa el código de 6 dígitos que aparece en tu aplicación:
              </p>
              
              <input
                type="text"
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                style={{ 
                  width: "100%",
                  padding: "16px",
                  marginBottom: "20px",
                  textAlign: "center",
                  fontSize: "24px",
                  fontWeight: "600",
                  letterSpacing: "8px",
                  background: "rgba(30, 31, 38, 0.9)",
                  border: "2px solid rgba(74, 78, 107, 0.5)",
                  borderRadius: "10px",
                  color: "#ffffff",
                  outline: "none"
                }}
              />
              
              <div style={{ display: "flex", gap: "12px" }}>
                <button 
                  onClick={verifyTotp} 
                  disabled={loading || totpCode.length !== 6}
                  style={{
                    flex: 1,
                    padding: "14px",
                    fontSize: "16px",
                    fontWeight: "600",
                    background: "linear-gradient(135deg, #28a745 0%, #218838 100%)",
                    color: "white",
                    border: "none",
                    borderRadius: "10px",
                    cursor: (loading || totpCode.length !== 6) ? "not-allowed" : "pointer",
                    transition: "all 0.3s ease",
                    opacity: (loading || totpCode.length !== 6) ? 0.7 : 1
                  }}
                  onMouseEnter={(e) => !loading && totpCode.length === 6 && (e.target.style.transform = "translateY(-2px)")}
                  onMouseLeave={(e) => !loading && totpCode.length === 6 && (e.target.style.transform = "translateY(0)")}
                >
                  {loading ? "Verificando..." : "Verificar"}
                </button>
                
                <button 
                  onClick={() => setChallenge(null)}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: "14px",
                    fontSize: "16px",
                    background: "rgba(108, 117, 125, 0.1)",
                    color: "#a0a0d0",
                    border: "1px solid rgba(108, 117, 125, 0.3)",
                    borderRadius: "10px",
                    cursor: loading ? "not-allowed" : "pointer",
                    transition: "all 0.3s ease",
                    opacity: loading ? 0.7 : 1
                  }}
                  onMouseEnter={(e) => !loading && (e.target.style.transform = "translateY(-2px)")}
                  onMouseLeave={(e) => !loading && (e.target.style.transform = "translateY(0)")}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
          
          <div style={{ marginTop: "24px", textAlign: "center" }}>
            <button 
              onClick={startEnroll} 
              disabled={loading}
              style={{ 
                padding: "10px 20px",
                fontSize: "14px",
                background: "transparent", 
                color: "#a0a0d0",
                border: "1px solid rgba(74, 78, 107, 0.4)",
                borderRadius: "8px",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => !loading && (e.target.style.background = "rgba(74, 78, 107, 0.1)")}
              onMouseLeave={(e) => !loading && (e.target.style.background = "transparent")}
            >
              Generar nuevo código QR
            </button>
          </div>
        </div>
      )}

      {/* Estado: Factor configurado pero sin QR (ya verificado o error) */}
      {factor && factor.status !== "unverified" && !qrCode && factor.status !== "verified" && (
        <div>
          <p style={{ color: "#a0a0d0", marginBottom: "20px" }}>Autenticación de dos factores configurada.</p>
          
          <button 
            onClick={disableMfa} 
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              fontSize: "16px",
              background: "rgba(220, 53, 69, 0.1)",
              color: "#dc3545",
              border: "1px solid rgba(220, 53, 69, 0.3)",
              borderRadius: "10px",
              cursor: loading ? "not-allowed" : "pointer",
              marginBottom: "12px",
              transition: "all 0.3s ease",
              opacity: loading ? 0.7 : 1
            }}
            onMouseEnter={(e) => !loading && (e.target.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => !loading && (e.target.style.transform = "translateY(0)")}
          >
            {loading ? "Desactivando..." : "Desactivar Autenticación en Dos Pasos"}
          </button>
          
          <div style={{ textAlign: "center" }}>
            <button 
              onClick={startEnroll} 
              disabled={loading}
              style={{ 
                padding: "10px 20px",
                fontSize: "14px",
                background: "transparent", 
                color: "#a0a0d0",
                border: "1px solid rgba(74, 78, 107, 0.4)",
                borderRadius: "8px",
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => !loading && (e.target.style.background = "rgba(74, 78, 107, 0.1)")}
              onMouseLeave={(e) => !loading && (e.target.style.background = "transparent")}
            >
              Configurar nuevo dispositivo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}