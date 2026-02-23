import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useNavigate } from "react-router-dom";
import { Container, Row, Col, Card, Alert, Spinner, Badge, Button, Modal } from "react-bootstrap";
import { FaUserCircle, FaEnvelope, FaUserShield, FaBook, FaHeart, FaClock, FaCalendarCheck, FaCalendarTimes, FaShieldAlt, FaCheckCircle, FaTimesCircle, FaSignOutAlt, FaExclamationTriangle } from "react-icons/fa";
import { motion } from "framer-motion";
import MfaSetup from "../components/2FA";
import NavbarComponent from "../components/Navbar";
import Background3D from "../components/Background";
import BookCard from "../components/BookCard";

export default function UserProfile() {
  const [profile, setProfile] = useState(null);
  const [loans, setLoans] = useState([]);
  const [likedBooks, setLikedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [likedError, setLikedError] = useState("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!user) throw new Error("No hay usuario autenticado.");

        // --- PERFIL ---
        const { data: profileData, error: profileError } = await supabase
          .schema("users")
          .from("profiles")
          .select("first_name, last_name, role, created_at")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        setProfile({ email: user.email, ...profileData });

        // --- PRESTAMOS ---
        const { data: loansData, error: loansError } = await supabase
          .rpc("get_user_loans", { p_user_id: user.id });

        if (loansError) throw loansError;
        setLoans(loansData || []);

        // --- LIKES ---
        const { data: likedData, error: likedErr } = await supabase
          .rpc("get_user_liked_books");

        if (likedErr) {
          console.error("Error loading likes:", likedErr);
          setLikedError("No se pudieron cargar los libros que te gustan.");
        } else {
          setLikedBooks(likedData || []);
        }

      } catch (err) {
        console.error("Error RPC:", err);
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await supabase.auth.signOut();
      navigate("/");
    } catch (err) {
      console.error("Error al cerrar sesión:", err);
    } finally {
      setLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return '#dc3545';
      case 'Bibliotecario': return '#ffc107';
      default: return '#0d6efd';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getLoanStatus = (loan) => {
    if (loan.log?.status === 'returned') return { text: 'Devuelto', variant: 'success' };
    if (loan.log?.status === 'overdue') return { text: 'Vencido', variant: 'danger' };
    return { text: 'Prestado', variant: 'warning' };
  };

  if (loading)
    return (
      <div className="d-flex flex-column justify-content-center align-items-center vh-100" style={{ paddingTop: "56px" }}>
        <Background3D />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
          <p className="mt-3 text-light" style={{ fontSize: '1.1rem' }}>Cargando tu perfil...</p>
        </motion.div>
      </div>
    );

  if (errorMsg)
    return (
      <div style={{ paddingTop: "56px" }}>
        <Background3D />
        <Container className="d-flex justify-content-center align-items-center vh-100">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Alert variant="danger" className="border-0 shadow-lg" style={{
              background: 'rgba(220, 53, 69, 0.15)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(220, 53, 69, 0.3)',
              color: '#fff',
              borderRadius: '16px',
              maxWidth: '500px'
            }}>
              <FaTimesCircle className="me-2" />
              {errorMsg}
            </Alert>
          </motion.div>
        </Container>
      </div>
    );

return (
    <div className="d-flex flex-column min-vh-100" style={{ paddingTop: "56px" }}>
      <Background3D />
      <NavbarComponent />

      {/* Modal de confirmación para logout */}
      <Modal
        show={showLogoutModal}
        onHide={() => setShowLogoutModal(false)}
        centered
        contentClassName="border-0"
      >
        <Modal.Body className="p-4" style={{
          background: 'linear-gradient(135deg, #141519 0%, #1a1b20 100%)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '20px'
        }}>
          <div className="text-center mb-4">
            <div className="mb-3" style={{
              width: '60px',
              height: '60px',
              margin: '0 auto',
              borderRadius: '50%',
              background: 'rgba(220, 53, 69, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid rgba(220, 53, 69, 0.3)'
            }}>
              <FaExclamationTriangle size={28} color="#dc3545" />
            </div>
            <h5 className="mb-2" style={{ color: '#e0e0ff', fontWeight: '600' }}>
              ¿Cerrar sesión?
            </h5>
            <p className="mb-0" style={{ color: '#a0a0d0', fontSize: '0.95rem' }}>
              Serás redirigido a la página de inicio de sesión
            </p>
          </div>

          <div className="d-flex justify-content-center gap-3 mt-4">
            <Button
              variant="outline-light"
              onClick={() => setShowLogoutModal(false)}
              disabled={loggingOut}
              style={{
                borderColor: 'rgba(74, 78, 107, 0.5)',
                color: '#e0e0ff',
                borderRadius: '10px',
                padding: '0.5rem 2rem',
                minWidth: '120px'
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={handleLogout}
              disabled={loggingOut}
              className="d-flex align-items-center justify-content-center"
              style={{
                background: 'linear-gradient(135deg, #dc3545, #c82333)',
                border: 'none',
                borderRadius: '10px',
                padding: '0.5rem 2rem',
                minWidth: '120px'
              }}
            >
              {loggingOut ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Saliendo...
                </>
              ) : (
                <>
                  <FaSignOutAlt className="me-2" />
                  Sí, salir
                </>
              )}
            </Button>
          </div>
        </Modal.Body>
      </Modal>

      <Container className="flex-grow-1 py-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Row className="g-4">
            {/* Columna izquierda - Perfil y 2FA */}
            <Col lg={4}>
              {/* Tarjeta de perfil */}
              <motion.div
                whileHover={{ y: -5 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="shadow-lg border-0 mb-4" style={{
                  background: 'rgba(20, 21, 25, 0.85)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(74, 78, 107, 0.3)',
                  borderRadius: '20px',
                  overflow: 'hidden'
                }}>
                  <Card.Body className="p-4 text-center">
                    <div className="position-relative mb-4">
                      <div className="mx-auto" style={{
                        width: '120px',
                        height: '120px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #4a4e6b 0%, #5d6399 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '1.5rem',
                        border: '4px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: '0 8px 25px rgba(74, 78, 107, 0.3)'
                      }}>
                        <FaUserCircle size={70} color="#e0e0ff" />
                      </div>
                      
                      <Badge className="position-absolute bottom-0 start-50 translate-middle-x px-3 py-2" style={{
                        backgroundColor: getRoleColor(profile?.role),
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        borderRadius: '20px',
                        border: '2px solid rgba(255, 255, 255, 0.2)'
                      }}>
                        <FaUserShield className="me-2" />
                        {profile?.role}
                      </Badge>
                    </div>

                    <h3 className="mb-2" style={{ 
                      color: '#e0e0ff',
                      fontWeight: '700',
                      background: 'linear-gradient(90deg, #e0e0ff 0%, #a0a0ff 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}>
                      {profile?.first_name} {profile?.last_name}
                    </h3>
                    
                    <div className="d-flex align-items-center justify-content-center mb-3" style={{ color: '#a0a0d0' }}>
                      <FaEnvelope className="me-2" />
                      <span>{profile?.email}</span>
                    </div>

                    <div className="mt-4 pt-3 border-top" style={{ borderColor: 'rgba(74, 78, 107, 0.3)' }}>
                      <small className="text-muted d-block mb-2">Miembro desde</small>
                      <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                        {profile?.created_at ? formatDate(profile.created_at) : 'Fecha no disponible'}
                      </div>
                    </div>

                    {/* Botón de logout */}
                    <div className="mt-4 pt-3 border-top" style={{ borderColor: 'rgba(74, 78, 107, 0.3)' }}>
                      <Button
                        variant="outline-danger"
                        onClick={() => setShowLogoutModal(true)}
                        className="w-100 d-flex align-items-center justify-content-center"
                        style={{
                          borderColor: 'rgba(220, 53, 69, 0.4)',
                          color: '#ff6b7d',
                          borderRadius: '10px',
                          padding: '0.6rem',
                          fontSize: '0.95rem',
                          fontWeight: '500',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <FaSignOutAlt className="me-2" />
                        Cerrar Sesión
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </motion.div>

              {/* Sección de 2FA */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                    <div className="mt-3">
                      <MfaSetup />
                    </div>
              </motion.div>
            </Col>

            {/* Columna derecha - Préstamos y favoritos */}
            <Col lg={8}>
              {/* Estadísticas rápidas */}
              <Row className="g-3 mb-4">
                <Col md={4}>
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Card className="border-0 shadow-sm h-100" style={{
                      background: 'rgba(20, 21, 25, 0.7)',
                      border: '1px solid rgba(74, 78, 107, 0.3)',
                      borderRadius: '16px'
                    }}>
                      <Card.Body className="p-3">
                        <div className="d-flex align-items-center">
                          <div className="me-3" style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, rgba(13, 110, 253, 0.2) 0%, rgba(13, 110, 253, 0.1) 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <FaBook size={20} color="#0d6efd" />
                          </div>
                          <div>
                            <h3 className="mb-0" style={{ color: '#e0e0ff' }}>{loans.length}</h3>
                            <small style={{ color: '#a0a0d0' }}>Préstamos activos</small>
                          </div>
                        </div>
                      </Card.Body>
                    </Card>
                  </motion.div>
                </Col>
                
                <Col md={4}>
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Card className="border-0 shadow-sm h-100" style={{
                      background: 'rgba(20, 21, 25, 0.7)',
                      border: '1px solid rgba(74, 78, 107, 0.3)',
                      borderRadius: '16px'
                    }}>
                      <Card.Body className="p-3">
                        <div className="d-flex align-items-center">
                          <div className="me-3" style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, rgba(220, 53, 69, 0.2) 0%, rgba(220, 53, 69, 0.1) 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <FaHeart size={20} color="#dc3545" />
                          </div>
                          <div>
                            <h3 className="mb-0" style={{ color: '#e0e0ff' }}>{likedBooks.length}</h3>
                            <small style={{ color: '#a0a0d0' }}>Libros favoritos</small>
                          </div>
                        </div>
                      </Card.Body>
                    </Card>
                  </motion.div>
                </Col>
                
                <Col md={4}>
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Card className="border-0 shadow-sm h-100" style={{
                      background: 'rgba(20, 21, 25, 0.7)',
                      border: '1px solid rgba(74, 78, 107, 0.3)',
                      borderRadius: '16px'
                    }}>
                      <Card.Body className="p-3">
                        <div className="d-flex align-items-center">
                          <div className="me-3" style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, rgba(25, 135, 84, 0.2) 0%, rgba(25, 135, 84, 0.1) 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <FaCheckCircle size={20} color="#198754" />
                          </div>
                          <div>
                            <h3 className="mb-0" style={{ color: '#e0e0ff' }}>
                              {loans.filter(l => l.log?.status === 'returned').length}
                            </h3>
                            <small style={{ color: '#a0a0d0' }}>Devueltos</small>
                          </div>
                        </div>
                      </Card.Body>
                    </Card>
                  </motion.div>
                </Col>
              </Row>

              {/* Sección de préstamos */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card className="shadow-lg border-0 mb-4" style={{
                  background: 'rgba(20, 21, 25, 0.85)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(74, 78, 107, 0.3)',
                  borderRadius: '20px'
                }}>
                  <Card.Body className="p-4">
                    <div className="d-flex align-items-center justify-content-between mb-4">
                      <div className="d-flex align-items-center">
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: 'linear-gradient(135deg, rgba(13, 110, 253, 0.3) 0%, rgba(13, 110, 253, 0.1) 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: '12px',
                          border: '1px solid rgba(13, 110, 253, 0.4)'
                        }}>
                          <FaBook size={20} color="#0d6efd" />
                        </div>
                        <div>
                          <h5 className="mb-0" style={{ color: '#e0e0ff' }}>Mis Préstamos Activos</h5>
                          <small style={{ color: '#a0a0d0' }}>Historial de libros prestados</small>
                        </div>
                      </div>
                      <Badge style={{
                        background: 'rgba(74, 78, 107, 0.4)',
                        color: '#c0c0ff',
                        fontSize: '0.9rem',
                        padding: '0.5rem 1rem',
                        borderRadius: '20px'
                      }}>
                        {loans.length} total
                      </Badge>
                    </div>

                    {loans.length === 0 ? (
                      <div className="text-center py-4">
                        <div className="mb-3" style={{ fontSize: '3rem', opacity: 0.3, color: '#5d6399' }}>
                          <FaBook />
                        </div>
                        <h5 style={{ color: '#e0e0ff' }}>No tienes préstamos registrados</h5>
                        <p style={{ color: '#a0a0d0' }}>¡Visita el catálogo para solicitar un libro!</p>
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-borderless mb-0" style={{ color: '#e0e0ff' }}>
                          <thead style={{ borderBottom: '1px solid rgba(74, 78, 107, 0.3)' }}>
                            <tr>
                              <th style={{ color: '#a0a0d0', fontWeight: '600' }}>Libro</th>
                              <th style={{ color: '#a0a0d0', fontWeight: '600' }}>Fecha</th>
                              <th style={{ color: '#a0a0d0', fontWeight: '600' }}>Vencimiento</th>
                              <th style={{ color: '#a0a0d0', fontWeight: '600' }}>Estado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {loans.map((loan) => {
                              const status = getLoanStatus(loan);
                              return (
                                <tr key={loan.loan_id} style={{ borderBottom: '1px solid rgba(74, 78, 107, 0.1)' }}>
                                  <td style={{ color: '#e0e0ff', fontWeight: '500' }}>
                                    {loan.book?.title}
                                  </td>
                                  <td style={{ color: '#a0a0d0' }}>
                                    <div className="d-flex align-items-center">
                                      <FaClock className="me-2" size={12} />
                                      {loan.log?.loan_date ? formatDate(loan.log.loan_date) : '-'}
                                    </div>
                                  </td>
                                  <td style={{ color: '#a0a0d0' }}>
                                    <div className="d-flex align-items-center">
                                      {status.variant === 'danger' ? (
                                        <FaCalendarTimes className="me-2 text-danger" size={12} />
                                      ) : (
                                        <FaCalendarCheck className="me-2" size={12} />
                                      )}
                                      {loan.log?.due_date ? formatDate(loan.log.due_date) : '-'}
                                    </div>
                                  </td>
                                  <td>
                                    <Badge style={{
                                      background: status.variant === 'success' 
                                        ? 'rgba(25, 135, 84, 0.2)' 
                                        : status.variant === 'danger'
                                        ? 'rgba(220, 53, 69, 0.2)'
                                        : 'rgba(255, 193, 7, 0.2)',
                                      color: status.variant === 'success' 
                                        ? '#198754' 
                                        : status.variant === 'danger'
                                        ? '#dc3545'
                                        : '#ffc107',
                                      border: `1px solid ${
                                        status.variant === 'success' 
                                          ? 'rgba(25, 135, 84, 0.4)' 
                                          : status.variant === 'danger'
                                          ? 'rgba(220, 53, 69, 0.4)'
                                          : 'rgba(255, 193, 7, 0.4)'
                                      }`,
                                      borderRadius: '20px',
                                      padding: '0.25rem 0.75rem',
                                      fontSize: '0.85rem'
                                    }}>
                                      {status.text}
                                    </Badge>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </motion.div>

              {/* Sección de favoritos */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Card className="shadow-lg border-0" style={{
                  background: 'rgba(20, 21, 25, 0.85)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(74, 78, 107, 0.3)',
                  borderRadius: '20px'
                }}>
                  <Card.Body className="p-4">
                    <div className="d-flex align-items-center justify-content-between mb-4">
                      <div className="d-flex align-items-center">
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: 'linear-gradient(135deg, rgba(220, 53, 69, 0.3) 0%, rgba(220, 53, 69, 0.1) 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: '12px',
                          border: '1px solid rgba(220, 53, 69, 0.4)'
                        }}>
                          <FaHeart size={20} color="#dc3545" />
                        </div>
                        <div>
                          <h5 className="mb-0" style={{ color: '#e0e0ff' }}>Mis Libros Favoritos</h5>
                          <small style={{ color: '#a0a0d0' }}>Libros que te han gustado</small>
                        </div>
                      </div>
                      <Badge style={{
                        background: 'rgba(220, 53, 69, 0.2)',
                        color: '#ff6b7d',
                        fontSize: '0.9rem',
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        border: '1px solid rgba(220, 53, 69, 0.3)'
                      }}>
                        {likedBooks.length} favoritos
                      </Badge>
                    </div>

                    {likedError && (
                      <Alert variant="danger" className="border-0" style={{
                        background: 'rgba(220, 53, 69, 0.15)',
                        border: '1px solid rgba(220, 53, 69, 0.3)',
                        color: '#fff',
                        borderRadius: '12px'
                      }}>
                        {likedError}
                      </Alert>
                    )}

                    {likedBooks.length === 0 ? (
                      <div className="text-center py-4">
                        <div className="mb-3" style={{ fontSize: '3rem', opacity: 0.3, color: '#dc3545' }}>
                          <FaHeart />
                        </div>
                        <h5 style={{ color: '#e0e0ff' }}>Aún no tienes favoritos</h5>
                        <p style={{ color: '#a0a0d0' }}>¡Explora el catálogo y marca los libros que te gusten!</p>
                        <Button variant="outline-light" className="mt-2" style={{
                          borderColor: 'rgba(74, 78, 107, 0.5)',
                          color: '#e0e0ff',
                          borderRadius: '10px'
                        }}>
                          Ver Catálogo
                        </Button>
                      </div>
                    ) : (
                      <div className="row row-cols-1 row-cols-md-2 g-3">
                        {likedBooks.slice(0, 4).map((book) => (
                          <div key={book.book_id || book.id} className="col">
                            <BookCard book={book} />
                          </div>
                        ))}
                      </div>
                    )}

                    {likedBooks.length > 4 && (
                      <div className="text-center mt-4">
                        <Button variant="outline-light" style={{
                          borderColor: 'rgba(74, 78, 107, 0.5)',
                          color: '#e0e0ff',
                          borderRadius: '10px',
                          padding: '0.5rem 2rem'
                        }}>
                          Ver todos ({likedBooks.length})
                        </Button>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </motion.div>
            </Col>
          </Row>
        </motion.div>
      </Container>
    </div>
  );
}