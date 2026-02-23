import { useState, useEffect } from "react";
import { Form, Button, Alert, Row, Col, Spinner, Card} from "react-bootstrap";
import { useBooks } from "../hooks/useBooks";
import { supabase } from "../lib/supabaseClient";
import SearchableSelectAdmin from "../components/SearchableSelectAdmin";
import { useTags } from "../hooks/useTags";
import TagInput from "../components/TagInput";
import { FaBookMedical, FaInfoCircle, FaTags, FaAlignLeft, FaImage, FaCloudUploadAlt, FaExclamationCircle, FaSave, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { FaTrash, FaFolderOpen } from 'react-icons/fa';

export default function ManageBooks() {
  const { addBook, loading } = useBooks();
  
  const { tagOptions, searchTags, createTag } = useTags();
  const [tags, setTags] = useState([]);
  
  const [form, setForm] = useState({
    title: "",
    author_id: "",
    year: "",
    category_id: "",
    publisher_id: "",
    description: "",
    coverFile: null,
  });

  const [selectedImage, setSelectedImage] = useState(null);

  const [message, setMessage] = useState("");
  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [publishers, setPublishers] = useState([]);

  const resolveEntity = async (table, idField, textField, value) => {
  if (value.id) return value.id;

  const { data, error } = await supabase
    .from(table)
    .insert({ [textField]: value.text })
    .select(idField)
    .single();

  if (error) throw error;
  return data[idField];
};


  // 🧾 Cargar opciones de selects (autores, categorías, publishers)
  useEffect(() => {
    const fetchLists = async () => {
      try {
        const [{ data: authorsData }, { data: categoriesData }, { data: publishersData }] = await Promise.all([
          supabase.schema("public").from("author").select("author_id, name"),
          supabase.schema("public").from("category").select("category_id, name"),
          supabase.schema("public").from("publisher").select("publisher_id, publisher_name"),
        ]);

        setAuthors(authorsData || []);
        setCategories(categoriesData || []);
        setPublishers(publishersData || []);
      } catch (err) {
        console.error("Error cargando listas:", err);
      }
    };
    fetchLists();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    if (file) {
      setForm((prev) => ({ ...prev, coverFile: file }));
      const imageUrl = URL.createObjectURL(file);
      setSelectedImage(imageUrl);
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setMessage("");

  try {
    await addBook({
      ...form,
      tags: tags   // <---- AQUI SE AGREGA ❤️
    });

    setMessage("✅ Libro añadido con éxito");

    // resetear form
    setForm({
      title: "",
      author_id: "",
      year: "",
      category_id: "",
      publisher_id: "",
      description: "",
      coverFile: null,
    });

    // reset tags
    setTags([]);

    // reset file input
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) fileInput.value = "";
  } catch (err) {
    console.error("Error en handleSubmit:", err);
    setMessage(`❌ Error al añadir libro: ${err.message || err}`);
  }
};


return (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
  >
    <div className="d-flex align-items-center mb-4">
      <div className="me-3 p-2 rounded-3" style={{
        backgroundColor: 'rgba(93, 99, 153, 0.2)',
        border: '1px solid rgba(93, 99, 153, 0.3)'
      }}>
        <FaBookMedical style={{ color: '#5d6399', fontSize: '1.5rem' }} />
      </div>
      <div>
        <h3 className="mb-0" style={{ color: '#ffffff', fontWeight: '600' }}>
          Añadir Nuevo Libro
        </h3>
        <p className="mb-0 text-muted" style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.6)' }}>
          Completa los detalles del libro para agregarlo a la biblioteca
        </p>
      </div>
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
                  placeholderStyle={{
                    color: 'rgba(255, 255, 255, 0.5)'
                  }}
                  value={form.author_id}
                  onChange={(id) => setForm((p) => ({ ...p, author_id: id }))}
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
                  placeholderStyle={{
                    color: 'rgba(255, 255, 255, 0.5)'
                  }}
                  value={form.category_id}
                  onChange={(id) => setForm((p) => ({ ...p, category_id: id }))}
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
                  placeholderStyle={{
                    color: 'rgba(255, 255, 255, 0.5)'
                  }}
                  value={form.publisher_id}
                  onChange={(id) => setForm((p) => ({ ...p, publisher_id: id }))}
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
            Descripción y Etiquetas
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

          <Form.Group>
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
              tagOptions={tagOptions}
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
              Agrega palabras clave para facilitar la búsqueda (ej: "fantasía", "clásico", "best-seller")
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
              {/* Contenedor cuadrado para la imagen */}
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
                    {/* Overlay para eliminar la imagen */}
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
                          setSelectedImage(null);
                          if (handleFileChange) {
                            handleFileChange({ target: { files: null } });
                          }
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
              Guardar Libro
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

    {/* Agrega este CSS global para los placeholders */}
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
      `}
    </style>
  </motion.div>
);
}
