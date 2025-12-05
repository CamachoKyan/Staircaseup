import { useEffect, useState } from "react";
import { Card, Spinner, Row, Col, Container, Badge, Form, Button, Table, Alert } from "react-bootstrap";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabaseClient";
import { 
  FaUsers, 
  FaBook, 
  FaChartLine, 
  FaCalendarDay, 
  FaCalendarWeek, 
  FaCalendarAlt,
  FaFire,
  FaClock,
  FaArrowUp,
  FaArrowDown,
  FaSearch,
  FaCalendar,
  FaFilter,
  FaDownload,
  FaEye,
  FaUser,
  FaBookOpen,
  FaCalendarCheck,
  FaFileExport
} from "react-icons/fa";

export default function StatsView() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframeStats, setTimeframeStats] = useState({
    daily: 0,
    weekly: 0,
    monthly: 0,
    trend: 0 // porcentaje de cambio vs periodo anterior
  });

  // Nuevo estado para el buscador por fechas
  const [dateSearch, setDateSearch] = useState({
    startDate: "",
    endDate: ""
  });
  const [dateSearchResults, setDateSearchResults] = useState([]);
  const [searchingDates, setSearchingDates] = useState(false);
  const [dateSearchError, setDateSearchError] = useState("");

  const fetchStats = async () => {
    setLoading(true);
    try {
      // 1. Usuarios totales
      const { count: totalUsers } = await supabase
        .schema("users")
        .from("profiles")
        .select("*", { count: "exact", head: true });

      // 2. Préstamos totales
      const { count: totalLoans } = await supabase
        .schema("operations")
        .from("loans")
        .select("*", { count: "exact", head: true });

      // 3. Préstamos hoy
      const today = new Date().toISOString().split('T')[0];
      const { count: loansToday } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("*", { count: "exact", head: true })
        .gte("loan_date", `${today}T00:00:00`)
        .lte("loan_date", `${today}T23:59:59`);

      // 4. Préstamos esta semana
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      const startOfWeekStr = startOfWeek.toISOString().split('T')[0];
      
      const { count: loansThisWeek } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("*", { count: "exact", head: true })
        .gte("loan_date", `${startOfWeekStr}T00:00:00`);

      // 5. Préstamos este mes
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      const startOfMonthStr = startOfMonth.toISOString().split('T')[0];
      
      const { count: loansThisMonth } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("*", { count: "exact", head: true })
        .gte("loan_date", `${startOfMonthStr}T00:00:00`);

      // 6. Préstamos del mes anterior (para calcular tendencia)
      const lastMonth = new Date();
      lastMonth.setMonth(lastMonth.getMonth() - 1);
      lastMonth.setDate(1);
      const lastMonthStr = lastMonth.toISOString().split('T')[0];
      
      const endOfLastMonth = new Date();
      endOfLastMonth.setDate(0); // Último día del mes anterior
      const endOfLastMonthStr = endOfLastMonth.toISOString().split('T')[0];
      
      const { count: loansLastMonth } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("*", { count: "exact", head: true })
        .gte("loan_date", `${lastMonthStr}T00:00:00`)
        .lte("loan_date", `${endOfLastMonthStr}T23:59:59`);

      // Calcular tendencia
      const trend = loansLastMonth > 0 
        ? (((loansThisMonth - loansLastMonth) / loansLastMonth) * 100).toFixed(1)
        : 0;

      setStats({ 
        totalUsers, 
        totalLoans,
        loansToday,
        loansThisWeek,
        loansThisMonth,
        loansLastMonth
      });

      setTimeframeStats({
        daily: loansToday || 0,
        weekly: loansThisWeek || 0,
        monthly: loansThisMonth || 0,
        trend: parseFloat(trend)
      });

    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  // Función para buscar préstamos por fechas
  const searchLoansByDate = async () => {
    if (!dateSearch.startDate || !dateSearch.endDate) {
      setDateSearchError("Por favor selecciona ambas fechas");
      return;
    }

    if (new Date(dateSearch.startDate) > new Date(dateSearch.endDate)) {
      setDateSearchError("La fecha de inicio no puede ser mayor a la fecha de fin");
      return;
    }

    setSearchingDates(true);
    setDateSearchError("");

    try {
      // Obtener préstamos del rango de fechas
      const { data: loansData, error } = await supabase
        .schema("operations")
        .from("loans_log")
        .select(`
          loan_id,
          loan_date,
          due_date,
          return_date,
          status,
          approved_by,
          loans!inner (
            user_id,
            book_id
          )
        `)
        .gte("loan_date", `${dateSearch.startDate}T00:00:00`)
        .lte("loan_date", `${dateSearch.endDate}T23:59:59`)
        .order("loan_date", { ascending: false });

      if (error) throw error;

      // Obtener información de usuarios y libros
      const userIds = [...new Set(loansData.map(l => l.loans.user_id))];
      const bookIds = [...new Set(loansData.map(l => l.loans.book_id))];

      const { data: usersData } = await supabase
        .schema("users")
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      const { data: booksData } = await supabase
        .schema("public")
        .from("books")
        .select("book_id, title")
        .in("book_id", bookIds);

      const usersMap = Object.fromEntries(
        (usersData || []).map(u => [u.id, `${u.first_name} ${u.last_name || ""}`.trim()])
      );

      const booksMap = Object.fromEntries(
        (booksData || []).map(b => [b.book_id, b.title])
      );

      // Formatear resultados
      const formattedResults = loansData.map(loan => ({
        id: loan.loan_id,
        fecha_prestamo: new Date(loan.loan_date).toLocaleDateString('es-ES'),
        fecha_entrega: loan.due_date ? new Date(loan.due_date).toLocaleDateString('es-ES') : "N/A",
        fecha_devolucion: loan.return_date ? new Date(loan.return_date).toLocaleDateString('es-ES') : "Pendiente",
        estado: loan.status,
        alumno: usersMap[loan.loans.user_id] || "Desconocido",
        libro: booksMap[loan.loans.book_id] || "Desconocido"
      }));

      setDateSearchResults(formattedResults);

    } catch (error) {
      console.error("Error searching loans by date:", error);
      setDateSearchError("Error al buscar préstamos por fecha");
    } finally {
      setSearchingDates(false);
    }
  };

  // Función para descargar resultados en CSV
  const downloadCSV = () => {
    if (dateSearchResults.length === 0) return;

    const headers = ["ID", "Fecha Préstamo", "Fecha Entrega", "Fecha Devolución", "Estado", "Alumno", "Libro"];
    const csvRows = dateSearchResults.map(row => [
      row.id,
      row.fecha_prestamo,
      row.fecha_entrega,
      row.fecha_devolucion,
      row.estado,
      `"${row.alumno}"`,
      `"${row.libro}"`
    ]);

    const csvContent = [
      headers.join(","),
      ...csvRows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prestamos_${dateSearch.startDate}_a_${dateSearch.endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  useEffect(() => {
    fetchStats();
  }, []);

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
          Cargando estadísticas...
        </p>
      </motion.div>
    );
  }

  const cards = [
    {
      title: "Usuarios Totales",
      value: stats.totalUsers || 0,
      icon: <FaUsers />,
      color: "rgba(93, 99, 153, 0.2)",
      borderColor: "rgba(93, 99, 153, 0.3)",
      textColor: "#5d6399",
      description: "Usuarios registrados"
    },
    {
      title: "Préstamos Totales",
      value: stats.totalLoans || 0,
      icon: <FaBook />,
      color: "rgba(74, 144, 226, 0.2)",
      borderColor: "rgba(74, 144, 226, 0.3)",
      textColor: "#4a90e2",
      description: "Total de préstamos históricos"
    },
    {
      title: "Préstamos Hoy",
      value: timeframeStats.daily,
      icon: <FaCalendarDay />,
      color: "rgba(255, 107, 107, 0.2)",
      borderColor: "rgba(255, 107, 107, 0.3)",
      textColor: "#ff6b6b",
      description: "Préstamos realizados hoy"
    },
    {
      title: "Esta Semana",
      value: timeframeStats.weekly,
      icon: <FaCalendarWeek />,
      color: "rgba(255, 193, 7, 0.2)",
      borderColor: "rgba(255, 193, 7, 0.3)",
      textColor: "#ffc107",
      description: "Préstamos en la semana actual"
    },
    {
      title: "Este Mes",
      value: timeframeStats.monthly,
      icon: <FaCalendarAlt />,
      color: "rgba(40, 167, 69, 0.2)",
      borderColor: "rgba(40, 167, 69, 0.3)",
      textColor: "#28a745",
      description: "Préstamos en el mes actual"
    },
    {
      title: "Tendencia",
      value: `${timeframeStats.trend > 0 ? '+' : ''}${timeframeStats.trend}%`,
      icon: timeframeStats.trend > 0 ? <FaArrowUp /> : <FaArrowDown />,
      color: timeframeStats.trend > 0 ? "rgba(40, 167, 69, 0.2)" : "rgba(220, 53, 69, 0.2)",
      borderColor: timeframeStats.trend > 0 ? "rgba(40, 167, 69, 0.3)" : "rgba(220, 53, 69, 0.3)",
      textColor: timeframeStats.trend > 0 ? "#28a745" : "#dc3545",
      description: `vs mes anterior (${stats.loansLastMonth || 0} préstamos)`
    }
  ];

  return (
    <Container className="py-4">
      {/* Encabezado */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-5"
      >
        <Row className="align-items-center">
          <Col md={8}>
            <div className="d-flex align-items-center mb-3">
              <div className="me-3 p-3 rounded-3" style={{
                backgroundColor: 'rgba(93, 99, 153, 0.2)',
                border: '1px solid rgba(93, 99, 153, 0.3)'
              }}>
                <FaChartLine style={{ color: '#5d6399', fontSize: '2rem' }} />
              </div>
              <div>
                <h1 className="mb-2" style={{ 
                  color: '#ffffff', 
                  fontWeight: '700',
                  fontSize: '2rem'
                }}>
                  Estadísticas
                </h1>
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '1rem',
                  marginBottom: '0'
                }}>
                  Resumen de actividad y métricas de la biblioteca
                </p>
              </div>
            </div>
          </Col>
          <Col md={4} className="text-end">
            <Badge 
              className="px-3 py-2"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(74, 78, 107, 0.3)',
                color: 'rgba(255, 255, 255, 0.7)',
                fontSize: '0.9rem',
                fontWeight: 'normal'
              }}
            >
              <FaClock className="me-2" />
              Actualizado en tiempo real
            </Badge>
          </Col>
        </Row>
      </motion.div>

      {/* Tarjetas de estadísticas */}
      <Row className="g-4">
        {cards.map((card, index) => (
          <Col md={6} lg={4} key={card.title}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="border-0 h-100" style={{
                backgroundColor: 'rgba(20, 21, 25, 0.7)',
                border: '1px solid rgba(74, 78, 107, 0.3)',
                borderRadius: '16px',
                overflow: 'hidden',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.4)';
                e.currentTarget.style.borderColor = card.borderColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = 'rgba(74, 78, 107, 0.3)';
              }}
              >
                <Card.Body className="p-4">
                  <div className="d-flex align-items-start justify-content-between mb-3">
                    <div className="p-3 rounded-3" style={{
                      backgroundColor: card.color,
                      border: `1px solid ${card.borderColor}`
                    }}>
                      <div style={{ 
                        color: card.textColor,
                        fontSize: '1.5rem'
                      }}>
                        {card.icon}
                      </div>
                    </div>
                    
                    {/* Badge para tendencia */}
                    {card.title === "Tendencia" && (
                      <Badge 
                        className="px-2 py-1"
                        style={{
                          backgroundColor: timeframeStats.trend > 0 
                            ? 'rgba(40, 167, 69, 0.15)' 
                            : 'rgba(220, 53, 69, 0.15)',
                          color: timeframeStats.trend > 0 ? '#28a745' : '#dc3545',
                          border: timeframeStats.trend > 0 
                            ? '1px solid rgba(40, 167, 69, 0.3)' 
                            : '1px solid rgba(220, 53, 69, 0.3)',
                          fontSize: '0.75rem'
                        }}
                      >
                        {timeframeStats.trend > 0 ? <FaChartLine className="me-1" /> : <FaArrowDown className="me-1" />}
                        {timeframeStats.trend > 0 ? 'Alta' : 'Baja'}
                      </Badge>
                    )}
                  </div>

                  <h2 className="mb-2" style={{ 
                    color: '#ffffff',
                    fontSize: '2.5rem',
                    fontWeight: '700'
                  }}>
                    {card.value}
                  </h2>

                  <h5 className="mb-3" style={{ 
                    color: '#ffffff',
                    fontWeight: '600',
                    fontSize: '1.1rem'
                  }}>
                    {card.title}
                  </h5>

                  <p className="mb-0" style={{ 
                    color: 'rgba(255, 255, 255, 0.6)',
                    fontSize: '0.9rem'
                  }}>
                    {card.description}
                  </p>

                  {/* Indicadores especiales */}
                  {card.title === "Préstamos Hoy" && timeframeStats.daily > 5 && (
                    <div className="mt-3 d-flex align-items-center">
                      <FaFire style={{ color: '#ff6b6b', fontSize: '0.9rem' }} />
                      <small className="ms-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                        ¡Día ocupado en la biblioteca!
                      </small>
                    </div>
                  )}

                  {card.title === "Esta Semana" && timeframeStats.weekly > 20 && (
                    <div className="mt-3 d-flex align-items-center">
                      <FaChartLine style={{ color: '#ffc107', fontSize: '0.9rem' }} />
                      <small className="ms-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                        Semana de alta actividad
                      </small>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </motion.div>
          </Col>
        ))}
      </Row>

      {/* NUEVO: Buscador por fechas */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="mt-5"
      >
        <Card className="border-0" style={{
          backgroundColor: 'rgba(20, 21, 25, 0.7)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '16px'
        }}>
          <Card.Body className="p-4">
            <div className="d-flex align-items-center mb-4">
              <div className="me-3 p-2 rounded-3" style={{
                backgroundColor: 'rgba(93, 99, 153, 0.2)',
                border: '1px solid rgba(93, 99, 153, 0.3)'
              }}>
                <FaCalendar style={{ color: '#5d6399', fontSize: '1.5rem' }} />
              </div>
              <div>
                <h5 className="mb-1" style={{ 
                  color: '#ffffff', 
                  fontWeight: '600',
                  fontSize: '1.2rem'
                }}>
                  Buscar Préstamos por Fecha
                </h5>
                <p className="mb-0" style={{ 
                  color: 'rgba(255, 255, 255, 0.6)',
                  fontSize: '0.9rem'
                }}>
                  Consulta préstamos realizados en un rango específico de fechas
                </p>
              </div>
            </div>

            {/* Formulario de búsqueda */}
            <Row className="g-3 align-items-end">
              <Col md={3}>
                <div>
                  <label className="form-label mb-2 d-flex align-items-center" style={{ 
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.9rem'
                  }}>
                    <FaCalendar className="me-2" />
                    Fecha inicio
                  </label>
                  <Form.Control
                    type="date"
                    value={dateSearch.startDate}
                    onChange={(e) => setDateSearch({...dateSearch, startDate: e.target.value})}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(74, 78, 107, 0.3)',
                      color: '#ffffff',
                      borderRadius: '8px',
                      padding: '0.75rem'
                    }}
                  />
                </div>
              </Col>
              
              <Col md={3}>
                <div>
                  <label className="form-label mb-2 d-flex align-items-center" style={{ 
                    color: 'rgba(255, 255, 255, 0.8)',
                    fontSize: '0.9rem'
                  }}>
                    <FaCalendar className="me-2" />
                    Fecha fin
                  </label>
                  <Form.Control
                    type="date"
                    value={dateSearch.endDate}
                    onChange={(e) => setDateSearch({...dateSearch, endDate: e.target.value})}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(74, 78, 107, 0.3)',
                      color: '#ffffff',
                      borderRadius: '8px',
                      padding: '0.75rem'
                    }}
                  />
                </div>
              </Col>
              
              <Col md={6}>
                <div className="d-flex gap-2">
                  <Button
                    variant="primary"
                    onClick={searchLoansByDate}
                    disabled={searchingDates}
                    className="d-flex align-items-center justify-content-center flex-grow-1"
                    style={{
                      background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.75rem',
                      fontWeight: '500'
                    }}
                  >
                    {searchingDates ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Buscando...
                      </>
                    ) : (
                      <>
                        <FaSearch className="me-2" />
                        Buscar Préstamos
                      </>
                    )}
                  </Button>
                  
                  {dateSearchResults.length > 0 && (
                    <Button
                      variant="outline-light"
                      onClick={downloadCSV}
                      className="d-flex align-items-center justify-content-center"
                      style={{
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        color: 'rgba(255, 255, 255, 0.8)'
                      }}
                    >
                      <FaDownload className="me-2" />
                      Exportar
                    </Button>
                  )}
                </div>
              </Col>
            </Row>

            {/* Mensaje de error */}
            {dateSearchError && (
              <Alert variant="danger" className="mt-3 border-0" style={{
                backgroundColor: 'rgba(220, 53, 69, 0.15)',
                border: '1px solid rgba(220, 53, 69, 0.3)',
                color: '#ffffff',
                borderRadius: '8px',
                padding: '0.75rem 1rem'
              }}>
                <FaFilter className="me-2" />
                {dateSearchError}
              </Alert>
            )}

            {/* Resultados de búsqueda - NUEVA INTERFAZ */}
            {dateSearchResults.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="mt-4"
              >
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div className="d-flex align-items-center">
                    <div className="me-3 p-2 rounded-3" style={{
                      backgroundColor: 'rgba(93, 99, 153, 0.2)',
                      border: '1px solid rgba(93, 99, 153, 0.3)'
                    }}>
                      <FaEye style={{ color: '#5d6399', fontSize: '1.2rem' }} />
                    </div>
                    <div>
                      <h6 className="mb-0" style={{ 
                        color: '#ffffff',
                        fontWeight: '600',
                        fontSize: '1.1rem'
                      }}>
                        {dateSearchResults.length} préstamos encontrados
                      </h6>
                      <small style={{ 
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.85rem'
                      }}>
                        Entre {dateSearch.startDate} y {dateSearch.endDate}
                      </small>
                    </div>
                  </div>
                  
                  <div className="d-flex gap-2">
                    <Badge className="px-3 py-2" style={{
                      backgroundColor: 'rgba(93, 99, 153, 0.2)',
                      color: '#e2e3ff',
                      border: '1px solid rgba(93, 99, 153, 0.3)',
                      fontSize: '0.85rem',
                      borderRadius: '20px'
                    }}>
                      <FaCalendar className="me-2" />
                      {dateSearch.startDate} → {dateSearch.endDate}
                    </Badge>
                    
                    <Button
                      variant="outline-light"
                      onClick={downloadCSV}
                      className="d-flex align-items-center justify-content-center"
                      style={{
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        borderRadius: '8px',
                        padding: '0.5rem 1rem',
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '0.85rem'
                      }}
                    >
                      <FaDownload className="me-2" />
                      CSV
                    </Button>
                  </div>
                </div>

                {/* Grid de tarjetas en lugar de tabla */}
                <Row className="g-3">
                  {dateSearchResults.map((loan, index) => (
                    <Col md={6} lg={4} key={loan.id}>
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Card className="border-0 h-100" style={{
                          backgroundColor: 'rgba(20, 21, 25, 0.7)',
                          border: '1px solid rgba(74, 78, 107, 0.3)',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-3px)';
                          e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.3)';
                          e.currentTarget.style.borderColor = 'rgba(93, 99, 153, 0.5)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                          e.currentTarget.style.borderColor = 'rgba(74, 78, 107, 0.3)';
                        }}
                        >
                          <Card.Body className="p-3">
                            {/* Encabezado con ID y estado */}
                            <div className="d-flex justify-content-between align-items-start mb-3">
                              <Badge 
                                style={{
                                  backgroundColor: 'rgba(93, 99, 153, 0.2)',
                                  color: '#e2e3ff',
                                  border: '1px solid rgba(93, 99, 153, 0.3)',
                                  fontSize: '0.8rem',
                                  padding: '0.3rem 0.7rem',
                                  borderRadius: '20px',
                                  fontWeight: '500'
                                }}
                              >
                                #{loan.id}
                              </Badge>
                              
                              <Badge 
                                style={{
                                  backgroundColor: loan.estado === 'prestado' 
                                    ? 'rgba(255, 107, 107, 0.15)' 
                                    : loan.estado === 'devuelto'
                                    ? 'rgba(40, 167, 69, 0.15)'
                                    : 'rgba(255, 193, 7, 0.15)',
                                  color: loan.estado === 'prestado' 
                                    ? '#ff6b6b' 
                                    : loan.estado === 'devuelto'
                                    ? '#28a745'
                                    : '#ffc107',
                                  padding: '0.3rem 0.7rem',
                                  borderRadius: '20px',
                                  fontSize: '0.75rem',
                                  fontWeight: '500',
                                  border: loan.estado === 'prestado' 
                                    ? '1px solid rgba(255, 107, 107, 0.3)' 
                                    : loan.estado === 'devuelto'
                                    ? '1px solid rgba(40, 167, 69, 0.3)'
                                    : '1px solid rgba(255, 193, 7, 0.3)'
                                }}
                              >
                                {loan.estado}
                              </Badge>
                            </div>

                            {/* Fechas */}
                            <div className="mb-3" style={{
                              backgroundColor: 'rgba(255, 255, 255, 0.05)',
                              borderRadius: '8px',
                              padding: '0.75rem'
                            }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <div>
                                  <small className="d-block" style={{ 
                                    color: 'rgba(255, 255, 255, 0.6)',
                                    fontSize: '0.75rem',
                                    marginBottom: '0.25rem'
                                  }}>
                                    Préstamo
                                  </small>
                                  <span style={{ 
                                    color: '#ffffff',
                                    fontSize: '0.9rem',
                                    fontWeight: '500'
                                  }}>
                                    {loan.fecha_prestamo}
                                  </span>
                                </div>
                                <div className="text-end">
                                  <small className="d-block" style={{ 
                                    color: 'rgba(255, 255, 255, 0.6)',
                                    fontSize: '0.75rem',
                                    marginBottom: '0.25rem'
                                  }}>
                                    Entrega
                                  </small>
                                  <span style={{ 
                                    color: '#ffffff',
                                    fontSize: '0.9rem',
                                    fontWeight: '500'
                                  }}>
                                    {loan.fecha_entrega}
                                  </span>
                                </div>
                              </div>
                              
                              {loan.fecha_devolucion !== "Pendiente" && (
                                <div className="mt-2 pt-2 border-top" style={{ 
                                  borderColor: 'rgba(255, 255, 255, 0.1)' 
                                }}>
                                  <small className="d-block" style={{ 
                                    color: 'rgba(255, 255, 255, 0.6)',
                                    fontSize: '0.75rem',
                                    marginBottom: '0.25rem'
                                  }}>
                                    Devolución
                                  </small>
                                  <span style={{ 
                                    color: '#28a745',
                                    fontSize: '0.9rem',
                                    fontWeight: '500'
                                  }}>
                                    {loan.fecha_devolucion}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Información del alumno y libro */}
                            <div>
                              <div className="mb-2">
                                <small className="d-flex align-items-center" style={{ 
                                  color: 'rgba(255, 255, 255, 0.6)',
                                  fontSize: '0.75rem',
                                  marginBottom: '0.25rem'
                                }}>
                                  <FaUser className="me-1" style={{ fontSize: '0.7rem' }} />
                                  Alumno
                                </small>
                                <span style={{ 
                                  color: '#ffffff',
                                  fontSize: '0.9rem',
                                  fontWeight: '500',
                                  display: 'block',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {loan.alumno}
                                </span>
                              </div>
                              
                              <div>
                                <small className="d-flex align-items-center" style={{ 
                                  color: 'rgba(255, 255, 255, 0.6)',
                                  fontSize: '0.75rem',
                                  marginBottom: '0.25rem'
                                }}>
                                  <FaBookOpen className="me-1" style={{ fontSize: '0.7rem' }} />
                                  Libro
                                </small>
                                <span style={{ 
                                  color: '#ffffff',
                                  fontSize: '0.9rem',
                                  fontWeight: '500',
                                  display: 'block',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {loan.libro}
                                </span>
                              </div>
                            </div>
                          </Card.Body>
                        </Card>
                      </motion.div>
                    </Col>
                  ))}
                </Row>

                {/* Resumen al final */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="mt-4"
                >
                  <div className="d-flex justify-content-between align-items-center p-3 rounded-3" style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(74, 78, 107, 0.2)'
                  }}>
                    <div>
                      <small className="d-block" style={{ 
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.85rem'
                      }}>
                        Resumen del período
                      </small>
                      <div className="d-flex gap-3 mt-1">
                        <div>
                          <span style={{ 
                            color: '#ffffff',
                            fontSize: '0.9rem',
                            fontWeight: '500'
                          }}>
                            {dateSearchResults.filter(l => l.estado === 'prestado').length}
                          </span>
                          <small className="ms-1" style={{ 
                            color: 'rgba(255, 255, 255, 0.6)',
                            fontSize: '0.8rem'
                          }}>
                            activos
                          </small>
                        </div>
                        <div>
                          <span style={{ 
                            color: '#ffffff',
                            fontSize: '0.9rem',
                            fontWeight: '500'
                          }}>
                            {dateSearchResults.filter(l => l.estado === 'devuelto').length}
                          </span>
                          <small className="ms-1" style={{ 
                            color: 'rgba(255, 255, 255, 0.6)',
                            fontSize: '0.8rem'
                          }}>
                            devueltos
                          </small>
                        </div>
                      </div>
                    </div>
                    
                    <Button
                      variant="outline-light"
                      onClick={downloadCSV}
                      size="sm"
                      className="d-flex align-items-center"
                      style={{
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        borderRadius: '6px',
                        padding: '0.25rem 0.75rem',
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: '0.8rem'
                      }}
                    >
                      <FaFileExport className="me-1" />
                      Exportar todos
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* Estado vacío */}
            {dateSearchResults.length === 0 && dateSearch.startDate && dateSearch.endDate && !searchingDates && !dateSearchError && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-4"
              >
                <FaCalendar style={{ fontSize: '3rem', color: 'rgba(255, 255, 255, 0.2)', marginBottom: '1rem' }} />
                <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                  No se encontraron préstamos en el rango de fechas seleccionado
                </p>
              </motion.div>
            )}
          </Card.Body>
        </Card>
      </motion.div>

      {/* Resumen y análisis (original) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="mt-5"
      >
        <Card className="border-0" style={{
          backgroundColor: 'rgba(20, 21, 25, 0.7)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '16px'
        }}>
          <Card.Body className="p-4">
            <h5 className="mb-3 d-flex align-items-center" style={{ 
              color: '#ffffff',
              fontWeight: '600'
            }}>
              <FaChartLine className="me-2" />
              Análisis de Actividad
            </h5>
            
            <Row className="g-4">
              <Col md={6}>
                <div className="p-3 rounded-3" style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(74, 78, 107, 0.2)',
                  borderRadius: '12px'
                }}>
                  <h6 style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    📊 Densidad de Préstamos
                  </h6>
                  <div className="d-flex align-items-center">
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-center mb-1">
                        <div style={{ 
                          flexGrow: 1, 
                          height: '8px', 
                          backgroundColor: 'rgba(74, 78, 107, 0.3)',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}>
                          <div 
                            style={{ 
                              width: `${Math.min((timeframeStats.daily / 20) * 100, 100)}%`, 
                              height: '100%', 
                              background: 'linear-gradient(90deg, #ff6b6b, #ff8787)',
                              borderRadius: '4px'
                            }} 
                          />
                        </div>
                        <span className="ms-2" style={{ 
                          color: '#ffffff',
                          fontSize: '0.85rem',
                          minWidth: '40px'
                        }}>
                          {timeframeStats.daily}/día
                        </span>
                      </div>
                      
                      <div className="d-flex align-items-center mb-1">
                        <div style={{ 
                          flexGrow: 1, 
                          height: '8px', 
                          backgroundColor: 'rgba(74, 78, 107, 0.3)',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}>
                          <div 
                            style={{ 
                              width: `${Math.min((timeframeStats.weekly / 100) * 100, 100)}%`, 
                              height: '100%', 
                              background: 'linear-gradient(90deg, #ffc107, #ffd54f)',
                              borderRadius: '4px'
                            }} 
                          />
                        </div>
                        <span className="ms-2" style={{ 
                          color: '#ffffff',
                          fontSize: '0.85rem',
                          minWidth: '40px'
                        }}>
                          {timeframeStats.weekly}/semana
                        </span>
                      </div>
                      
                      <div className="d-flex align-items-center">
                        <div style={{ 
                          flexGrow: 1, 
                          height: '8px', 
                          backgroundColor: 'rgba(74, 78, 107, 0.3)',
                          borderRadius: '4px',
                          overflow: 'hidden'
                        }}>
                          <div 
                            style={{ 
                              width: `${Math.min((timeframeStats.monthly / 400) * 100, 100)}%`, 
                              height: '100%', 
                              background: 'linear-gradient(90deg, #28a745, #20c997)',
                              borderRadius: '4px'
                            }} 
                          />
                        </div>
                        <span className="ms-2" style={{ 
                          color: '#ffffff',
                          fontSize: '0.85rem',
                          minWidth: '40px'
                        }}>
                          {timeframeStats.monthly}/mes
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Col>
              
              <Col md={6}>
                <div className="p-3 rounded-3" style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(74, 78, 107, 0.2)',
                  borderRadius: '12px'
                }}>
                  <h6 style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    📈 Insights
                  </h6>
                  <ul className="mb-0" style={{ 
                    paddingLeft: '1.2rem',
                    color: 'rgba(255, 255, 255, 0.7)',
                    fontSize: '0.9rem'
                  }}>
                    <li className="mb-2">
                      <span style={{ color: '#ffffff', fontWeight: '500' }}>Promedio diario:</span> {(timeframeStats.monthly / 30).toFixed(1)} préstamos
                    </li>
                    <li className="mb-2">
                      <span style={{ color: '#ffffff', fontWeight: '500' }}>Tasa de crecimiento:</span> {timeframeStats.trend > 0 ? '+' : ''}{timeframeStats.trend}%
                    </li>
                    <li className="mb-0">
                      <span style={{ color: '#ffffff', fontWeight: '500' }}>Ratio usuario/préstamo:</span> {stats.totalUsers ? (stats.totalLoans / stats.totalUsers).toFixed(2) : '0.00'}
                    </li>
                  </ul>
                </div>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      </motion.div>

      {/* Botón para actualizar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-4 text-center"
      >
        <button
          onClick={fetchStats}
          className="btn btn-outline-light"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '8px',
            padding: '0.5rem 2rem',
            color: 'rgba(255, 255, 255, 0.8)',
            fontSize: '0.9rem'
          }}
        >
          <FaChartLine className="me-2" />
          Actualizar estadísticas
        </button>
      </motion.div>
    </Container>
  );
}