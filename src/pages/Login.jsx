import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useNavigate, Link } from "react-router-dom";
import { 
  Container, Form, Button, Alert, Card, Spinner 
} from "react-bootstrap";
import { motion } from "framer-motion";
import { 
  FaUser, 
  FaLock, 
  FaEnvelope, 
  FaKey, 
  FaSignInAlt, 
  FaUserPlus,
  FaShieldAlt,
  FaArrowLeft,
  FaFingerprint
} from "react-icons/fa";

export default function Login() {
  const { 
    user, 
    login, 
    verifyOtp, 
    requiresMfa,
    mfaVerified,
    loginInProgress,
    canAccess 
  } = useAuth();
  
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isVerifyingMfa, setIsVerifyingMfa] = useState(false);
  const [mfaInfo, setMfaInfo] = useState(null);

  // Efecto para redirección después de login exitoso
  useEffect(() => {
    if (user && canAccess() && !requiresMfa) {
      navigate("/profile", { replace: true });
    }
  }, [user, canAccess, mfaVerified, requiresMfa, loginInProgress, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setErrorMsg("");
    setMfaInfo(null);

    try {
      const result = await login(email, password);

      if (result.mfaRequired) {
        setMfaInfo({
          ticket: result.ticket,
          factorId: result.factorId,
          challengeId: result.challengeId
        });
      }
    } catch (err) {
      setErrorMsg(
        err.message === "Invalid login credentials" 
          ? "Email o contraseña incorrectos"
          : err.message || "Error al iniciar sesión"
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerifyTotp = async (e) => {
    e.preventDefault();
    if (totp.length !== 6) {
      setErrorMsg("El código debe tener 6 dígitos");
      return;
    }

    setIsVerifyingMfa(true);
    setErrorMsg("");

    try {
      await verifyOtp(
        totp, 
        mfaInfo?.factorId, 
        mfaInfo?.challengeId
      );
      
    } catch (err) {
      let errorMessage = err.message;
      
      if (err.message.includes("expired") || err.message.includes("invalid ticket")) {
        errorMessage = "La sesión expiró. Por favor, inicia sesión nuevamente.";
        setMfaInfo(null);
      } else if (err.message.includes("invalid") || err.message.includes("incorrect")) {
        errorMessage = "Código incorrecto. Intenta de nuevo.";
        setTotp("");
      }
      
      setErrorMsg(errorMessage);
    } finally {
      setIsVerifyingMfa(false);
    }
  };

  const handleCancelMfa = () => {
    setMfaInfo(null);
    setTotp("");
    setErrorMsg("");
  };

  // Mostrar formulario MFA si es requerido
  if (requiresMfa && mfaInfo) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #141519 0%, #1a1b20 50%, #141519 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <Container className="py-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="d-flex justify-content-center"
          >
            <Card className="border-0 shadow-lg" style={{
              width: '100%',
              maxWidth: '450px',
              backgroundColor: 'rgba(20, 21, 25, 0.85)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              borderRadius: '20px',
              backdropFilter: 'blur(10px)'
            }}>
              <Card.Body className="p-4">
                {/* Encabezado */}
                <div className="text-center mb-4">
                  <div className="mb-3">
                    <div style={{
                      width: '80px',
                      height: '80px',
                      margin: '0 auto',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, rgba(93, 99, 153, 0.2), rgba(74, 78, 107, 0.1))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(93, 99, 153, 0.3)'
                    }}>
                      <FaShieldAlt style={{ 
                        fontSize: '2.5rem', 
                        color: '#5d6399' 
                      }} />
                    </div>
                  </div>
                  <h3 className="mb-2" style={{ 
                    color: '#ffffff', 
                    fontWeight: '700',
                    fontSize: '1.8rem'
                  }}>
                    Verificación de Seguridad
                  </h3>
                  <p style={{ 
                    color: 'rgba(255, 255, 255, 0.7)',
                    fontSize: '0.95rem',
                    marginBottom: '0'
                  }}>
                    Ingresa el código de 6 dígitos de tu aplicación de autenticación
                  </p>
                </div>

                {/* Mensaje de error */}
                {errorMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Alert variant="danger" className="border-0 mb-4" style={{
                      backgroundColor: 'rgba(220, 53, 69, 0.15)',
                      border: '1px solid rgba(220, 53, 69, 0.3)',
                      color: '#ffffff',
                      borderRadius: '12px',
                      backdropFilter: 'blur(10px)'
                    }}>
                      <div className="d-flex align-items-center">
                        <FaShieldAlt className="me-2" />
                        <div className="flex-grow-1">
                          {errorMsg}
                        </div>
                      </div>
                    </Alert>
                  </motion.div>
                )}

                {/* Formulario MFA */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Form onSubmit={handleVerifyTotp}>
                    <Form.Group className="mb-4">
                      <label className="form-label d-flex align-items-center mb-3" style={{ 
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontWeight: '500'
                      }}>
                        <FaFingerprint className="me-2" />
                        Código de verificación
                      </label>
                      <div className="position-relative">
                        <Form.Control
                          type="text"
                          value={totp}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setTotp(value);
                          }}
                          placeholder="000000"
                          required
                          maxLength={6}
                          pattern="[0-9]*"
                          inputMode="numeric"
                          disabled={isVerifyingMfa}
                          autoFocus
                          style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(93, 99, 153, 0.4)',
                            color: '#ffffff',
                            borderRadius: '12px',
                            padding: '1rem 1.5rem',
                            fontSize: '1.5rem',
                            fontWeight: '600',
                            letterSpacing: '0.5em',
                            textAlign: 'center',
                            height: '60px'
                          }}
                          onFocus={(e) => {
                            e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                            e.target.style.borderColor = 'rgba(93, 99, 153, 0.8)';
                          }}
                          onBlur={(e) => {
                            e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                            e.target.style.borderColor = 'rgba(93, 99, 153, 0.4)';
                          }}
                        />
                      </div>
                      <small style={{ 
                        color: 'rgba(255, 255, 255, 0.5)',
                        fontSize: '0.85rem',
                        marginTop: '0.5rem',
                        display: 'block',
                        textAlign: 'center'
                      }}>
                        Ingresa el código de 6 dígitos
                      </small>
                    </Form.Group>

                    {/* Botones */}
                    <div className="d-grid gap-2">
                      <Button 
                        type="submit" 
                        variant="primary" 
                        size="lg"
                        disabled={isVerifyingMfa || totp.length !== 6}
                        className="d-flex align-items-center justify-content-center py-2"
                        style={{
                          background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                          border: 'none',
                          borderRadius: '12px',
                          fontWeight: '500',
                          fontSize: '1rem'
                        }}
                      >
                        {isVerifyingMfa ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Verificando...
                          </>
                        ) : (
                          <>
                            <FaShieldAlt className="me-2" />
                            Verificar Identidad
                          </>
                        )}
                      </Button>
                      
                      <Button 
                        variant="outline-light"
                        onClick={handleCancelMfa}
                        disabled={isVerifyingMfa}
                        className="d-flex align-items-center justify-content-center py-2"
                        style={{
                          border: '1px solid rgba(74, 78, 107, 0.4)',
                          borderRadius: '12px',
                          color: 'rgba(255, 255, 255, 0.8)',
                          fontSize: '0.95rem'
                        }}
                      >
                        <FaArrowLeft className="me-2" />
                        Volver al inicio
                      </Button>
                    </div>
                  </Form>
                </motion.div>

                {/* Información adicional */}
                <div className="mt-4 pt-3 text-center" style={{ 
                  borderTop: '1px solid rgba(255, 255, 255, 0.1)' 
                }}>
                  <small style={{ 
                    color: 'rgba(255, 255, 255, 0.5)',
                    fontSize: '0.85rem'
                  }}>
                    Usa Google Authenticator, Authy o similar
                  </small>
                </div>
              </Card.Body>
            </Card>
          </motion.div>
        </Container>
      </div>
    );
  }

  // Mostrar formulario de login normal
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #141519 0%, #1a1b20 50%, #141519 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <Container className="py-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="d-flex justify-content-center"
        >
          <Card className="border-0 shadow-lg" style={{
            width: '100%',
            maxWidth: '450px',
            backgroundColor: 'rgba(20, 21, 25, 0.85)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '20px',
            backdropFilter: 'blur(10px)'
          }}>
            <Card.Body className="p-4">
              {/* Encabezado */}
              <div className="text-center mb-4">
                <div className="mb-3">
                  <div style={{
                    width: '80px',
                    height: '80px',
                    margin: '0 auto',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, rgba(93, 99, 153, 0.2), rgba(74, 78, 107, 0.1))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid rgba(93, 99, 153, 0.3)'
                  }}>
                    <FaSignInAlt style={{ 
                      fontSize: '2.5rem', 
                      color: '#5d6399' 
                    }} />
                  </div>
                </div>
                <h3 className="mb-2" style={{ 
                  color: '#ffffff', 
                  fontWeight: '700',
                  fontSize: '1.8rem'
                }}>
                  Iniciar Sesión
                </h3>
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '0.95rem',
                  marginBottom: '0'
                }}>
                  Accede a tu cuenta de la biblioteca
                </p>
              </div>

              {/* Mensaje de error */}
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert variant="danger" className="border-0 mb-4" style={{
                    backgroundColor: 'rgba(220, 53, 69, 0.15)',
                    border: '1px solid rgba(220, 53, 69, 0.3)',
                    color: '#ffffff',
                    borderRadius: '12px',
                    backdropFilter: 'blur(10px)'
                  }}>
                    <div className="d-flex align-items-center">
                      <FaKey className="me-2" />
                      <div className="flex-grow-1">
                        {errorMsg}
                      </div>
                    </div>
                  </Alert>
                </motion.div>
              )}

              {/* Formulario */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Form onSubmit={handleLogin}>
                  {/* Email */}
                  <div className="mb-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaEnvelope className="me-2" />
                      Correo electrónico
                    </label>
                    <Form.Control
                      type="email"
                      placeholder="tu@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoggingIn}
                      autoComplete="email"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: '#ffffff',
                        borderRadius: '10px',
                        padding: '0.75rem 1rem'
                      }}
                      onFocus={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.5)';
                      }}
                      onBlur={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                        e.target.style.borderColor = 'rgba(74, 78, 107, 0.3)';
                      }}
                    />
                  </div>

                  {/* Contraseña */}
                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label d-flex align-items-center" style={{ 
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontWeight: '500'
                      }}>
                        <FaLock className="me-2" />
                        Contraseña
                      </label>
                      <Link 
                        to="/forgot-password" 
                        className="text-decoration-none"
                        style={{ 
                          color: 'rgba(93, 99, 153, 0.8)',
                          fontSize: '0.85rem',
                          fontWeight: '500'
                        }}
                      >
                        ¿Olvidaste tu contraseña?
                      </Link>
                    </div>
                    <Form.Control
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoggingIn}
                      autoComplete="current-password"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: '#ffffff',
                        borderRadius: '10px',
                        padding: '0.75rem 1rem'
                      }}
                      onFocus={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.5)';
                      }}
                      onBlur={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                        e.target.style.borderColor = 'rgba(74, 78, 107, 0.3)';
                      }}
                    />
                  </div>

                  {/* Botón de inicio de sesión */}
                  <div className="mb-4">
                    <Button 
                      variant="primary" 
                      type="submit" 
                      size="lg"
                      disabled={isLoggingIn}
                      className="w-100 d-flex align-items-center justify-content-center py-2"
                      style={{
                        background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: '500',
                        fontSize: '1rem'
                      }}
                    >
                      {isLoggingIn ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          Iniciando sesión...
                        </>
                      ) : (
                        <>
                          <FaSignInAlt className="me-2" />
                          Iniciar Sesión
                        </>
                      )}
                    </Button>
                  </div>
                </Form>
              </motion.div>

              {/* Separador */}
              <div className="position-relative my-4">
                <div style={{ 
                  height: '1px', 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)' 
                }}></div>
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: 'rgba(20, 21, 25, 0.85)',
                  padding: '0 1rem',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '0.85rem'
                }}>
                  ¿No tienes cuenta?
                </div>
              </div>

              {/* Botón de registro */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button 
                  variant="outline-light"
                  as={Link} 
                  to="/register"
                  className="w-100 d-flex align-items-center justify-content-center py-2"
                  style={{
                    border: '1px solid rgba(74, 78, 107, 0.4)',
                    borderRadius: '12px',
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.95rem'
                  }}
                >
                  <FaUserPlus className="me-2" />
                  Crear cuenta nueva
                </Button>
              </motion.div>

              {/* Información adicional */}
              <div className="mt-4 pt-3 text-center" style={{ 
                borderTop: '1px solid rgba(255, 255, 255, 0.1)' 
              }}>
                <small style={{ 
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '0.85rem'
                }}>
                  Protegido con autenticación de dos factores
                </small>
              </div>
            </Card.Body>
          </Card>
        </motion.div>
      </Container>
    </div>
  );
}