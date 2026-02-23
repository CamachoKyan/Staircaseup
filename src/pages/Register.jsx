import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { useNavigate, Link } from "react-router-dom";
import { Container, Form, Button, Alert, Card, Spinner,Row,Col } from "react-bootstrap";
import { motion } from "framer-motion";
import { 
  FaUser, 
  FaEnvelope, 
  FaLock, 
  FaUserPlus, 
  FaSignInAlt,
  FaUserCircle,
  FaCheckCircle
} from "react-icons/fa";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const { user, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/profile");
  }, [user, navigate]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    // Validaciones
    if (password !== confirmPassword) {
      setErrorMsg("Las contraseñas no coinciden");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    if (!email || !firstName || !lastName) {
      setErrorMsg("Por favor completa todos los campos requeridos");
      return;
    }

    setIsRegistering(true);

    try {
      await register(email, password, firstName, lastName);
      setSuccessMsg("¡Cuenta creada exitosamente! Redirigiendo...");
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        navigate("/profile");
      }, 2000);
    } catch (err) {
      console.error("Registration error:", err);
      
      // Manejar errores específicos
      let errorMessage = "Error al crear la cuenta";
      
      if (err.message.includes("already registered") || err.message.includes("already exists")) {
        errorMessage = "Este email ya está registrado";
      } else if (err.message.includes("password")) {
        errorMessage = "La contraseña no cumple con los requisitos de seguridad";
      } else if (err.message.includes("email")) {
        errorMessage = "Por favor introduce un email válido";
      } else if (err.message.includes("rate limit")) {
        errorMessage = "Demasiados intentos. Por favor espera unos minutos";
      }
      
      setErrorMsg(errorMessage);
    } finally {
      setIsRegistering(false);
    }
  };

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
            maxWidth: '500px',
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
                    <FaUserPlus style={{ 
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
                  Crear Cuenta
                </h3>
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '0.95rem',
                  marginBottom: '0'
                }}>
                  Únete a nuestra comunidad de lectores
                </p>
              </div>

              {/* Mensajes */}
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
                      <FaUserCircle className="me-2" />
                      <div className="flex-grow-1">
                        {errorMsg}
                      </div>
                    </div>
                  </Alert>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert variant="success" className="border-0 mb-4" style={{
                    backgroundColor: 'rgba(40, 167, 69, 0.15)',
                    border: '1px solid rgba(40, 167, 69, 0.3)',
                    color: '#ffffff',
                    borderRadius: '12px',
                    backdropFilter: 'blur(10px)'
                  }}>
                    <div className="d-flex align-items-center">
                      <FaCheckCircle className="me-2" />
                      <div className="flex-grow-1">
                        {successMsg}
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
                <Form onSubmit={handleRegister}>
                  <Row className="g-3">
                    {/* Nombre */}
                    <Col md={6}>
                      <div>
                        <label className="form-label d-flex align-items-center mb-2" style={{ 
                          color: 'rgba(255, 255, 255, 0.8)',
                          fontWeight: '500'
                        }}>
                          <FaUser className="me-2" />
                          Nombre *
                        </label>
                        <Form.Control
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          required
                          placeholder="Tu nombre"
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
                    </Col>

                    {/* Apellido */}
                    <Col md={6}>
                      <div>
                        <label className="form-label d-flex align-items-center mb-2" style={{ 
                          color: 'rgba(255, 255, 255, 0.8)',
                          fontWeight: '500'
                        }}>
                          <FaUser className="me-2" />
                          Apellido *
                        </label>
                        <Form.Control
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          required
                          placeholder="Tu apellido"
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
                    </Col>
                  </Row>

                  {/* Email */}
                  <div className="mt-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaEnvelope className="me-2" />
                      Correo electrónico *
                    </label>
                    <Form.Control
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="tu@email.com"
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
                  <div className="mt-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaLock className="me-2" />
                      Contraseña *
                    </label>
                    <Form.Control
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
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
                    <small style={{ 
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '0.85rem',
                      marginTop: '0.25rem',
                      display: 'block'
                    }}>
                      Mínimo 6 caracteres
                    </small>
                  </div>

                  {/* Confirmar Contraseña */}
                  <div className="mt-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaLock className="me-2" />
                      Confirmar Contraseña *
                    </label>
                    <Form.Control
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="••••••••"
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

                  {/* Botón de registro */}
                  <div className="mt-4">
                    <Button 
                      variant="primary" 
                      type="submit" 
                      size="lg"
                      disabled={isRegistering}
                      className="w-100 d-flex align-items-center justify-content-center py-2"
                      style={{
                        background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: '500',
                        fontSize: '1rem'
                      }}
                    >
                      {isRegistering ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          Creando cuenta...
                        </>
                      ) : (
                        <>
                          <FaUserPlus className="me-2" />
                          Crear Cuenta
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
                  ¿Ya tienes cuenta?
                </div>
              </div>

              {/* Botón de login */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button 
                  variant="outline-light"
                  as={Link} 
                  to="/login"
                  className="w-100 d-flex align-items-center justify-content-center py-2"
                  style={{
                    border: '1px solid rgba(74, 78, 107, 0.4)',
                    borderRadius: '12box',
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.95rem'
                  }}
                >
                  <FaSignInAlt className="me-2" />
                  Iniciar Sesión
                </Button>
              </motion.div>

              {/* Términos y condiciones */}
              <div className="mt-4 pt-3 text-center" style={{ 
                borderTop: '1px solid rgba(255, 255, 255, 0.1)' 
              }}>
                <small style={{ 
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '0.85rem',
                  lineHeight: '1.4'
                }}>
                  Al registrarte, aceptas nuestros 
                  <Link to="/terms" className="text-decoration-none ms-1" style={{ color: 'rgba(93, 99, 153, 0.8)' }}>
                    Términos de Servicio
                  </Link> 
                  {' y '}
                  <Link to="/privacy" className="text-decoration-none" style={{ color: 'rgba(93, 99, 153, 0.8)' }}>
                    Política de Privacidad
                  </Link>
                </small>
              </div>
            </Card.Body>
          </Card>
        </motion.div>
      </Container>
    </div>
  );
}