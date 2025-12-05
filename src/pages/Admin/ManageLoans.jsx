import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { Container, Form, Button, Alert, Spinner, InputGroup } from "react-bootstrap";
import { FaSearch, FaUser, FaBook } from "react-icons/fa";
import { motion } from "framer-motion";

export default function AddLoan() {
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedBook, setSelectedBook] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [showBookDropdown, setShowBookDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [searching, setSearching] = useState(false);

  // 🔹 Cargar alumnos y libros
  useEffect(() => {
    const fetchData = async () => {
      try {
        setSearching(true);
        const [{ data: studentData, error: studentError }, { data: bookData, error: bookError }] = await Promise.all([
          supabase.schema("users").from("profiles").select("id, first_name, last_name"),
          supabase.from("books").select("book_id, title, author:author_id(name)"),
        ]);

        if (studentError) throw studentError;
        if (bookError) throw bookError;

        setStudents(studentData || []);
        setFilteredStudents(studentData || []);
        setBooks(bookData || []);
        setFilteredBooks(bookData || []);
      } catch (error) {
        console.error("❌ Error cargando datos:", error);
        setMessage({ type: "danger", text: "Error cargando datos de alumnos o libros." });
      } finally {
        setSearching(false);
      }
    };
    fetchData();
  }, []);

  // 🔹 Filtrar estudiantes al buscar
  useEffect(() => {
    if (studentSearch.trim()) {
      const filtered = students.filter(student =>
        student.first_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        student.last_name?.toLowerCase().includes(studentSearch.toLowerCase()) ||
        student.id.toLowerCase().includes(studentSearch.toLowerCase())
      );
      setFilteredStudents(filtered);
    } else {
      setFilteredStudents(students);
    }
  }, [studentSearch, students]);

  // 🔹 Filtrar libros al buscar
  useEffect(() => {
    if (bookSearch.trim()) {
      const filtered = books.filter(book =>
        book.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
        book.author?.name?.toLowerCase().includes(bookSearch.toLowerCase()) ||
        book.book_id.toString().includes(bookSearch)
      );
      setFilteredBooks(filtered);
    } else {
      setFilteredBooks(books);
    }
  }, [bookSearch, books]);

  // 🔹 Manejar envío del formulario
const handleSubmit = async (e) => {
  e.preventDefault();
  setMessage(null);
  setLoading(true);

  try {
    // Obtener usuario autenticado (bibliotecario)
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("No se pudo obtener usuario autenticado.");

    // Validar que el libro tenga stock disponible
    const { data: stockData, error: stockCheckError } = await supabase
      .from("stock")
      .select("quantity, books(title)")
      .eq("book_id", selectedBook)
      .single();

    if (stockCheckError) throw stockCheckError;
    
    if (stockData.quantity <= 0) {
      throw new Error(`El libro "${stockData.books?.title || 'seleccionado'}" no tiene ejemplares disponibles. Stock actual: ${stockData.quantity}`);
    }

    // 1️⃣ Insertar en operations.loans y obtener el ID generado
    const { data: loanData, error: loanError } = await supabase
      .schema("operations")
      .from("loans")
      .insert([
        {
          user_id: selectedStudent,
          book_id: selectedBook,
        },
      ])
      .select("loan_id") // devuelve el ID del nuevo préstamo
      .single();

    if (loanError) throw loanError;
    const loanId = loanData.loan_id;

    // 2️⃣ Calcular fechas
    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + 14);

    // 3️⃣ Insertar en operations.loans_log
    const { error: logError } = await supabase
      .schema("operations")
      .from("loans_log")
      .insert([
        {
          loan_id: loanId,
          approved_by: user.id,
          loan_date: today.toISOString().split("T")[0],
          due_date: dueDate.toISOString().split("T")[0],
          status: "prestado",
        },
      ]);

    if (logError) throw logError;

    // 4️⃣ El trigger trg_update_stock se ejecutará automáticamente para actualizar el stock
    
    // 5️⃣ Verificar stock actualizado después del préstamo
    const { data: updatedStock } = await supabase
      .from("stock")
      .select("quantity, books(title)")
      .eq("book_id", selectedBook)
      .single();

    // 6️⃣ Mostrar éxito con información detallada
    setMessage({ 
      type: "success", 
      text: `✅ Préstamo #${loanId} registrado con éxito. 
             • Libro: ${stockData.books?.title || 'N/A'}
             • Vencimiento: ${dueDate.toLocaleDateString('es-ES')}
             • Stock restante: ${updatedStock?.quantity || 0} ejemplares` 
    });

    // 7️⃣ Limpiar formulario
    setSelectedStudent("");
    setSelectedBook("");
    setStudentSearch("");
    setBookSearch("");
    
  } catch (err) {
    console.error("❌ Error al registrar préstamo:", err);
    setMessage({ 
      type: "danger", 
      text: `Error al registrar préstamo: ${err.message}` 
    });
  } finally {
    setLoading(false);
  }
};

  // 🔹 Obtener nombre del alumno seleccionado
  const getSelectedStudentName = () => {
    const student = students.find(s => s.id === selectedStudent);
    return student ? `${student.first_name} ${student.last_name || ''}`.trim() : "";
  };

  // 🔹 Obtener título del libro seleccionado
  const getSelectedBookTitle = () => {
    const book = books.find(b => b.book_id === selectedBook);
    return book ? book.title : "";
  };

  return (
    <Container className="py-5" style={{ paddingTop: "80px" }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-5">
          <h1 style={{ 
            color: '#e0e0ff',
            fontSize: '2.5rem',
            fontWeight: '700',
            background: 'linear-gradient(90deg, #e0e0ff 0%, #a0a0ff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            📚 Registrar Nuevo Préstamo
          </h1>
          <p style={{ color: '#a0a0d0', fontSize: '1.1rem' }}>
            Selecciona un alumno y un libro para registrar el préstamo
          </p>
        </div>

        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Alert 
              variant={message.type} 
              className="border-0 shadow-sm mb-4"
              style={{
                background: message.type === 'success' 
                  ? 'rgba(25, 135, 84, 0.15)' 
                  : 'rgba(220, 53, 69, 0.15)',
                border: '1px solid',
                borderColor: message.type === 'success'
                  ? 'rgba(25, 135, 84, 0.3)'
                  : 'rgba(220, 53, 69, 0.3)',
                color: '#ffffff',
                borderRadius: '12px',
                backdropFilter: 'blur(10px)'
              }}
            >
              {message.text}
            </Alert>
          </motion.div>
        )}

        <motion.div
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3 }}
        >
          <div className="p-5 rounded-4 shadow-lg" style={{
            background: 'rgba(20, 21, 25, 0.85)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '20px'
          }}>
            <Form onSubmit={handleSubmit}>
              {/* Buscador de Alumno */}
              <Form.Group className="mb-4">
                <Form.Label className="d-flex align-items-center mb-3" style={{ color: '#e0e0ff', fontWeight: '600' }}>
                  <FaUser className="me-2" style={{ color: '#5d6399' }} />
                  Seleccionar Alumno
                </Form.Label>
                
                <div className="position-relative">
                  <InputGroup>
                    <InputGroup.Text style={{
                      background: 'rgba(30, 31, 38, 0.9)',
                      border: '1px solid rgba(74, 78, 107, 0.5)',
                      borderRight: 'none',
                      color: '#a0a0d0',
                      borderTopLeftRadius: '10px',
                      borderBottomLeftRadius: '10px'
                    }}>
                      <FaSearch />
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Buscar alumno por nombre, apellido o ID..."
                      value={studentSearch}
                      onChange={(e) => {
                        setStudentSearch(e.target.value);
                        setShowStudentDropdown(true);
                      }}
                      onFocus={() => setShowStudentDropdown(true)}
                      style={{
                        background: 'rgba(30, 31, 38, 0.9)',
                        border: '1px solid rgba(74, 78, 107, 0.5)',
                        borderLeft: 'none',
                        color: '#e0e0ff',
                        borderTopRightRadius: '10px',
                        borderBottomRightRadius: '10px'
                      }}
                    />
                  </InputGroup>

                  {/* Dropdown de estudiantes */}
                  {showStudentDropdown && filteredStudents.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="position-absolute w-100 mt-1 rounded-3 shadow-lg"
                      style={{
                        background: 'rgba(20, 21, 25, 0.95)',
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(74, 78, 107, 0.5)',
                        zIndex: 1000,
                        maxHeight: '300px',
                        overflowY: 'auto'
                      }}
                    >
                      {filteredStudents.map((student) => (
                        <div
                          key={student.id}
                          className="px-3 py-2 cursor-pointer"
                          style={{
                            borderBottom: '1px solid rgba(74, 78, 107, 0.2)',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s ease',
                            color: '#e0e0ff'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(74, 78, 107, 0.3)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          onClick={() => {
                            setSelectedStudent(student.id);
                            setStudentSearch(`${student.first_name} ${student.last_name || ''}`);
                            setShowStudentDropdown(false);
                          }}
                        >
                          <div className="d-flex align-items-center">
                            <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{
                              width: '36px',
                              height: '36px',
                              background: 'rgba(74, 78, 107, 0.3)',
                              color: '#e0e0ff',
                              fontWeight: '600',
                              fontSize: '0.9rem'
                            }}>
                              {student.first_name.charAt(0)}{student.last_name?.charAt(0) || ''}
                            </div>
                            <div>
                              <div className="fw-medium">
                                {student.first_name} {student.last_name || ''}
                              </div>
                              <small style={{ color: '#a0a0d0', fontSize: '0.8rem' }}>
                                ID: {student.id.substring(0, 8)}...
                              </small>
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </div>

                {/* Alumno seleccionado */}
                {selectedStudent && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-3 p-3 rounded-3"
                    style={{
                      background: 'rgba(74, 78, 107, 0.2)',
                      border: '1px solid rgba(74, 78, 107, 0.3)'
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center">
                        <FaUser className="me-2" style={{ color: '#5d6399' }} />
                        <div>
                          <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                            {getSelectedStudentName()}
                          </div>
                          <small style={{ color: '#a0a0d0', fontSize: '0.85rem' }}>
                            Alumno seleccionado
                          </small>
                        </div>
                      </div>
                      <Button
                        variant="outline-light"
                        size="sm"
                        onClick={() => {
                          setSelectedStudent("");
                          setStudentSearch("");
                        }}
                        style={{
                          borderColor: 'rgba(74, 78, 107, 0.5)',
                          color: '#a0a0d0',
                          borderRadius: '8px',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        Cambiar
                      </Button>
                    </div>
                  </motion.div>
                )}
              </Form.Group>

              {/* Buscador de Libro */}
              <Form.Group className="mb-4">
                <Form.Label className="d-flex align-items-center mb-3" style={{ color: '#e0e0ff', fontWeight: '600' }}>
                  <FaBook className="me-2" style={{ color: '#5d6399' }} />
                  Seleccionar Libro
                </Form.Label>
                
                <div className="position-relative">
                  <InputGroup>
                    <InputGroup.Text style={{
                      background: 'rgba(30, 31, 38, 0.9)',
                      border: '1px solid rgba(74, 78, 107, 0.5)',
                      borderRight: 'none',
                      color: '#a0a0d0',
                      borderTopLeftRadius: '10px',
                      borderBottomLeftRadius: '10px'
                    }}>
                      <FaSearch />
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Buscar libro por título, autor o ID..."
                      value={bookSearch}
                      onChange={(e) => {
                        setBookSearch(e.target.value);
                        setShowBookDropdown(true);
                      }}
                      onFocus={() => setShowBookDropdown(true)}
                      style={{
                        background: 'rgba(30, 31, 38, 0.9)',
                        border: '1px solid rgba(74, 78, 107, 0.5)',
                        borderLeft: 'none',
                        color: '#e0e0ff',
                        borderTopRightRadius: '10px',
                        borderBottomRightRadius: '10px'
                      }}
                    />
                  </InputGroup>

                  {/* Dropdown de libros */}
                  {showBookDropdown && filteredBooks.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="position-absolute w-100 mt-1 rounded-3 shadow-lg"
                      style={{
                        background: 'rgba(20, 21, 25, 0.95)',
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(74, 78, 107, 0.5)',
                        zIndex: 999,
                        maxHeight: '300px',
                        overflowY: 'auto'
                      }}
                    >
                      {filteredBooks.map((book) => (
                        <div
                          key={book.book_id}
                          className="px-3 py-2 cursor-pointer"
                          style={{
                            borderBottom: '1px solid rgba(74, 78, 107, 0.2)',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s ease',
                            color: '#e0e0ff'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(74, 78, 107, 0.3)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          onClick={() => {
                            setSelectedBook(book.book_id);
                            setBookSearch(book.title);
                            setShowBookDropdown(false);
                          }}
                        >
                          <div className="d-flex align-items-center">
                            <div className="me-3" style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: 'rgba(74, 78, 107, 0.3)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#5d6399'
                            }}>
                              <FaBook size={16} />
                            </div>
                            <div>
                              <div className="fw-medium">
                                {book.title}
                              </div>
                              {book.author?.name && (
                                <small style={{ color: '#a0a0d0', fontSize: '0.8rem' }}>
                                  Autor: {book.author.name}
                                </small>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </div>

                {/* Libro seleccionado */}
                {selectedBook && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-3 p-3 rounded-3"
                    style={{
                      background: 'rgba(74, 78, 107, 0.2)',
                      border: '1px solid rgba(74, 78, 107, 0.3)'
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center">
                        <FaBook className="me-2" style={{ color: '#5d6399' }} />
                        <div>
                          <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                            {getSelectedBookTitle()}
                          </div>
                          <small style={{ color: '#a0a0d0', fontSize: '0.85rem' }}>
                            Libro seleccionado
                          </small>
                        </div>
                      </div>
                      <Button
                        variant="outline-light"
                        size="sm"
                        onClick={() => {
                          setSelectedBook("");
                          setBookSearch("");
                        }}
                        style={{
                          borderColor: 'rgba(74, 78, 107, 0.5)',
                          color: '#a0a0d0',
                          borderRadius: '8px',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        Cambiar
                      </Button>
                    </div>
                  </motion.div>
                )}
              </Form.Group>

              {/* Información del préstamo */}
              <div className="mb-4 p-4 rounded-3" style={{
                background: 'rgba(93, 99, 153, 0.1)',
                border: '1px solid rgba(93, 99, 153, 0.3)',
                color: '#e0e0ff'
              }}>
                <h6 className="mb-3" style={{ color: '#a0a0d0' }}>
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Préstamo
                </h6>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <small style={{ color: '#a0a0d0' }}>Fecha de préstamo:</small>
                    <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                      {new Date().toLocaleDateString('es-ES', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <small style={{ color: '#a0a0d0' }}>Fecha de vencimiento:</small>
                    <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                      {new Date(new Date().setDate(new Date().getDate() + 14)).toLocaleDateString('es-ES', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </div>
                  </div>
                  <div className="col-12 mt-2">
                    <small style={{ color: '#a0a0d0' }}>Período:</small>
                    <div style={{ color: '#e0e0ff', fontWeight: '500' }}>
                      14 días
                    </div>
                  </div>
                </div>
              </div>

              {/* Botón de envío */}
              <div className="text-center mt-4">
                <Button
                  type="submit"
                  disabled={loading || !selectedStudent || !selectedBook}
                  className="px-5 py-3 rounded-3 fw-semibold"
                  style={{
                    background: !selectedStudent || !selectedBook 
                      ? 'rgba(108, 117, 125, 0.3)' 
                      : 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '1.1rem',
                    minWidth: '200px',
                    transition: 'all 0.3s ease',
                    cursor: loading || !selectedStudent || !selectedBook ? 'not-allowed' : 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedStudent && selectedBook && !loading) {
                      e.target.style.transform = 'translateY(-2px)';
                      e.target.style.boxShadow = '0 8px 25px rgba(220, 53, 69, 0.3)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedStudent && selectedBook && !loading) {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = 'none';
                    }
                  }}
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Registrando...
                    </>
                  ) : (
                    '📝 Registrar Préstamo'
                  )}
                </Button>
                
                <p className="mt-3 mb-0" style={{ color: '#a0a0d0', fontSize: '0.9rem' }}>
                  {!selectedStudent || !selectedBook ? 
                    'Selecciona un alumno y un libro para habilitar el registro' : 
                    'Revisa la información antes de registrar el préstamo'}
                </p>
              </div>
            </Form>
          </div>
        </motion.div>
      </motion.div>
    </Container>
  );
}