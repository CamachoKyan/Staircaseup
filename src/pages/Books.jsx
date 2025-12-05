import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Row, 
  Col, 
  Button, 
  Alert, 
  Spinner, 
  Modal, 
  Form, 
  Card,
  Badge,
  InputGroup,
  FormControl 
} from 'react-bootstrap';

// Datos de ejemplo temporalmente
const mockBooks = [
  {
    id: 1,
    title: 'Cien años de soledad',
    author: 'Gabriel García Márquez',
    isbn: '978-0307474728',
    genre: 'Realismo mágico',
    year: 1967,
    publisher: 'Sudamericana',
    description: 'Una obra maestra de la literatura latinoamericana',
    total_copies: 5,
    available_copies: 3
  },
  {
    id: 2,
    title: '1984',
    author: 'George Orwell',
    isbn: '978-0451524935',
    genre: 'Ciencia ficción',
    year: 1949,
    publisher: 'Secker & Warburg',
    description: 'Una distopía sobre el totalitarismo',
    total_copies: 3,
    available_copies: 1
  },
  {
    id: 3,
    title: 'El Quijote',
    author: 'Miguel de Cervantes',
    isbn: '978-8424115268',
    genre: 'Clásico',
    year: 1605,
    publisher: 'Francisco de Robles',
    description: 'La obra cumbre de la literatura española',
    total_copies: 4,
    available_copies: 4
  }
];

// Componente BookCard integrado
const BookCard = ({ book, onEdit, onDelete }) => {
  const availabilityColor = book.available_copies > 0 ? 'success' : 'danger';
  
  return (
    <Card className="h-100 book-card shadow-sm">
      <Card.Body className="d-flex flex-column">
        <Card.Title 
          className="book-title fs-6" 
          title={book.title}
          style={{ minHeight: '48px' }}
        >
          {book.title.length > 50 ? `${book.title.substring(0, 50)}...` : book.title}
        </Card.Title>
        
        <Card.Text className="book-author mb-2">
          <small className="text-muted">por {book.author}</small>
        </Card.Text>
        
        <div className="book-details flex-grow-1">
          <p className="mb-1"><strong>ISBN:</strong> {book.isbn || 'N/A'}</p>
          <p className="mb-1"><strong>Género:</strong> {book.genre || 'No especificado'}</p>
          <p className="mb-1"><strong>Año:</strong> {book.year || 'N/A'}</p>
          {book.description && (
            <p className="mb-1 small text-muted">
              {book.description.length > 80 
                ? `${book.description.substring(0, 80)}...` 
                : book.description}
            </p>
          )}
        </div>
        
        <div className="availability-section mt-auto pt-2">
          <Badge bg={availabilityColor} className="fs-6">
            {book.available_copies} / {book.total_copies} disponibles
          </Badge>
        </div>
      </Card.Body>
      
      <Card.Footer className="bg-transparent">
        <div className="d-grid gap-2">
          <Button variant="outline-primary" size="sm" onClick={onEdit}>
            Editar
          </Button>
          <Button variant="outline-danger" size="sm" onClick={onDelete}>
            Eliminar
          </Button>
        </div>
      </Card.Footer>
    </Card>
  );
};

const Books = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  
  // Estados para el formulario
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    genre: '',
    year: '',
    publisher: '',
    description: '',
    total_copies: 1,
    available_copies: 1
  });

  // Simular carga de datos
  useEffect(() => {
    const loadBooks = async () => {
      try {
        setLoading(true);
        // Simular delay de API
        await new Promise(resolve => setTimeout(resolve, 1000));
        setBooks(mockBooks);
        setFilteredBooks(mockBooks);
      } catch (err) {
        setError('Error al cargar los libros');
      } finally {
        setLoading(false);
      }
    };

    loadBooks();
  }, []);

  // Filtrar libros cuando cambia el término de búsqueda
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredBooks(books);
    } else {
      const filtered = books.filter(book =>
        book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (book.isbn && book.isbn.includes(searchTerm)) ||
        (book.genre && book.genre.toLowerCase().includes(searchTerm.toLowerCase()))
      );
      setFilteredBooks(filtered);
    }
  }, [searchTerm, books]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
  };

  const handleShowModal = (book = null) => {
    if (book) {
      setEditingBook(book);
      setFormData({
        title: book.title,
        author: book.author,
        isbn: book.isbn || '',
        genre: book.genre || '',
        year: book.year || '',
        publisher: book.publisher || '',
        description: book.description || '',
        total_copies: book.total_copies,
        available_copies: book.available_copies
      });
    } else {
      setEditingBook(null);
      setFormData({
        title: '',
        author: '',
        isbn: '',
        genre: '',
        year: '',
        publisher: '',
        description: '',
        total_copies: 1,
        available_copies: 1
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingBook(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'total_copies' || name === 'available_copies' || name === 'year' 
        ? parseInt(value) || 0 
        : value
    }));
  };

  // Funciones CRUD básicas
  const addBook = async (bookData) => {
    const newBook = {
      id: Math.max(...books.map(b => b.id), 0) + 1,
      ...bookData,
      created_at: new Date().toISOString()
    };
    setBooks(prev => [...prev, newBook]);
  };

  const updateBook = async (bookId, bookData) => {
    setBooks(prev => prev.map(book => 
      book.id === bookId 
        ? { ...book, ...bookData, updated_at: new Date().toISOString() }
        : book
    ));
  };

  const deleteBook = async (bookId) => {
    setBooks(prev => prev.filter(book => book.id !== bookId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingBook) {
        await updateBook(editingBook.id, formData);
      } else {
        await addBook(formData);
      }
      handleCloseModal();
    } catch (error) {
      console.error('Error al guardar el libro:', error);
      setError('Error al guardar el libro');
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este libro?')) {
      try {
        await deleteBook(bookId);
      } catch (error) {
        console.error('Error al eliminar el libro:', error);
        setError('Error al eliminar el libro');
      }
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" role="status" variant="primary">
          <span className="visually-hidden">Cargando libros...</span>
        </Spinner>
      </div>
    );
  }

  return (
    <Container fluid className="py-4">
      {/* Header de la página */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h1 className="h2 mb-1">Gestión de Libros</h1>
              <p className="text-muted mb-0">Administra el catálogo de la biblioteca</p>
            </div>
            <Button 
              variant="primary" 
              onClick={() => handleShowModal()}
              className="d-flex align-items-center gap-2"
            >
              <i className="bi bi-plus-circle"></i>
              Agregar Libro
            </Button>
          </div>
        </Col>
      </Row>

      {/* Barra de búsqueda integrada */}
      <Row className="mb-4">
        <Col lg={6} md={8}>
          <InputGroup>
            <FormControl
              placeholder="Buscar por título, autor, ISBN o género..."
              value={searchTerm}
              onChange={handleSearch}
            />
            {searchTerm && (
              <Button variant="outline-secondary" onClick={handleClearSearch}>
                ×
              </Button>
            )}
          </InputGroup>
        </Col>
        <Col lg={6} md={4} className="d-flex align-items-center">
          <span className="text-muted">
            Mostrando {filteredBooks.length} de {books.length} libros
          </span>
        </Col>
      </Row>

      {/* Mensajes de error */}
      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="danger" dismissible onClose={() => setError(null)}>
              {error}
            </Alert>
          </Col>
        </Row>
      )}

      {/* Estadísticas */}
      <Row className="mb-4">
        <Col xs={6} md={3}>
          <Card className="stat-card border-0 shadow-sm">
            <Card.Body className="text-center">
              <h5 className="card-title text-muted">Total de Libros</h5>
              <p className="stat-number display-6 text-primary">{books.length}</p>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="stat-card border-0 shadow-sm">
            <Card.Body className="text-center">
              <h5 className="card-title text-muted">Disponibles</h5>
              <p className="stat-number display-6 text-success">
                {books.reduce((sum, book) => sum + book.available_copies, 0)}
              </p>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="stat-card border-0 shadow-sm">
            <Card.Body className="text-center">
              <h5 className="card-title text-muted">Prestados</h5>
              <p className="stat-number display-6 text-warning">
                {books.reduce((sum, book) => sum + (book.total_copies - book.available_copies), 0)}
              </p>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="stat-card border-0 shadow-sm">
            <Card.Body className="text-center">
              <h5 className="card-title text-muted">Resultados</h5>
              <p className="stat-number display-6 text-info">{filteredBooks.length}</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Grid de libros */}
      <Row>
        {filteredBooks.length === 0 ? (
          <Col>
            <div className="text-center py-5">
              <div className="text-muted mb-3">
                <i className="bi bi-book" style={{ fontSize: '3rem' }}></i>
              </div>
              <h4>No se encontraron libros</h4>
              <p className="text-muted">
                {searchTerm 
                  ? 'Intenta con otros términos de búsqueda' 
                  : 'No hay libros en la biblioteca. ¡Agrega el primero!'
                }
              </p>
              {!searchTerm && (
                <Button variant="primary" onClick={() => handleShowModal()}>
                  Agregar Primer Libro
                </Button>
              )}
            </div>
          </Col>
        ) : (
          filteredBooks.map(book => (
            <Col key={book.id} xs={12} sm={6} md={4} lg={3} className="mb-4">
              <BookCard 
                book={book}
                onEdit={() => handleShowModal(book)}
                onDelete={() => handleDeleteBook(book.id)}
              />
            </Col>
          ))
        )}
      </Row>

      {/* Modal para agregar/editar libro */}
      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingBook ? 'Editar Libro' : 'Agregar Nuevo Libro'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Título *</Form.Label>
                  <Form.Control
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Ingresa el título del libro"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Autor *</Form.Label>
                  <Form.Control
                    type="text"
                    name="author"
                    value={formData.author}
                    onChange={handleInputChange}
                    required
                    placeholder="Nombre del autor"
                  />
                </Form.Group>
              </Col>
            </Row>
            
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>ISBN</Form.Label>
                  <Form.Control
                    type="text"
                    name="isbn"
                    value={formData.isbn}
                    onChange={handleInputChange}
                    placeholder="ISBN del libro"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Género</Form.Label>
                  <Form.Control
                    type="text"
                    name="genre"
                    value={formData.genre}
                    onChange={handleInputChange}
                    placeholder="Ej: Novela, Ciencia Ficción, etc."
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Año de Publicación</Form.Label>
                  <Form.Control
                    type="number"
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    placeholder="Año"
                    min="0"
                    max={new Date().getFullYear()}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Editorial</Form.Label>
                  <Form.Control
                    type="text"
                    name="publisher"
                    value={formData.publisher}
                    onChange={handleInputChange}
                    placeholder="Nombre de la editorial"
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Total de Copias *</Form.Label>
                  <Form.Control
                    type="number"
                    name="total_copies"
                    value={formData.total_copies}
                    onChange={handleInputChange}
                    min="1"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Descripción</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Descripción breve del libro..."
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit">
              {editingBook ? 'Actualizar Libro' : 'Agregar Libro'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default Books;