import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Container, Spinner, Alert, Button, Row, Col, Badge, Card } from "react-bootstrap";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import CommentsSection from "../components/CommentsSection";

import Background3D from "../components/Background";
import Navb from "../components/Navbar";
import { 
  FaHeart, 
  FaRegHeart, 
  FaEye, 
  FaBookOpen,
  FaCalendarAlt,
  FaBuilding,
  FaTags,
  FaShareAlt,
  FaBookmark,
  FaArrowLeft,
  FaBox,FaCheck
} from 'react-icons/fa';
import { useNavigate } from "react-router-dom";

// Incrementar vistas (RPC en Supabase)
async function incrementBookViews(bookId) {
  if (!bookId) return;
  try {
    const { error } = await supabase.rpc("increment_book_views", { p_book_id: bookId });
    if (error) console.error("Error incrementando views:", error);
  } catch (err) {
    console.error("Error incrementando views:", err);
  }
}

export default function BookPage() {
  const { bookSlug } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Favoritos
  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  
  // Stock
  const [stock, setStock] = useState(null);
  const [stockLoading, setStockLoading] = useState(false);

  // Usuario actual
  const [user, setUser] = useState(null);
  
  // Etiquetas del libro
  const [bookTags, setBookTags] = useState([]);
  const [tagsLoading, setTagsLoading] = useState(false);

  // Obtener usuario actual
  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        setUser(data?.user ?? null);
      } catch (err) {
        console.error("Error obteniendo usuario:", err);
        setUser(null);
      }
    })();
  }, []);

  // Cargar detalles del libro
  useEffect(() => {
    const fetchBookDetails = async () => {
      if (!bookSlug) {
        setError("No se recibió slug desde la URL");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const { data, error } = await supabase
          .from("book_details")
          .select(`
            slug,
            description,
            cover,
            views,
            rating,
            category:category_id(name),
            publisher:publisher_id(publisher_name),
            book:book_id(
              book_id,
              title,
              year,
              author:author_id(name)
            )
          `)
          .eq("slug", bookSlug)
          .single();

        if (error) throw error;

        setBook(data);

        if (data?.book?.book_id) {
          incrementBookViews(data.book.book_id);
          fetchBookStock(data.book.book_id);
          fetchBookTags(data.book.book_id);
        }

      } catch (err) {
        console.error("❌ Error cargando book_details:", err);
        setError(err.message || "Error al cargar el libro");
      } finally {
        setLoading(false);
      }
    };

    fetchBookDetails();
  }, [bookSlug]);

  // Obtener stock del libro
  const fetchBookStock = async (bookId) => {
    try {
      setStockLoading(true);
      const { data, error } = await supabase
        .from("stock")
        .select("quantity")
        .eq("book_id", bookId)
        .single();

      if (!error && data) {
        setStock(data.quantity);
      } else {
        // Si no hay registro en stock, asumir 0
        setStock(0);
      }
    } catch (err) {
      console.error("Error cargando stock:", err);
      setStock(0);
    } finally {
      setStockLoading(false);
    }
  };

  // Obtener etiquetas del libro
  const fetchBookTags = async (bookId) => {
    try {
      setTagsLoading(true);
      const { data, error } = await supabase
        .from("book_tags")
        .select(`
          tag:tag_id (
            tag_id,
            tag_name
          )
        `)
        .eq("book_id", bookId);

      if (error) {
        console.error("Error cargando etiquetas del libro:", error);
        return;
      }

      if (data && data.length > 0) {
        const tags = data.map(item => item.tag);
        setBookTags(tags);
      } else {
        setBookTags([]);
      }
    } catch (err) {
      console.error("Error en fetchBookTags:", err);
    } finally {
      setTagsLoading(false);
    }
  };

  const [copied, setCopied] = useState(false);

// Función para copiar la URL actual
const copyToClipboard = () => {
  // Obtener la URL actual
  const currentUrl = window.location.href;
  
  // Usar el API del portapapeles
  navigator.clipboard.writeText(currentUrl)
    .then(() => {
      // Feedback visual
      setCopied(true);
      
      // Restaurar el estado después de 2 segundos
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    })
    .catch((err) => {
      console.error('Error al copiar: ', err);
      // Fallback para navegadores más antiguos
      const textArea = document.createElement('textarea');
      textArea.value = currentUrl;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (fallbackErr) {
        console.error('Fallback también falló: ', fallbackErr);
        alert('No se pudo copiar la URL');
      }
      document.body.removeChild(textArea);
    });
};

  // Cargar estado de favorito (usando check_liked RPC)
  useEffect(() => {
    async function loadFavoriteInfo(bookId) {
      if (!user || !bookId) {
        setIsFavorite(false);
        return;
      }

      try {
        setFavLoading(true);
        const { data, error } = await supabase.rpc("check_liked", { p_book_id: bookId });
        if (error) {
          console.error("Error en RPC check_liked:", error);
          setIsFavorite(false);
        } else {
          setIsFavorite(!!data);
        }
      } catch (err) {
        console.error("Error calling check_liked RPC:", err);
        setIsFavorite(false);
      } finally {
        setFavLoading(false);
      }
    }

    const bookId = book?.book?.book_id;
    if (bookId && user) loadFavoriteInfo(bookId);
    else setIsFavorite(false);

  }, [user, book]);

  // Alternar favorito
  async function toggleFavorite() {
    if (!user) {
      alert("Debes iniciar sesión para añadir a favoritos.");
      return;
    }

    const bookId = book?.book?.book_id;
    if (!bookId) return;

    try {
      setFavLoading(true);
      const { data, error } = await supabase.rpc("toggle_like", { p_book_id: bookId });

      if (error) {
        console.error("Error en RPC toggle_like:", error);
        alert("Ocurrió un error al actualizar favoritos.");
        return;
      }

      // Actualizar estado de favorito
      if (data === "inserted") {
        setIsFavorite(true);
      } else if (data === "deleted") {
        setIsFavorite(false);
      } else {
        setIsFavorite(!!data);
      }
    } catch (err) {
      console.error("Error llamando toggle_like RPC:", err);
      alert("Ocurrió un error al actualizar favoritos.");
    } finally {
      setFavLoading(false);
    }
  }

  // Determinar estado de disponibilidad
  const getAvailabilityStatus = () => {
    if (stockLoading) return { text: "Cargando...", color: "rgba(255, 255, 255, 0.5)" };
    
    if (stock === null || stock === undefined) {
      return { text: "Sin stock", color: "#dc3545", badgeColor: "rgba(220, 53, 69, 0.2)" };
    }
    
    if (stock > 5) {
      return { text: "Disponible", color: "#28a745", badgeColor: "rgba(40, 167, 69, 0.2)" };
    } else if (stock > 0) {
      return { text: `Pocas unidades (${stock})`, color: "#ffc107", badgeColor: "rgba(255, 193, 7, 0.2)" };
    } else {
      return { text: "Agotado", color: "#dc3545", badgeColor: "rgba(220, 53, 69, 0.2)" };
    }
  };

  // ===== Render =====
  if (loading)
    return (
      <div className="text-center py-5" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
          <p className="mt-3" style={{ color: '#ffffff' }}>Cargando libro...</p>
        </motion.div>
      </div>
    );

  if (error)
    return (
      <Container className="py-5">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Alert variant="danger" className="border-0 rounded-3" style={{
            backgroundColor: 'rgba(220, 53, 69, 0.15)',
            border: '1px solid rgba(220, 53, 69, 0.3)',
            color: '#ffffff'
          }}>
            <div className="d-flex align-items-center">
              <FaRegHeart className="me-3" />
              <div>
                <h5 className="mb-1">Error al cargar el libro</h5>
                <p className="mb-0">{error}</p>
              </div>
            </div>
          </Alert>
          <Button 
            variant="outline-light" 
            className="mt-3"
            onClick={() => navigate(-1)}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              color: '#ffffff'
            }}
          >
            <FaArrowLeft className="me-2" />
            Volver atrás
          </Button>
        </motion.div>
      </Container>
    );

  if (!book)
    return (

      <Container className="py-5 text-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <FaBookOpen style={{ fontSize: '4rem', color: 'rgba(255, 255, 255, 0.3)', marginBottom: '1rem' }} />
          <h2 className="mb-3" style={{ color: '#ffffff' }}>Libro no encontrado</h2>
          <p className="mb-4" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            El libro que buscas no está disponible en nuestra biblioteca.
          </p>
          <Button 
            variant="primary"
            onClick={() => navigate('/books')}
            style={{
              background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
              border: 'none'
            }}
          >
            Explorar más libros
          </Button>
        </motion.div>
      </Container>
    );

  const { cover, description, category, publisher, book: mainBook, views, rating } = book;
  const availability = getAvailabilityStatus();

  return (
    <div style={{paddingTop: "28px"}}>
      <Background3D />
      <Navb />
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Container className="py-5">
        <Button 
          variant="outline-light" 
          className="mb-4 d-flex align-items-center"
          onClick={() => navigate(-1)}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '8px',
            color: '#ffffff'
          }}
        >
          <FaArrowLeft className="me-2" />
          Volver
        </Button>

        <Row className="g-4">
          <Col lg={4}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card className="border-0 shadow-lg" style={{
                backgroundColor: 'rgba(20, 21, 25, 0.7)',
                border: '1px solid rgba(74, 78, 107, 0.3)',
                borderRadius: '16px',
                overflow: 'hidden'
              }}>
                <div className="position-relative">
                  {cover ? (
                    <img
                      src={cover}
                      alt={mainBook?.title}
                      className="w-100"
                      style={{
                        height: '400px',
                        objectFit: 'cover'
                      }}
                    />
                  ) : (
                    <div className="w-100 d-flex align-items-center justify-content-center" style={{
                      height: '400px',
                      backgroundColor: 'rgba(74, 78, 107, 0.2)'
                    }}>
                      <FaBookOpen style={{ fontSize: '4rem', color: 'rgba(255, 255, 255, 0.2)' }} />
                    </div>
                  )}
                  
                  <Badge 
                    bg="primary" 
                    className="position-absolute top-0 end-0 m-3"
                    style={{
                      backgroundColor: 'rgba(93, 99, 153, 0.9)',
                      fontSize: '0.8rem',
                      padding: '0.5rem 1rem'
                    }}
                  >
                    {category?.name || "Sin categoría"}
                  </Badge>
                </div>

                <Card.Body className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div className="text-center">
                      <div className="d-flex align-items-center justify-content-center mb-1">
                        <FaEye className="me-2" style={{ color: '#ffffff' }} />
                        <span style={{ fontSize: '1.1rem', fontWeight: '600', color: '#ffffff' }}>
                          {views || 0}
                        </span>
                      </div>
                      <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Vistas</small>
                    </div>

                    <div className="text-center">
                      <div className="d-flex align-items-center justify-content-center mb-1">
                        <FaHeart className="me-2" style={{ color: '#ff6b6b' }} />
                        <span style={{ fontSize: '1.1rem', fontWeight: '600', color: '#ffffff' }}>
                          {rating || 0}
                        </span>
                      </div>
                      <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Favoritos</small>
                    </div>

                    <div className="text-center">
                      <div className="d-flex align-items-center justify-content-center mb-1">
                        <FaBox className="me-2" style={{ color: '#ffffff' }} />
                        <span style={{ fontSize: '1.1rem', fontWeight: '600', color: '#ffffff' }}>
                          {stockLoading ? '...' : (stock !== null ? stock : 0)}
                        </span>
                      </div>
                      <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Stock</small>
                    </div>
                  </div>

                  <div className="d-grid gap-2">
                    <Button
                      variant={isFavorite ? "danger" : "outline-danger"}
                      onClick={toggleFavorite}
                      disabled={favLoading}
                      className="d-flex align-items-center justify-content-center py-2"
                      style={{
                        borderRadius: '10px',
                        borderWidth: '2px',
                        fontWeight: '500',
                        color: isFavorite ? '#ffffff' : '#ff6b6b',
                        borderColor: isFavorite ? '#dc3545' : '#ff6b6b'
                      }}
                    >
                      {favLoading ? (
                        <Spinner animation="border" size="sm" className="me-2" />
                      ) : isFavorite ? (
                        <>
                          <FaHeart className="me-2" />
                          En favoritos
                        </>
                      ) : (
                        <>
                          <FaRegHeart className="me-2" />
                          Añadir a favoritos
                        </>
                      )}
                    </Button>

                    <Button
  variant="outline-light"
  className="d-flex align-items-center justify-content-center py-2"
  style={{
    borderRadius: '10px',
    borderWidth: '2px',
    fontWeight: '500',
    color: '#ffffff'
  }}
  onClick={copyToClipboard}
  disabled={copied}
>
  {copied ? (
    <>
      <FaCheck className="me-2" />
      ¡Copiado!
    </>
  ) : (
    <>
      <FaShareAlt className="me-2" />
      Compartir libro
    </>
  )}
</Button>
                  </div>
                </Card.Body>
              </Card>
            </motion.div>
          </Col>

          <Col lg={8}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="border-0 shadow-lg mb-4" style={{
                backgroundColor: 'rgba(20, 21, 25, 0.7)',
                border: '1px solid rgba(74, 78, 107, 0.3)',
                borderRadius: '16px'
              }}>
                <Card.Body className="p-4">
                  <div className="d-flex justify-content-between align-items-start mb-4">
                    <div>
                      <h1 className="mb-2" style={{ fontWeight: '700', fontSize: '2rem', color: '#ffffff' }}>
                        {mainBook?.title}
                      </h1>
                      <div className="d-flex align-items-center mb-3">
                        <div className="d-flex align-items-center me-3">
                          <FaHeart className="me-2" style={{ color: '#ff6b6b' }} />
                          <span style={{ color: '#ffffff' }}>{rating || 0} favoritos</span>
                        </div>
                        <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>•</span>
                        <div className="d-flex align-items-center ms-3">
                          <FaEye className="me-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }} />
                          <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{views || 0} vistas</span>
                        </div>
                        <span style={{ color: 'rgba(255, 255, 255, 0.5)' }}>•</span>
                        <div className="d-flex align-items-center ms-3">
                          <FaBox className="me-2" style={{ color: availability.color }} />
                          <span style={{ color: availability.color }}>
                            {availability.text}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5 className="mb-3 d-flex align-items-center" style={{ color: '#ffffff' }}>
                      <FaBookOpen className="me-2" />
                      Descripción
                    </h5>
                    <div style={{
                      color: 'rgba(255, 255, 255, 0.9)',
                      lineHeight: '1.8',
                      fontSize: '1.05rem'
                    }}>
                      {description || 
                        "Este libro no tiene una descripción disponible. Sin embargo, promete ser una lectura interesante que cautivará a los lectores con su narrativa única y personajes memorables."
                      }
                    </div>
                  </div>

                  <Row className="g-3">
                    <Col md={6}>
                      <Card className="border-0" style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '12px'
                      }}>
                        <Card.Body>
                          <h6 className="mb-3 d-flex align-items-center" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                            <FaBuilding className="me-2" />
                            Detalles del libro
                          </h6>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Autor</small>
                            <span style={{ color: '#ffffff' }}>{mainBook?.author?.name || "Desconocido"}</span>
                          </div>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Editorial</small>
                            <span style={{ color: '#ffffff' }}>{publisher?.publisher_name || "N/A"}</span>
                          </div>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Categoría</small>
                            <Badge style={{
                              backgroundColor: 'rgba(93, 99, 153, 0.3)',
                              color: '#e2e3ff',
                              border: '1px solid rgba(93, 99, 153, 0.5)'
                            }}>
                              {category?.name || "Sin categoría"}
                            </Badge>
                          </div>
                          
                          
                          {/* Sección de etiquetas del libro */}
                          <div className="mt-3">
                            <small className="d-block mb-2" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                              Etiquetas del libro
                            </small>
                            {tagsLoading ? (
                              <div className="d-flex align-items-center">
                                <Spinner animation="border" size="sm" variant="light" />
                                <small className="ms-2" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                                  Cargando etiquetas...
                                </small>
                              </div>
                            ) : bookTags.length > 0 ? (
                              <div className="d-flex flex-wrap gap-2">
                                {bookTags.map(tag => (
                                  <Badge 
                                    key={tag.tag_id}
                                    className="px-2 py-1"
                                    style={{
                                      backgroundColor: 'rgba(93, 99, 153, 0.25)',
                                      border: '1px solid rgba(93, 99, 153, 0.4)',
                                      color: '#e2e3ff',
                                      borderRadius: '12px',
                                      fontSize: '0.8rem',
                                      fontWeight: 'normal'
                                    }}
                                  >
                                    {tag.tag_name}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <small style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                                Este libro no tiene etiquetas asociadas.
                              </small>
                            )}
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>

                    <Col md={6}>
                      <Card className="border-0" style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '12px'
                      }}>
                        <Card.Body>
                          <h6 className="mb-3 d-flex align-items-center" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                            <FaCalendarAlt className="me-2" />
                            Información de publicación
                          </h6>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Año de publicación</small>
                            <span style={{ color: '#ffffff' }}>
                              {mainBook?.year ? new Date(mainBook.year).getFullYear() : "N/A"}
                            </span>
                          </div>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Fecha exacta</small>
                            <span style={{ color: '#ffffff' }}>
                              {mainBook?.year ? new Date(mainBook.year).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                              }) : "N/A"}
                            </span>
                          </div>
                          <div className="mb-2">
                            <small className="d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Stock disponible</small>
                            <div className="d-flex align-items-center">
                              <FaBox className="me-2" style={{ 
                                color: stockLoading ? 'rgba(255, 255, 255, 0.5)' : 
                                       (stock !== null && stock > 0 ? '#28a745' : '#dc3545'),
                                fontSize: '0.9rem'
                              }} />
                              <span style={{ 
                                color: stockLoading ? 'rgba(255, 255, 255, 0.5)' : '#ffffff',
                                fontWeight: '500'
                              }}>
                                {stockLoading ? 'Cargando...' : (stock !== null ? `${stock} unidades` : 'Sin stock')}
                              </span>
                            </div>
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                {book?.book?.book_id && (
                  <CommentsSection 
                    bookId={book.book.book_id}
                  />
                )}
              </motion.div>
            </motion.div>
          </Col>
        </Row>
      </Container>
    </motion.div>
    </div>
  );
}