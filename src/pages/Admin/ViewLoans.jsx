import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Spinner,
  Alert,
  Badge
} from "react-bootstrap";
import { motion } from "framer-motion";
import EditLoan from "./EditLoan";
import { 
  FaSearch, 
  FaTimes, 
  FaUser, 
  FaBook, 
  FaCheckCircle, 
  FaCalendarAlt, 
  FaCalendarCheck, 
  FaEdit,
  FaUsers,
  FaClipboardList,
  FaFilter,
  FaSync
} from "react-icons/fa";

export default function ViewLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // NEW → alternar edición
  const [editingLoanId, setEditingLoanId] = useState(null);

  const fetchLoans = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      // 1️⃣ LOANS
      const { data: loansData, error } = await supabase
        .schema("operations")
        .from("loans")
        .select("loan_id, user_id, book_id")
        .order("loan_id", { ascending: false });

      if (error) throw error;

      // 2️⃣ LOGS
      const { data: logsData, error: logError } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("loan_id, approved_by, loan_date, due_date, status");

      if (logError) throw logError;

      // 3️⃣ USERS
      const userIds = [
        ...new Set([
          ...loansData.map((l) => l.user_id),
          ...logsData.map((l) => l.approved_by),
        ]),
      ].filter(Boolean);

      const { data: usersData, error: usersError } = await supabase
        .schema("users")
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      if (usersError) throw usersError;

      // 4️⃣ BOOKS
      const bookIds = [...new Set(loansData.map((l) => l.book_id))];

      const { data: booksData, error: booksError } = await supabase
        .schema("public")
        .from("books")
        .select("book_id, title")
        .in("book_id", bookIds);

      if (booksError) throw booksError;

      // Mapas
      const usersMap = Object.fromEntries(
        usersData.map((u) => [
          u.id,
          `${u.first_name} ${u.last_name || ""}`.trim(),
        ])
      );

      const booksMap = Object.fromEntries(
        booksData.map((b) => [b.book_id, b.title])
      );

      const logsMap = logsData.reduce((acc, v) => {
        acc[v.loan_id] = v;
        return acc;
      }, {});

      const formatted = loansData.map((loan) => {
        const log = logsMap[loan.loan_id];

        return {
          id: loan.loan_id,
          alumno: usersMap[loan.user_id] || "Desconocido",
          libro: booksMap[loan.book_id] || "Desconocido",
          aprobado_por: usersMap[log?.approved_by] || "No asignado",
          fecha_prestamo: log?.loan_date || "",
          fecha_entrega: log?.due_date || "",
          estado: log?.status || "N/A",
        };
      });

      setLoans(formatted);
    } catch (err) {
      console.error("❌ Error al obtener préstamos:", err);
      setErrorMsg("Error al cargar los préstamos. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  const filteredLoans = loans.filter((l) => {
    const t = searchTerm.toLowerCase();
    return (
      l.alumno.toLowerCase().includes(t) ||
      l.libro.toLowerCase().includes(t) ||
      String(l.id).includes(t) ||
      l.aprobado_por.toLowerCase().includes(t) ||
      (l.fecha_prestamo && l.fecha_prestamo.toLowerCase().includes(t)) ||
      (l.fecha_entrega && l.fecha_entrega.toLowerCase().includes(t)) ||
      l.estado.toLowerCase().includes(t)
    );
  });

  // ⛔ si está editando → mostramos el editor
  if (editingLoanId) {
    return (
      <EditLoan
        loanId={editingLoanId}
        onBack={() => {
          setEditingLoanId(null);
          fetchLoans();
        }}
      />
    );
  }

  return (
    <Container className="py-4">
      {/* Encabezado */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Row className="mb-4">
          <Col>
            <div className="d-flex align-items-center mb-3">
              <div className="me-3 p-3 rounded-3" style={{
                backgroundColor: 'rgba(93, 99, 153, 0.2)',
                border: '1px solid rgba(93, 99, 153, 0.3)'
              }}>
                <FaClipboardList style={{ color: '#5d6399', fontSize: '1.8rem' }} />
              </div>
              <div>
                <h1 className="mb-2" style={{ 
                  color: '#ffffff', 
                  fontWeight: '700',
                  fontSize: '1.8rem'
                }}>
                  Registro de Préstamos
                </h1>
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '0.95rem',
                  marginBottom: '0'
                }}>
                  Consulta, filtra y revisa todos los préstamos registrados.
                </p>
              </div>
            </div>
          </Col>
        </Row>
      </motion.div>

      {/* Barra de búsqueda */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-0 mb-4" style={{
          backgroundColor: 'rgba(20, 21, 25, 0.7)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '12px',
          overflow: 'hidden'
        }}>
          <Card.Body className="p-3">
            <Row className="g-3 align-items-center">
              <Col md={8}>
                <div className="position-relative">
                  <FaSearch className="position-absolute" style={{
                    left: '15px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'rgba(255, 255, 255, 0.5)',
                    zIndex: 10
                  }} />
                  <Form.Control
                    type="text"
                    placeholder="Buscar por alumno, libro, fecha, estado o ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      color: '#ffffff',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem 0.75rem 3rem'
                    }}
                  />
                </div>
              </Col>
              <Col md="auto">
                <Button 
                  variant="outline-light" 
                  onClick={() => setSearchTerm("")}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(74, 78, 107, 0.3)',
                    color: '#ffffff',
                    borderRadius: '8px',
                    padding: '0.5rem 1.5rem',
                    marginRight: '0.5rem'
                  }}
                >
                  <FaTimes className="me-1" />
                  Limpiar
                </Button>
                <Button 
                  variant="outline-primary" 
                  onClick={fetchLoans}
                  style={{
                    backgroundColor: 'rgba(93, 99, 153, 0.1)',
                    border: '1px solid rgba(93, 99, 153, 0.4)',
                    color: '#e2e3ff',
                    borderRadius: '8px',
                    padding: '0.5rem 1.5rem'
                  }}
                >
                  <FaSync className="me-1" />
                  Actualizar
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      </motion.div>

      {/* Mensaje de error */}
      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Alert variant="danger" className="border-0 mb-4" style={{
            backgroundColor: 'rgba(220, 53, 69, 0.15)',
            border: '1px solid rgba(220, 53, 69, 0.3)',
            color: '#ffffff',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)'
          }}>
            <div className="d-flex align-items-center">
              <div className="me-3">
                <FaTimes style={{ fontSize: '1.2rem' }} />
              </div>
              <div className="flex-grow-1">
                <strong>Error</strong>: {errorMsg}
              </div>
            </div>
          </Alert>
        </motion.div>
      )}

      {/* Contenido principal */}
      {loading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-5"
          style={{ minHeight: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
        >
          <Spinner 
            animation="border" 
            variant="primary" 
            style={{ 
              width: '3rem', 
              height: '3rem',
              color: '#5d6399'
            }} 
          />
          <p className="mt-3" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Cargando préstamos...
          </p>
        </motion.div>
      ) : filteredLoans.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-5"
          style={{
            backgroundColor: 'rgba(20, 21, 25, 0.5)',
            border: '1px solid rgba(74, 78, 107, 0.2)',
            borderRadius: '16px'
          }}
        >
          <div style={{ fontSize: '4rem', color: 'rgba(255, 255, 255, 0.1)', marginBottom: '1rem' }}>
            📖
          </div>
          <h5 style={{ color: '#ffffff', marginBottom: '0.5rem' }}>
            No se encontraron préstamos
          </h5>
          <p style={{ color: 'rgba(255, 255, 255, 0.6)', marginBottom: '1.5rem' }}>
            {searchTerm ? 'Intenta con otros términos de búsqueda' : 'No hay préstamos registrados'}
          </p>
          {searchTerm && (
            <Button 
              variant="outline-light"
              onClick={() => setSearchTerm("")}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(74, 78, 107, 0.3)'
              }}
            >
              <FaTimes className="me-2" />
              Limpiar búsqueda
            </Button>
          )}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {/* Resumen */}
          <div className="d-flex align-items-center mb-4" style={{
            backgroundColor: 'rgba(93, 99, 153, 0.1)',
            border: '1px solid rgba(93, 99, 153, 0.2)',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem'
          }}>
            <FaFilter className="me-2" style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
            <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
              Mostrando <strong style={{ color: '#ffffff' }}>{filteredLoans.length}</strong> de <strong style={{ color: '#ffffff' }}>{loans.length}</strong> préstamos
              {searchTerm && <span> • Filtrado por: <strong style={{ color: '#ffffff' }}>"{searchTerm}"</strong></span>}
            </span>
          </div>

          {/* Grid de préstamos */}
          <Row>
            {filteredLoans.map((loan, index) => (
              <Col md={6} lg={4} key={loan.id} className="mb-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="border-0 h-100" style={{
                    backgroundColor: 'rgba(20, 21, 25, 0.7)',
                    border: '1px solid rgba(74, 78, 107, 0.3)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.4)';
                    e.currentTarget.style.borderColor = 'rgba(93, 99, 153, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.borderColor = 'rgba(74, 78, 107, 0.3)';
                  }}
                  onClick={() => setEditingLoanId(loan.id)}
                  >
                    <Card.Body className="p-4">
                      {/* Header con ID y estado */}
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <Badge 
                          style={{
                            backgroundColor: 'rgba(93, 99, 153, 0.3)',
                            color: '#e2e3ff',
                            border: '1px solid rgba(93, 99, 153, 0.5)',
                            fontSize: '0.8rem',
                            padding: '0.4rem 0.8rem',
                            borderRadius: '20px',
                            fontWeight: '500'
                          }}
                        >
                          <FaClipboardList className="me-1" />
                          Préstamo #{loan.id}
                        </Badge>
                        
                        {/* Estado */}
                        <span style={{
                          backgroundColor: loan.estado === 'prestado' 
                            ? 'rgba(255, 107, 107, 0.15)' 
                            : 'rgba(40, 167, 69, 0.15)',
                          color: loan.estado === 'prestado' ? '#ff6b6b' : '#28a745',
                          padding: '0.3rem 0.8rem',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          fontWeight: '500',
                          border: loan.estado === 'prestado' 
                            ? '1px solid rgba(255, 107, 107, 0.3)' 
                            : '1px solid rgba(40, 167, 69, 0.3)'
                        }}>
                          {loan.estado === 'prestado' ? '🔄 ' : '✅ '}
                          {loan.estado}
                        </span>
                      </div>

                      {/* Información del préstamo */}
                      <div className="mb-4">
                        {/* Alumno */}
                        <div className="mb-3">
                          <div className="d-flex align-items-center mb-1">
                            <FaUser className="me-2" style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.9rem'
                            }} />
                            <small style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.85rem'
                            }}>
                              Alumno
                            </small>
                          </div>
                          <span style={{ 
                            color: '#ffffff',
                            fontSize: '1rem',
                            fontWeight: '500',
                            display: 'block',
                            paddingLeft: '1.5rem'
                          }}>
                            {loan.alumno}
                          </span>
                        </div>

                        {/* Libro */}
                        <div className="mb-3">
                          <div className="d-flex align-items-center mb-1">
                            <FaBook className="me-2" style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.9rem'
                            }} />
                            <small style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.85rem'
                            }}>
                              Libro
                            </small>
                          </div>
                          <span style={{ 
                            color: '#ffffff',
                            fontSize: '1rem',
                            fontWeight: '500',
                            display: 'block',
                            paddingLeft: '1.5rem'
                          }}>
                            {loan.libro}
                          </span>
                        </div>

                        {/* Aprobado por */}
                        <div className="mb-3">
                          <div className="d-flex align-items-center mb-1">
                            <FaCheckCircle className="me-2" style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.9rem'
                            }} />
                            <small style={{ 
                              color: 'rgba(255, 255, 255, 0.6)',
                              fontSize: '0.85rem'
                            }}>
                              Aprobado por
                            </small>
                          </div>
                          <span style={{ 
                            color: 'rgba(255, 255, 255, 0.9)',
                            fontSize: '0.95rem',
                            display: 'block',
                            paddingLeft: '1.5rem'
                          }}>
                            {loan.aprobado_por}
                          </span>
                        </div>
                      </div>

                      {/* Fechas */}
                      <div className="mb-4" style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '10px',
                        padding: '1rem'
                      }}>
                        <div className="d-flex justify-content-between">
                          <div>
                            <div className="d-flex align-items-center mb-2">
                              <FaCalendarAlt className="me-2" style={{ 
                                color: 'rgba(255, 255, 255, 0.6)',
                                fontSize: '0.8rem'
                              }} />
                              <small style={{ 
                                color: 'rgba(255, 255, 255, 0.6)',
                                fontSize: '0.8rem'
                              }}>
                                Préstamo
                              </small>
                            </div>
                            <span style={{ 
                              color: '#ffffff',
                              fontSize: '0.9rem',
                              fontWeight: '500',
                              display: 'block',
                              paddingLeft: '1.5rem'
                            }}>
                              {loan.fecha_prestamo || "—"}
                            </span>
                          </div>
                          <div className="text-end">
                            <div className="d-flex align-items-center justify-content-end mb-2">
                              <small style={{ 
                                color: 'rgba(255, 255, 255, 0.6)',
                                fontSize: '0.8rem'
                              }}>
                                Entrega
                              </small>
                              <FaCalendarCheck className="ms-2" style={{ 
                                color: 'rgba(255, 255, 255, 0.6)',
                                fontSize: '0.8rem'
                              }} />
                            </div>
                            <span style={{ 
                              color: '#ffffff',
                              fontSize: '0.9rem',
                              fontWeight: '500',
                              display: 'block'
                            }}>
                              {loan.fecha_entrega || "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Botón de acción */}
                      <Button 
                        variant="primary" 
                        className="w-100 d-flex align-items-center justify-content-center"
                        style={{
                          background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '0.75rem',
                          fontWeight: '500',
                          fontSize: '0.9rem'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingLoanId(loan.id);
                        }}
                      >
                        <FaEdit className="me-2" />
                        Editar préstamo
                      </Button>
                    </Card.Body>
                  </Card>
                </motion.div>
              </Col>
            ))}
          </Row>
        </motion.div>
      )}
    </Container>
  );
}