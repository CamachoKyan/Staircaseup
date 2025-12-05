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
import { 
  FaArrowLeft, 
  FaSave, 
  FaCalendarAlt, 
  FaCalendarCheck, 
  FaCalendarDay,
  FaCheckCircle,
  FaClock,
  FaEdit,
  FaExclamationTriangle,
  FaBook,
  FaUser,
  FaClipboardCheck
} from "react-icons/fa";

export default function EditLoan({ loanId, onBack }) {
  const [loan, setLoan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [additionalInfo, setAdditionalInfo] = useState({
    alumno: "",
    libro: "",
    aprobadoPor: ""
  });

  const fetchLoan = async () => {
    setLoading(true);
    try {
      // Obtener loan y log
      const { data: log, error: logErr } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("*")
        .eq("loan_id", loanId)
        .single();

      if (logErr) throw logErr;

      // Obtener información adicional
      const { data: loanData } = await supabase
        .schema("operations")
        .from("loans")
        .select("user_id, book_id")
        .eq("loan_id", loanId)
        .single();

      // Obtener info del alumno
      const { data: userData } = await supabase
        .schema("users")
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", loanData?.user_id)
        .single();

      // Obtener info del libro
      const { data: bookData } = await supabase
        .schema("public")
        .from("books")
        .select("title")
        .eq("book_id", loanData?.book_id)
        .single();

      // Obtener info de quién aprobó
      const { data: approverData } = await supabase
        .schema("users")
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", log.approved_by)
        .single();

      setAdditionalInfo({
        alumno: userData ? `${userData.first_name} ${userData.last_name || ""}`.trim() : "Desconocido",
        libro: bookData?.title || "Desconocido",
        aprobadoPor: approverData ? `${approverData.first_name} ${approverData.last_name || ""}`.trim() : "No asignado"
      });

      setLoan(log);
    } catch (err) {
      console.error("❌ Error al cargar datos:", err);
      setError("No se pudo cargar la información del préstamo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoan();
  }, []);

  const saveChanges = async () => {
    setSaving(true);
    setError("");
    setMsg("");

    try {
      const { error: updErr } = await supabase
        .schema("operations")
        .from("loans_log")
        .update({
          due_date: loan.due_date,
          return_date: loan.return_date || null,
        })
        .eq("loan_id", loanId);

      if (updErr) throw updErr;

      setMsg("Cambios guardados correctamente.");
      
      // Limpiar mensaje después de 3 segundos
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      console.error("❌ Error al guardar cambios:", err);
      setError("No se pudieron guardar los cambios. Verifica los datos.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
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
          Cargando información del préstamo...
        </p>
      </motion.div>
    );
  }

  if (!loan) {
    return (
      <Container className="py-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Alert variant="danger" className="border-0" style={{
            backgroundColor: 'rgba(220, 53, 69, 0.15)',
            border: '1px solid rgba(220, 53, 69, 0.3)',
            color: '#ffffff',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)'
          }}>
            <div className="d-flex align-items-center">
              <FaExclamationTriangle className="me-3" style={{ fontSize: '1.2rem' }} />
              <div>
                <h5 className="mb-1">Error al cargar</h5>
                <p className="mb-0">{error || "No se pudo cargar la información del préstamo."}</p>
              </div>
            </div>
          </Alert>
          <Button 
            variant="outline-light" 
            className="mt-3"
            onClick={onBack}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              color: '#ffffff'
            }}
          >
            <FaArrowLeft className="me-2" />
            Volver a la lista
          </Button>
        </motion.div>
      </Container>
    );
  }

  // Determinar color del estado
  const getStatusColor = () => {
    switch (loan.status) {
      case 'prestado':
        return { color: '#ff6b6b', bg: 'rgba(255, 107, 107, 0.1)', border: 'rgba(255, 107, 107, 0.3)' };
      case 'devuelto':
        return { color: '#28a745', bg: 'rgba(40, 167, 69, 0.1)', border: 'rgba(40, 167, 69, 0.3)' };
      case 'atrasado':
        return { color: '#ffc107', bg: 'rgba(255, 193, 7, 0.1)', border: 'rgba(255, 193, 7, 0.3)' };
      default:
        return { color: '#6c757d', bg: 'rgba(108, 117, 125, 0.1)', border: 'rgba(108, 117, 125, 0.3)' };
    }
  };

  const statusStyle = getStatusColor();

  return (
    <Container className="py-4">
      {/* Botón de volver */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Button 
          variant="outline-light" 
          className="mb-4 d-flex align-items-center"
          onClick={onBack}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '8px',
            color: '#ffffff',
            padding: '0.5rem 1rem'
          }}
        >
          <FaArrowLeft className="me-2" />
          Volver a la lista
        </Button>
      </motion.div>

      {/* Mensajes */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        {msg && (
          <Alert variant="success" className="border-0 mb-4" style={{
            backgroundColor: 'rgba(40, 167, 69, 0.15)',
            border: '1px solid rgba(40, 167, 69, 0.3)',
            color: '#ffffff',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)'
          }}>
            <div className="d-flex align-items-center">
              <FaCheckCircle className="me-3" style={{ fontSize: '1.2rem' }} />
              <div className="flex-grow-1">
                {msg}
              </div>
            </div>
          </Alert>
        )}

        {error && (
          <Alert variant="danger" className="border-0 mb-4" style={{
            backgroundColor: 'rgba(220, 53, 69, 0.15)',
            border: '1px solid rgba(220, 53, 69, 0.3)',
            color: '#ffffff',
            borderRadius: '12px',
            backdropFilter: 'blur(10px)'
          }}>
            <div className="d-flex align-items-center">
              <FaExclamationTriangle className="me-3" style={{ fontSize: '1.2rem' }} />
              <div className="flex-grow-1">
                {error}
              </div>
            </div>
          </Alert>
        )}
      </motion.div>

      {/* Tarjeta principal */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card className="border-0 shadow-lg" style={{
          backgroundColor: 'rgba(20, 21, 25, 0.7)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '16px',
          overflow: 'hidden'
        }}>
          <Card.Body className="p-4">
            {/* Encabezado */}
            <div className="d-flex align-items-center mb-4">
              <div className="me-3 p-3 rounded-3" style={{
                backgroundColor: 'rgba(93, 99, 153, 0.2)',
                border: '1px solid rgba(93, 99, 153, 0.3)'
              }}>
                <FaEdit style={{ color: '#5d6399', fontSize: '1.8rem' }} />
              </div>
              <div>
                <h1 className="mb-2" style={{ 
                  color: '#ffffff', 
                  fontWeight: '700',
                  fontSize: '1.8rem'
                }}>
                  Editar Préstamo
                </h1>
                <div className="d-flex align-items-center">
                  <Badge 
                    style={{
                      backgroundColor: 'rgba(93, 99, 153, 0.3)',
                      color: '#e2e3ff',
                      border: '1px solid rgba(93, 99, 153, 0.5)',
                      fontSize: '0.9rem',
                      padding: '0.5rem 1rem',
                      borderRadius: '20px',
                      fontWeight: '500',
                      marginRight: '1rem'
                    }}
                  >
                    <FaClipboardCheck className="me-2" />
                    ID: #{loanId}
                  </Badge>
                  
                  <Badge 
                    style={{
                      backgroundColor: statusStyle.bg,
                      color: statusStyle.color,
                      border: `1px solid ${statusStyle.border}`,
                      fontSize: '0.9rem',
                      padding: '0.5rem 1rem',
                      borderRadius: '20px',
                      fontWeight: '500'
                    }}
                  >
                    {loan.status === 'prestado' && '🔄 '}
                    {loan.status === 'devuelto' && '✅ '}
                    {loan.status === 'atrasado' && '⚠️ '}
                    {loan.status.toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Información del préstamo */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-0 mb-4" style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px'
              }}>
                <Card.Body className="p-3">
                  <h6 className="mb-3 d-flex align-items-center" style={{ 
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontWeight: '600'
                  }}>
                    <FaUser className="me-2" />
                    Información del Préstamo
                  </h6>
                  
                  <Row className="g-3">
                    <Col md={4}>
                      <div>
                        <small className="d-block mb-1" style={{ 
                          color: 'rgba(255, 255, 255, 0.6)',
                          fontSize: '0.85rem'
                        }}>
                          <FaUser className="me-1" />
                          Alumno
                        </small>
                        <span style={{ 
                          color: '#ffffff',
                          fontWeight: '500'
                        }}>
                          {additionalInfo.alumno}
                        </span>
                      </div>
                    </Col>
                    
                    <Col md={4}>
                      <div>
                        <small className="d-block mb-1" style={{ 
                          color: 'rgba(255, 255, 255, 0.6)',
                          fontSize: '0.85rem'
                        }}>
                          <FaBook className="me-1" />
                          Libro
                        </small>
                        <span style={{ 
                          color: '#ffffff',
                          fontWeight: '500'
                        }}>
                          {additionalInfo.libro}
                        </span>
                      </div>
                    </Col>
                    
                    <Col md={4}>
                      <div>
                        <small className="d-block mb-1" style={{ 
                          color: 'rgba(255, 255, 255, 0.6)',
                          fontSize: '0.85rem'
                        }}>
                          <FaCheckCircle className="me-1" />
                          Aprobado por
                        </small>
                        <span style={{ 
                          color: '#ffffff',
                          fontWeight: '500'
                        }}>
                          {additionalInfo.aprobadoPor}
                        </span>
                      </div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </motion.div>

            {/* Formulario de edición */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h5 className="mb-3" style={{ color: '#ffffff', fontWeight: '600' }}>
                <FaEdit className="me-2" />
                Editar Fechas
              </h5>

              <Row className="g-4">
                {/* Campos no editables */}
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaClock className="me-2" />
                      Estado actual
                    </label>
                    <Form.Control 
                      value={loan.status.toUpperCase()} 
                      disabled
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: statusStyle.color,
                        borderRadius: '8px',
                        padding: '0.75rem',
                        fontWeight: '500'
                      }}
                    />
                  </div>
                </Col>

                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: 'rgba(255, 255, 255, 0.8)',
                      fontWeight: '500'
                    }}>
                      <FaCalendarDay className="me-2" />
                      Fecha préstamo
                    </label>
                    <Form.Control 
                      value={loan.loan_date} 
                      disabled
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: 'rgba(255, 255, 255, 0.7)',
                        borderRadius: '8px',
                        padding: '0.75rem'
                      }}
                    />
                  </div>
                </Col>

                {/* Campos editables */}
                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: '#ffffff',
                      fontWeight: '500'
                    }}>
                      <FaCalendarAlt className="me-2" />
                      Fecha de entrega
                      <span className="ms-2" style={{ color: '#ff6b6b' }}>*</span>
                    </label>
                    <Form.Control
                      type="date"
                      value={loan.due_date || ""}
                      onChange={(e) =>
                        setLoan({ ...loan, due_date: e.target.value })
                      }
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(93, 99, 153, 0.4)',
                        color: '#ffffff',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.8)';
                      }}
                      onBlur={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.4)';
                      }}
                    />
                  </div>
                </Col>

                <Col md={6}>
                  <div className="mb-3">
                    <label className="form-label d-flex align-items-center mb-2" style={{ 
                      color: '#ffffff',
                      fontWeight: '500'
                    }}>
                      <FaCalendarCheck className="me-2" />
                      Fecha de devolución
                    </label>
                    <Form.Control
                      type="date"
                      value={loan.return_date || ""}
                      onChange={(e) =>
                        setLoan({ ...loan, return_date: e.target.value })
                      }
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(93, 99, 153, 0.4)',
                        color: '#ffffff',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        transition: 'all 0.3s ease'
                      }}
                      onFocus={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.8)';
                      }}
                      onBlur={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                        e.target.style.borderColor = 'rgba(93, 99, 153, 0.4)';
                      }}
                    />
                    <small style={{ 
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '0.85rem',
                      marginTop: '0.25rem',
                      display: 'block'
                    }}>
                      Solo si el libro ha sido devuelto
                    </small>
                  </div>
                </Col>
              </Row>

              {/* Botones de acción */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-4 pt-3 border-top" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
              >
                <div className="d-flex gap-3">
                  <Button
                    variant="primary"
                    onClick={saveChanges}
                    disabled={saving || !loan.due_date}
                    className="d-flex align-items-center justify-content-center flex-grow-1"
                    style={{
                      background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '0.75rem',
                      fontWeight: '500',
                      fontSize: '1rem'
                    }}
                  >
                    {saving ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <FaSave className="me-2" />
                        Guardar cambios
                      </>
                    )}
                  </Button>

                  <Button
                    variant="outline-light"
                    onClick={onBack}
                    className="d-flex align-items-center justify-content-center"
                    style={{
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      borderRadius: '10px',
                      padding: '0.75rem 1.5rem',
                      color: 'rgba(255, 255, 255, 0.8)'
                    }}
                  >
                    <FaArrowLeft className="me-2" />
                    Cancelar
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          </Card.Body>
        </Card>
      </motion.div>
    </Container>
  );
}