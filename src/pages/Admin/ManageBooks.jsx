import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { Container, Row, Col, Spinner, Form, Button, Card, Badge } from "react-bootstrap";
import { motion } from "framer-motion";
import BookCard from "../../components/BookCard";
import BookEditor from "./BookEditor";
import TagSelector from "../../components/TagSelector";
import SearchableSelect from "../../components/SearchableSelect";
import { FaFilter, FaTimes, FaArrowLeft, FaArrowRight } from "react-icons/fa";

export default function BookManagement() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);

  const [categories, setCategories] = useState([]);
  const [editingBook, setEditingBook] = useState(null);

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;
  const totalPages = Math.ceil(books.length / pageSize);
  const paginatedBooks = books.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Cargar categorías
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase
          .from("category")
          .select("category_id, name")
          .order("name");

        if (error) throw error;
        setCategories(data || []);
      } catch (err) {
        console.error("Error cargando categorías:", err);
      }
    };

    fetchCategories();
  }, []);

  // Búsqueda inicial
  useEffect(() => {
    searchBooks();
  }, []);

  const searchBooks = async () => {
    setLoading(true);
    setCurrentPage(1);

    try {
      const { data, error } = await supabase.rpc("search_books", {
        query,
        category_filter: selectedCategory?.id || null,
        tags_filter: selectedTags.length > 0 ? selectedTags.map(t => t.id) : null,
      });

      if (error) throw error;
      setBooks(data || []);
    } catch (err) {
      console.error("Error buscando libros:", err);
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setSelectedTags([]);
    setQuery("");
  };

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // si hay un libro seleccionado para editar, mostramos BookEditor
  if (editingBook) {
    return (
      <div className="p-3" style={{ minHeight: "100dvh" }}>
        <Button 
          variant="secondary" 
          className="mb-3" 
          onClick={() => setEditingBook(null)}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            color: '#ffffff'
          }}
        >
          ← Volver a la lista
        </Button>
        <BookEditor 
  book={editingBook} 
  onSaved={() => { 
    setEditingBook(null); 
    searchBooks(); 
  }}
  onDeleted={() => {
    setEditingBook(null);
    searchBooks();
  }}
/>
      </div>
    );
  }

  // vista normal de lista de libros
  return (
    <div className="p-3" style={{ minHeight: "100dvh" }}>
      <Container fluid>
        <Row className="g-4">
          {/* Sidebar de filtros */}
          <Col md={3}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border-0 shadow-lg h-100" style={{
                backgroundColor: 'rgba(20, 21, 25, 0.7)',
                border: '1px solid rgba(74, 78, 107, 0.3)',
                borderRadius: '16px'
              }}>
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center mb-4">
                    <div className="me-2 p-2 rounded-3" style={{
                      backgroundColor: 'rgba(93, 99, 153, 0.2)',
                      border: '1px solid rgba(93, 99, 153, 0.3)'
                    }}>
                      <FaFilter style={{ color: '#5d6399', fontSize: '1.2rem' }} />
                    </div>
                    <h5 className="mb-0" style={{ color: '#ffffff', fontWeight: '600' }}>
                      Filtros de Búsqueda
                    </h5>
                  </div>

                  {/* Barra de búsqueda */}
                  <div className="mb-4">
                    <label className="form-label mb-2" style={{ 
                      color: '#ffffff', 
                      fontWeight: '500',
                      display: 'block'
                    }}>
                      Término de búsqueda
                    </label>
                    <Form.Control
                      type="text"
                      placeholder="Buscar libros..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && searchBooks()}
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: '#ffffff',
                        borderRadius: '8px',
                        padding: '0.75rem'
                      }}
                    />
                  </div>

                  {/* Filtro por categoría */}
                  <div className="mb-4">
                    <label className="form-label mb-2" style={{ 
                      color: '#ffffff', 
                      fontWeight: '500',
                      display: 'block'
                    }}>
                      Categoría
                    </label>
                    <SearchableSelect
                      table="category"
                      idField="category_id"
                      textField="name"
                      value={selectedCategory}
                      onChange={setSelectedCategory}
                      placeholder="Todas las categorías..."
                      inputStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: '#ffffff'
                      }}
                    />
                    
                    {/* Badge de categoría seleccionada */}
                    {selectedCategory && (
                      <div className="mt-2 d-flex align-items-center">
                        <Badge 
                          bg="secondary"
                          className="px-3 py-1 d-flex align-items-center"
                          style={{
                            backgroundColor: 'rgba(93, 99, 153, 0.3)',
                            color: '#e2e3ff',
                            border: '1px solid rgba(93, 99, 153, 0.4)',
                            borderRadius: '20px'
                          }}
                        >
                          {selectedCategory.text}
                          <FaTimes 
                            className="ms-2 cursor-pointer" 
                            onClick={() => setSelectedCategory(null)}
                            style={{ fontSize: '0.8rem', opacity: 0.7, cursor: 'pointer' }}
                          />
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Filtro por etiquetas */}
                  <div className="mb-4">
                    <TagSelector
                      selectedTags={selectedTags}
                      setSelectedTags={setSelectedTags}
                    />
                  </div>

                  {/* Botones de acción */}
                  <div className="d-grid gap-2 mt-4">
                    <Button
                      variant="primary"
                      onClick={searchBooks}
                      disabled={loading}
                      style={{
                        background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '0.75rem',
                        fontWeight: '500'
                      }}
                    >
                      {loading ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          Aplicando...
                        </>
                      ) : (
                        'Aplicar Filtros'
                      )}
                    </Button>
                    
                    <Button
                      variant="outline-light"
                      onClick={clearFilters}
                      style={{
                        border: '1px solid rgba(74, 78, 107, 0.4)',
                        borderRadius: '10px',
                        padding: '0.75rem',
                        color: 'rgba(255, 255, 255, 0.8)'
                      }}
                    >
                      <FaTimes className="me-2" />
                      Limpiar Filtros
                    </Button>
                  </div>

                  {/* Resumen de resultados */}
                  <div className="mt-4 pt-3 border-top" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}>
                    <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                      Resultados encontrados:
                    </small>
                    <h4 className="mb-0 mt-1" style={{ color: '#ffffff' }}>
                      {books.length} libros
                    </h4>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>
          </Col>

          {/* Main */}
          <Col md={9}>
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <main className="mt-4">
                {loading ? (
                  <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
                    <p className="mt-3" style={{ color: '#ffffff' }}>Buscando libros...</p>
                  </div>
                ) : books.length === 0 ? (
                  <div className="text-center py-5">
                    <div className="py-4">
                      <FaFilter style={{ fontSize: '4rem', color: 'rgba(255, 255, 255, 0.2)' }} />
                    </div>
                    <h4 className="text-light mb-3">No se encontraron libros</h4>
                    <p className="mb-4" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                      {query || selectedCategory || selectedTags.length > 0 
                        ? 'Intenta con otros términos de búsqueda o ajusta los filtros'
                        : 'Comienza a buscar libros usando la barra de búsqueda'
                      }
                    </p>
                    <Button
                      variant="outline-light"
                      onClick={clearFilters}
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        color: '#ffffff'
                      }}
                    >
                      Limpiar búsqueda
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Grid de libros */}
                    <Row xs={1} sm={2} md={3} lg={4} className="g-4">
                      {paginatedBooks.map((book) => (
                        <Col key={book.slug}>
                          {/* Al click, se abre BookEditor */}
                          <BookCard 
                            book={book} 
                            onClick={() => setEditingBook(book)} 
                          />
                        </Col>
                      ))}
                    </Row>

                    {/* Paginación */}
                    {totalPages > 1 && (
                      <div className="d-flex justify-content-center align-items-center mt-5">
                        <nav>
                          <ul className="pagination mb-0">
                            <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                              <button
                                className="page-link"
                                onClick={() => goToPage(currentPage - 1)}
                                style={{
                                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                                  border: '1px solid rgba(74, 78, 107, 0.3)',
                                  color: '#ffffff',
                                  margin: '0 4px',
                                  borderRadius: '8px'
                                }}
                              >
                                <FaArrowLeft />
                              </button>
                            </li>
                            
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              let pageNum;
                              if (totalPages <= 5) {
                                pageNum = i + 1;
                              } else if (currentPage <= 3) {
                                pageNum = i + 1;
                              } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                              } else {
                                pageNum = currentPage - 2 + i;
                              }
                              
                              return (
                                <li key={pageNum} className="page-item">
                                  <button
                                    className={`page-link ${currentPage === pageNum ? 'active' : ''}`}
                                    onClick={() => goToPage(pageNum)}
                                    style={{
                                      backgroundColor: currentPage === pageNum 
                                        ? 'rgba(93, 99, 153, 0.8)' 
                                        : 'rgba(255, 255, 255, 0.05)',
                                      border: '1px solid rgba(74, 78, 107, 0.3)',
                                      color: currentPage === pageNum ? '#ffffff' : 'rgba(255, 255, 255, 0.8)',
                                      margin: '0 4px',
                                      borderRadius: '8px',
                                      minWidth: '40px'
                                    }}
                                  >
                                    {pageNum}
                                  </button>
                                </li>
                              );
                            })}
                            
                            <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                              <button
                                className="page-link"
                                onClick={() => goToPage(currentPage + 1)}
                                style={{
                                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                                  border: '1px solid rgba(74, 78, 107, 0.3)',
                                  color: '#ffffff',
                                  margin: '0 4px',
                                  borderRadius: '8px'
                                }}
                              >
                                <FaArrowRight />
                              </button>
                            </li>
                          </ul>
                        </nav>
                        
                        <div className="ms-4" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                          Página {currentPage} de {totalPages}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </main>
            </motion.section>
          </Col>
        </Row>
      </Container>
    </div>
  );
}