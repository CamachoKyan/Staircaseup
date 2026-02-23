// src/components/BookEditor.jsx
import { useState, useEffect } from "react";
import { Form, Button, Alert, Row, Col, Spinner, Card, Modal } from "react-bootstrap";
import { supabase } from "../../lib/supabaseClient";
import SearchableSelectAdmin from "../../components/SearchableSelectAdmin";
import TagInput from "../../components/TagInput";
import { useTags } from "../../hooks/useTags";
import { 
  FaBookMedical, 
  FaInfoCircle, 
  FaTags, 
  FaAlignLeft, 
  FaImage, 
  FaCloudUploadAlt, 
  FaExclamationCircle, 
  FaSave, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaTrash,
  FaFolderOpen,
  FaEdit,
  FaExclamation,
  FaBook, 
  FaFileAlt, 
  FaBoxes,
} from 'react-icons/fa';
import { motion } from 'framer-motion';

export default function BookEditor({ book, onSaved, onDeleted }) {
  const { searchTags, createTag } = useTags();
  const bookId = book?.book?.book_id ?? null;

  const [form, setForm] = useState({
    title: "",
    author_id: null,
    year: "",
    category_id: null,
    publisher_id: null,
    description: "",
    coverFile: null,
    coverUrl: null,
    quantity: 0,
  });

  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Estado para el modal de confirmación de eliminación
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const resolveFKOnSubmit = async (value, table, idField, textField) => {
    if (!value) return null;
    if (typeof value === "number") return value;
    if (value.id) return value.id;

    const { data: existing } = await supabase
      .from(table)
      .select(idField)
      .ilike(textField, value.text)
      .limit(1)
      .single();

    if (existing) return existing[idField];

    const { data, error } = await supabase
      .from(table)
      .insert({ [textField]: value.text })
      .select(idField)
      .single();

    if (error) throw error;
    return data[idField];
  };

  // Cargar datos iniciales
  useEffect(() => {
    if (!book) return;

    setForm(prev => ({
      ...prev,
      title: book.book?.title ?? "",
      year: book.book?.year ?? "",
      description: book.description ?? "",
      coverUrl: book.cover ?? null,
    }));

    if (book.cover) {
      setSelectedImage(book.cover);
    }

    const loadTagsAndIds = async () => {
      if (!bookId) return;

      // cargar stock
      try {
        const { data: stockData, error: stockErr } = await supabase
          .from("stock")
          .select("quantity")
          .eq("book_id", bookId)
          .single();

        if (stockErr && stockErr.code !== "PGRST116") throw stockErr;
        setForm(prev => ({ ...prev, quantity: stockData?.quantity ?? 0 }));

        if (!stockData) {
          await supabase.from("stock").insert({ book_id: bookId, quantity: 0 });
        }
      } catch (err) {
        console.error("Error cargando stock:", err);
      }

      // cargar tags
      try {
        const { data: tagRows, error: tagErr } = await supabase
          .from("book_tags")
          .select("tags(tag_id, tag_name)")
          .eq("book_id", bookId);

        if (!tagErr && tagRows) {
          const mapped = tagRows.map(r => ({ id: r.tags.tag_id, text: r.tags.tag_name }));
          setTags(mapped);
        }
      } catch (err) {
        console.error("Error cargando tags del libro:", err);
      }

      // resolver autor/category/publisher por nombre
      try {
        const authorName = book.book?.author?.name;
        if (authorName) {
          const { data: aData } = await supabase.from("author")
            .select("author_id, name")
            .ilike("name", authorName)
            .limit(1);
          if (aData?.length) setForm(prev => ({ ...prev, author_id: aData[0].author_id }));
        }

        const catName = book.category?.name;
        if (catName) {
          const { data: cData } = await supabase.from("category")
            .select("category_id, name")
            .ilike("name", catName)
            .limit(1);
          if (cData?.length) setForm(prev => ({ ...prev, category_id: cData[0].category_id }));
        }

        const pubName = book.publisher?.publisher_name;
        if (pubName) {
          const { data: pData } = await supabase.from("publisher")
            .select("publisher_id, publisher_name")
            .ilike("publisher_name", pubName)
            .limit(1);
          if (pData?.length) setForm(prev => ({ ...prev, publisher_id: pData[0].publisher_id }));
        }
      } catch (err) {
        console.error("Error resolviendo ids por nombre:", err);
      }
    };

    loadTagsAndIds();
  }, [book, bookId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    
    setForm(prev => ({ ...prev, coverFile: file }));
    const imageUrl = URL.createObjectURL(file);
    setSelectedImage(imageUrl);
    
    const reader = new FileReader();
    reader.onload = (ev) => setForm(prev => ({ ...prev, coverUrl: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleRemoveCover = () => {
    setForm(prev => ({ ...prev, coverFile: null, coverUrl: null }));
    setSelectedImage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bookId) return setMessage("ID del libro no encontrado");

    setLoading(true);
    setMessage("");

    try {
      const authorId = await resolveFKOnSubmit(
        form.author_id,
        "author",
        "author_id",
        "name"
      );

      const categoryId = await resolveFKOnSubmit(
        form.category_id,
        "category",
        "category_id",
        "name"
      );

      const publisherId = await resolveFKOnSubmit(
        form.publisher_id,
        "publisher",
        "publisher_id",
        "publisher_name"
      );

      let coverUrl = form.coverUrl;
      if (form.coverFile) {
        const filePath = `book_covers/${Date.now()}_${form.coverFile.name.replace(/\s+/g, "_")}`;
        const { error: upErr } = await supabase
          .storage
          .from("Images")
          .upload(filePath, form.coverFile);

        if (upErr) throw upErr;

        const { data: urlData } = await supabase
          .storage
          .from("Images")
          .getPublicUrl(filePath);

        coverUrl = urlData?.publicUrl ?? null;
      }

      const { error: bookErr } = await supabase
        .from("books")
        .update({
          title: form.title,
          author_id: authorId,
          year: form.year || null
        })
        .eq("book_id", bookId);

      if (bookErr) throw bookErr;

      const { error: detailsErr } = await supabase
        .from("book_details")
        .update({
          description: form.description || null,
          category_id: categoryId,
          publisher_id: publisherId,
          cover: coverUrl || null
        })
        .eq("book_id", bookId);

      if (detailsErr) throw detailsErr;

      const { error: stockErr } = await supabase
        .from("stock")
        .upsert({ book_id: bookId, quantity: form.quantity })
        .eq("book_id", bookId);

      if (stockErr) throw stockErr;

      const { error: delErr } = await supabase
        .from("book_tags")
        .delete()
        .eq("book_id", bookId);

      if (delErr) throw delErr;

      const resolvedTagIds = [];

      for (const t of tags) {
        if (!t) continue;

        if (t.id) {
          resolvedTagIds.push(t.id);
        } else {
          const { data: created, error: createErr } = await supabase
            .from("tags")
            .insert({ tag_name: t.text })
            .select("tag_id")
            .single();

          if (createErr) throw createErr;
          resolvedTagIds.push(created.tag_id);
        }
      }

      if (resolvedTagIds.length) {
        const pairs = resolvedTagIds.map(tag_id => ({
          book_id: bookId,
          tag_id
        }));

        const { error: insertBtErr } = await supabase
          .from("book_tags")
          .insert(pairs);

        if (insertBtErr) throw insertBtErr;
      }

      setMessage("✅ Libro actualizado con éxito");
      if (typeof onSaved === "function") onSaved();

    } catch (err) {
      console.error("Error al actualizar libro:", err);
      setMessage(`❌ ${err.message || JSON.stringify(err)}`);
    } finally {
      setLoading(false);
    }
  };

  // Función para eliminar el libro
  const handleDeleteBook = async () => {
    if (!bookId) {
      setMessage("ID del libro no encontrado");
      setShowDeleteModal(false);
      return;
    }

    setDeleteLoading(true);
    setMessage("");

    try {
      // 1. Eliminar registros de book_tags
      const { error: bookTagsError } = await supabase
        .from("book_tags")
        .delete()
        .eq("book_id", bookId);

      if (bookTagsError) throw bookTagsError;

      // 2. Eliminar registro de stock
      const { error: stockError } = await supabase
        .from("stock")
        .delete()
        .eq("book_id", bookId);

      if (stockError) throw stockError;

      // 3. Eliminar registro de book_details
      const { error: detailsError } = await supabase
        .from("book_details")
        .delete()
        .eq("book_id", bookId);

      if (detailsError) throw detailsError;

      // 4. Finalmente eliminar el libro de la tabla books
      const { error: bookError } = await supabase
        .from("books")
        .delete()
        .eq("book_id", bookId);

      if (bookError) throw bookError;

      setMessage("✅ Libro eliminado con éxito");
      setShowDeleteModal(false);
      
      // Llamar al callback de eliminado si existe
      if (typeof onDeleted === "function") {
        onDeleted(bookId);
      }

    } catch (err) {
      console.error("Error al eliminar libro:", err);
      setMessage(`❌ Error al eliminar el libro: ${err.message || err}`);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Modal de confirmación para eliminar */}
      <Modal 
        show={showDeleteModal} 
        onHide={() => setShowDeleteModal(false)}
        centered
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header 
          closeButton 
          style={{
            backgroundColor: 'rgba(220, 53, 69, 0.1)',
            borderBottom: '1px solid rgba(220, 53, 69, 0.3)',
            color: '#ffffff'
          }}
        >
          <Modal.Title className="d-flex align-items-center">
            <FaExclamationTriangle style={{ color: '#dc3545', marginRight: '10px' }} />
            <span style={{ color: '#ffffff' }}>Confirmar Eliminación</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          color: '#ffffff'
        }}>
          <div className="text-center mb-3">
            <FaExclamation 
              style={{ 
                fontSize: '3rem', 
                color: '#ff6b6b',
                marginBottom: '1rem'
              }} 
            />
            <h5 style={{ color: '#ffffff', marginBottom: '1rem' }}>
              ¿Estás seguro de eliminar este libro?
            </h5>
            <p style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
              Estás a punto de eliminar <strong>"{form.title}"</strong>
            </p>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9rem' }}>
              Esta acción eliminará permanentemente:
            </p>
            <ul style={{ 
              color: 'rgba(255, 255, 255, 0.7)', 
              textAlign: 'left',
              listStyleType: 'none',
              padding: 0,
              marginBottom: '1rem'
            }}>
              <li className="mb-2 d-flex align-items-center">
  <FaBook className="me-2" style={{ color: '#5d6399' }} />
  El registro del libro
</li>
<li className="mb-2 d-flex align-items-center">
  <FaFileAlt className="me-2" style={{ color: '#5d6399' }} />
  Todos sus detalles y descripción
</li>
<li className="mb-2 d-flex align-items-center">
  <FaTags className="me-2" style={{ color: '#5d6399' }} />
  Las etiquetas asociadas
</li>
<li className="mb-2 d-flex align-items-center">
  <FaBoxes className="me-2" style={{ color: '#5d6399' }} />
  La información de stock
</li>
{selectedImage && (
  <li className="mb-2 d-flex align-items-center">
    <FaImage className="me-2" style={{ color: '#5d6399' }} />
    La imagen de portada
  </li>
)}
</ul>
<p style={{ color: '#ff6b6b', fontWeight: '500', fontSize: '0.95rem' }} className="d-flex align-items-center">
  <FaExclamationTriangle className="me-2" style={{ color: '#ff6b6b' }} />
  Esta acción no se puede deshacer
</p>
          </div>
        </Modal.Body>
        <Modal.Footer style={{
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
          borderTop: '1px solid rgba(74, 78, 107, 0.3)'
        }}>
          <Button 
            variant="secondary" 
            onClick={() => setShowDeleteModal(false)}
            style={{
              backgroundColor: 'rgba(108, 117, 125, 0.3)',
              border: '1px solid rgba(108, 117, 125, 0.5)',
              color: '#ffffff',
              borderRadius: '8px',
              padding: '0.5rem 1.5rem'
            }}
          >
            Cancelar
          </Button>
          <Button 
            variant="danger" 
            onClick={handleDeleteBook}
            disabled={deleteLoading}
            style={{
              background: 'linear-gradient(135deg, #dc3545, #bb2d3b)',
              border: 'none',
              borderRadius: '8px',
              padding: '0.5rem 1.5rem',
              fontWeight: '500'
            }}
          >
            {deleteLoading ? (
              <>
                <Spinner 
                  animation="border" 
                  size="sm" 
                  className="me-2"
                /> 
                Eliminando...
              </>
            ) : (
              <>
                <FaTrash className="me-2" />
                Sí, eliminar libro
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      <div className="d-flex align-items-center justify-content-between mb-4">
        <div className="d-flex align-items-center">
          <div className="me-3 p-2 rounded-3" style={{
            backgroundColor: 'rgba(93, 99, 153, 0.2)',
            border: '1px solid rgba(93, 99, 153, 0.3)'
          }}>
            <FaEdit style={{ color: '#5d6399', fontSize: '1.5rem' }} />
          </div>
          <div>
            <h3 className="mb-0" style={{ color: '#ffffff', fontWeight: '600' }}>
              Editar Libro
            </h3>
            <p className="mb-0 text-muted" style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.6)' }}>
              Modifica los detalles del libro seleccionado
            </p>
          </div>
        </div>
        
        {/* Botón para eliminar libro */}
        <Button
          variant="outline-danger"
          onClick={() => setShowDeleteModal(true)}
          className="d-flex align-items-center"
          style={{
            borderColor: 'rgba(220, 53, 69, 0.5)',
            color: '#ff6b6b',
            borderRadius: '8px',
            padding: '0.5rem 1rem',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(220, 53, 69, 0.1)';
            e.currentTarget.style.borderColor = '#dc3545';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.borderColor = 'rgba(220, 53, 69, 0.5)';
          }}
        >
          <FaTrash className="me-2" />
          Eliminar libro
        </Button>
      </div>

      <Form onSubmit={handleSubmit} className="mt-4">
        <Card className="border-0 mb-4" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '12px'
        }}>
          <Card.Body>
            <h5 className="mb-4" style={{ 
              color: '#ffffff', 
              fontWeight: '500',
              fontSize: '1.1rem'
            }}>
              <FaInfoCircle className="me-2" style={{ color: '#5d6399' }} />
              Información Básica
            </h5>
            
            <Form.Group className="mb-4">
              <Form.Label style={{ 
                color: '#ffffff', 
                fontWeight: '500',
                marginBottom: '0.5rem'
              }}>
                Título del Libro <span style={{ color: '#ff6b6b' }}>*</span>
              </Form.Label>
              <Form.Control
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="Ej: El nombre del viento"
                className="form-control-lg"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(74, 78, 107, 0.4)',
                  color: '#ffffff',
                  fontSize: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px'
                }}
              />
              <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Ingresa el título completo del libro
              </Form.Text>
            </Form.Group>

            <Row className="g-3">
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ 
                    color: '#ffffff', 
                    fontWeight: '500',
                    marginBottom: '0.5rem'
                  }}>
                    Autor <span style={{ color: '#ff6b6b' }}>*</span>
                  </Form.Label>
                  <SearchableSelectAdmin
                    table="author"
                    idField="author_id"
                    textField="name"
                    placeholder="Buscar o crear autor..."
                    value={form.author_id}
                    onChange={(value) => setForm(p => ({ ...p, author_id: value }))}
                    allowCreate={true}
                    inputStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.07)',
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      color: '#ffffff',
                      borderRadius: '10px',
                      '&::placeholder': {
                        color: 'rgba(255, 255, 255, 0.5) !important'
                      }
                    }}
                  />
                  <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                    Selecciona un autor existente o crea uno nuevo
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ 
                    color: '#ffffff', 
                    fontWeight: '500',
                    marginBottom: '0.5rem'
                  }}>
                    Fecha de Publicación <span style={{ color: '#ff6b6b' }}>*</span>
                  </Form.Label>
                  <Form.Control
                    type="date"
                    name="year"
                    value={form.year}
                    onChange={handleChange}
                    required
                    className="form-control-lg"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.07)',
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      color: '#ffffff',
                      fontSize: '1rem',
                      padding: '0.75rem 1rem',
                      borderRadius: '10px'
                    }}
                  />
                  <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                    Fecha en que se publicó el libro
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Card className="border-0 mb-4" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '12px'
        }}>
          <Card.Body>
            <h5 className="mb-4" style={{ 
              color: '#ffffff', 
              fontWeight: '500',
              fontSize: '1.1rem'
            }}>
              <FaTags className="me-2" style={{ color: '#5d6399' }} />
              Clasificación
            </h5>
            
            <Row className="g-3">
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ 
                    color: '#ffffff', 
                    fontWeight: '500',
                    marginBottom: '0.5rem'
                  }}>
                    Categoría <span style={{ color: '#ff6b6b' }}>*</span>
                  </Form.Label>
                  <SearchableSelectAdmin
                    table="category"
                    idField="category_id"
                    textField="name"
                    placeholder="Buscar o crear categoría..."
                    value={form.category_id}
                    onChange={(id) => setForm(p => ({ ...p, category_id: id }))}
                    allowCreate={true}
                    inputStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.07)',
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      color: '#ffffff',
                      borderRadius: '10px',
                      '&::placeholder': {
                        color: 'rgba(255, 255, 255, 0.5) !important'
                      }
                    }}
                  />
                  <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                    Ej: Ficción, Ciencia, Historia, etc.
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label style={{ 
                    color: '#ffffff', 
                    fontWeight: '500',
                    marginBottom: '0.5rem'
                  }}>
                    Editorial <span style={{ color: '#ff6b6b' }}>*</span>
                  </Form.Label>
                  <SearchableSelectAdmin
                    table="publisher"
                    idField="publisher_id"
                    textField="publisher_name"
                    placeholder="Buscar o crear editorial..."
                    value={form.publisher_id}
                    onChange={(id) => setForm(p => ({ ...p, publisher_id: id }))}
                    allowCreate={true}
                    inputStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.07)',
                      border: '1px solid rgba(74, 78, 107, 0.4)',
                      color: '#ffffff',
                      borderRadius: '10px',
                      '&::placeholder': {
                        color: 'rgba(255, 255, 255, 0.5) !important'
                      }
                    }}
                  />
                  <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                    Casa editora del libro
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Card className="border-0 mb-4" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '12px'
        }}>
          <Card.Body>
            <h5 className="mb-4" style={{ 
              color: '#ffffff', 
              fontWeight: '500',
              fontSize: '1.1rem'
            }}>
              <FaAlignLeft className="me-2" style={{ color: '#5d6399' }} />
              Descripción, Etiquetas y Stock
            </h5>
            
            <Form.Group className="mb-4">
              <Form.Label style={{ 
                color: '#ffffff', 
                fontWeight: '500',
                marginBottom: '0.5rem'
              }}>
                Descripción del Libro <span style={{ color: '#ff6b6b' }}>*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                placeholder="Proporciona una descripción detallada del contenido, temática y características del libro..."
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(74, 78, 107, 0.4)',
                  color: '#ffffff',
                  fontSize: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  resize: 'vertical'
                }}
              />
              <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Describe el argumento, temática y características principales
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label style={{ 
                color: '#ffffff', 
                fontWeight: '500',
                marginBottom: '0.5rem'
              }}>
                Etiquetas
              </Form.Label>
              <TagInput
                selectedTags={tags}
                setSelectedTags={setTags}
                searchTags={searchTags}
                createTag={createTag}
                placeholder="Escribe para buscar o crear etiquetas..."
                inputStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(74, 78, 107, 0.4)',
                  color: '#ffffff',
                  borderRadius: '10px',
                  '&::placeholder': {
                    color: 'rgba(255, 255, 255, 0.5) !important'
                  }
                }}
              />
              <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Agrega palabras clave para facilitar la búsqueda
              </Form.Text>
            </Form.Group>

            <Form.Group>
              <Form.Label style={{ 
                color: '#ffffff', 
                fontWeight: '500',
                marginBottom: '0.5rem'
              }}>
                Stock Disponible
              </Form.Label>
              <Form.Control
                type="number"
                min={0}
                name="quantity"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Cantidad de ejemplares disponibles"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.07)',
                  border: '1px solid rgba(74, 78, 107, 0.4)',
                  color: '#ffffff',
                  fontSize: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  maxWidth: '200px'
                }}
              />
              <Form.Text className="text-muted" style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                Número de copias disponibles en inventario
              </Form.Text>
            </Form.Group>
          </Card.Body>
        </Card>

        <Card className="border-0 mb-4" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '12px'
        }}>
          <Card.Body>
            <h5 className="mb-4" style={{ 
              color: '#ffffff', 
              fontWeight: '500',
              fontSize: '1.1rem'
            }}>
              <FaImage className="me-2" style={{ color: '#5d6399' }} />
              Portada del Libro
            </h5>
            
            <Form.Group>
              <Form.Label style={{ 
                color: '#ffffff', 
                fontWeight: '500',
                marginBottom: '0.5rem'
              }}>
                Subir Imagen de Portada
              </Form.Label>
              
              <div className="d-flex flex-column align-items-center">
                <div 
                  className="position-relative mb-3"
                  style={{
                    width: '250px',
                    height: '250px',
                    border: '2px dashed rgba(74, 78, 107, 0.4)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onClick={() => document.getElementById('book-cover-input').click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#5d6399';
                    e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.1)';
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = 'rgba(74, 78, 107, 0.4)';
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = 'rgba(74, 78, 107, 0.4)';
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileChange({ target: { files: e.dataTransfer.files } });
                    }
                  }}
                >
                  {selectedImage ? (
                    <>
                      <img
                        src={selectedImage}
                        alt="Vista previa de portada"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />
                      <div 
                        className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.7)',
                          opacity: 0,
                          transition: 'opacity 0.3s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = 0}
                      >
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveCover();
                          }}
                          className="d-flex align-items-center"
                        >
                          <FaTrash className="me-2" />
                          Eliminar Imagen
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center">
                      <FaCloudUploadAlt style={{ 
                        color: 'rgba(74, 78, 107, 0.6)', 
                        fontSize: '3rem',
                        marginBottom: '1rem'
                      }} />
                      <p style={{ 
                        color: 'rgba(255, 255, 255, 0.7)', 
                        marginBottom: '0.5rem',
                        textAlign: 'center',
                        padding: '0 1rem'
                      }}>
                        Haz clic o arrastra una imagen aquí
                      </p>
                      <p style={{ 
                        color: 'rgba(255, 255, 255, 0.5)', 
                        fontSize: '0.8rem',
                        textAlign: 'center',
                        padding: '0 1rem'
                      }}>
                        Dimensiones recomendadas: 1:1
                      </p>
                    </div>
                  )}
                </div>

                <Form.Control
                  id="book-cover-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                <div className="text-center">
                  <Button
                    variant="outline-secondary"
                    onClick={() => document.getElementById('book-cover-input').click()}
                    className="mb-2"
                    style={{
                      borderColor: 'rgba(74, 78, 107, 0.4)',
                      color: 'rgba(255, 255, 255, 0.8)',
                      borderRadius: '8px'
                    }}
                  >
                    <FaFolderOpen className="me-2" />
                    Seleccionar archivo
                  </Button>
                  <p style={{ 
                    color: 'rgba(255, 255, 255, 0.5)', 
                    fontSize: '0.85rem',
                    marginTop: '0.5rem'
                  }}>
                    Formatos aceptados: JPG, PNG, WEBP • Tamaño máximo: 5MB
                  </p>
                </div>
              </div>
            </Form.Group>
          </Card.Body>
        </Card>

        <div className="d-flex justify-content-between align-items-center mt-4 p-3 rounded-3" style={{
          backgroundColor: 'rgba(93, 99, 153, 0.1)',
          border: '1px solid rgba(93, 99, 153, 0.2)'
        }}>
          <div>
            <h6 className="mb-1" style={{ color: '#ffffff' }}>
              <FaExclamationCircle className="me-2" style={{ color: '#5d6399' }} />
              Campos Requeridos
            </h6>
            <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9rem' }}>
              Los campos marcados con <span style={{ color: '#ff6b6b' }}>*</span> son obligatorios
            </p>
          </div>
          
          <Button 
            variant="primary" 
            type="submit" 
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
              border: 'none',
              borderRadius: '10px',
              padding: '0.75rem 2rem',
              fontWeight: '500',
              fontSize: '1rem',
              transition: 'all 0.3s ease',
              minWidth: '150px'
            }}
            className="shadow-sm"
          >
            {loading ? (
              <>
                <Spinner 
                  animation="border" 
                  size="sm" 
                  className="me-2"
                  style={{ color: '#ffffff' }}
                /> 
                Guardando...
              </>
            ) : (
              <>
                <FaSave className="me-2" />
                Guardar Cambios
              </>
            )}
          </Button>
        </div>

        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Alert
              variant={message.startsWith("✅") ? "success" : "danger"}
              className="mt-4 border-0 rounded-3"
              style={{
                backgroundColor: message.startsWith("✅") 
                  ? 'rgba(40, 167, 69, 0.15)' 
                  : 'rgba(220, 53, 69, 0.15)',
                border: '1px solid',
                borderColor: message.startsWith("✅")
                  ? 'rgba(40, 167, 69, 0.3)'
                  : 'rgba(220, 53, 69, 0.3)',
                color: '#ffffff'
              }}
            >
              <div className="d-flex align-items-center">
                {message.startsWith("✅") ? (
                  <FaCheckCircle className="me-3" style={{ fontSize: '1.2rem', color: '#28a745' }} />
                ) : (
                  <FaExclamationTriangle className="me-3" style={{ fontSize: '1.2rem', color: '#dc3545' }} />
                )}
                <span>{message}</span>
              </div>
            </Alert>
          </motion.div>
        )}
      </Form>

      <style>
        {`
          /* Estilos para placeholders claros */
          input::placeholder,
          textarea::placeholder,
          .form-control::placeholder {
            color: rgba(255, 255, 255, 0.5) !important;
            opacity: 1 !important;
          }
          
          /* Estilo específico para input de fecha */
          input[type="date"]::-webkit-calendar-picker-indicator {
            filter: invert(0.8);
            cursor: pointer;
          }
          
          /* Para inputs con fondo oscuro */
          .form-control:not(:focus)::placeholder {
            color: rgba(255, 255, 255, 0.5) !important;
          }
          
          /* Para inputs de búsqueda */
          .searchable-select-input::placeholder {
            color: rgba(255, 255, 255, 0.5) !important;
          }
          
          /* Para textareas */
          textarea::placeholder {
            color: rgba(255, 255, 255, 0.5) !important;
          }
          
          /* Cuando el input está enfocado */
          .form-control:focus::placeholder {
            color: rgba(255, 255, 255, 0.3) !important;
          }

          /* Estilos para el modal */
          .modal-content {
            background-color: rgba(26, 28, 36, 0.95);
            border: 1px solid rgba(74, 78, 107, 0.3);
            backdrop-filter: blur(10px);
          }

          .modal-header {
            border-bottom: 1px solid rgba(74, 78, 107, 0.3);
          }

          .modal-footer {
            border-top: 1px solid rgba(74, 78, 107, 0.3);
          }

          .btn-close {
            filter: invert(1) grayscale(100%) brightness(200%);
          }
        `}
      </style>
    </motion.div>
  );
}