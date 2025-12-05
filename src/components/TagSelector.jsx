// src/components/TagSelector.jsx
import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";
import { Spinner } from "react-bootstrap";
import { FaTimes, FaCheck, FaPlus } from "react-icons/fa";

export default function TagSelector({ selectedTags, setSelectedTags }) {
  const [availableTags, setAvailableTags] = useState([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  // Cargar todas las etiquetas disponibles
  useEffect(() => {
    const fetchTags = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("tags")
          .select("tag_id, tag_name")
          .order("tag_name", { ascending: true });

        if (error) throw error;
        setAvailableTags(data || []);
      } catch (err) {
        console.error("Error cargando etiquetas:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTags();
  }, []);

  // Filtrar etiquetas según la búsqueda
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      if (!query.trim()) {
        // Si no hay query, mostrar todas las etiquetas
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("tags")
          .select("tag_id, tag_name")
          .ilike("tag_name", `%${query}%`)
          .order("tag_name")
          .limit(20);

        if (error) throw error;
        
        // Si hay datos, actualizar la lista filtrada
        if (data) {
          setAvailableTags(data);
        }
      } catch (err) {
        console.error("Error buscando etiquetas:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleTagSelect = (tag) => {
    const tagItem = { id: tag.tag_id, text: tag.tag_name };
    
    // Verificar si ya está seleccionada
    const isAlreadySelected = selectedTags.some(t => t.id === tagItem.id);
    
    if (isAlreadySelected) {
      // Si ya está seleccionada, quitarla
      setSelectedTags(selectedTags.filter(t => t.id !== tagItem.id));
    } else {
      // Si no está seleccionada, agregarla
      setSelectedTags([...selectedTags, tagItem]);
    }
    
    // Mantener el dropdown abierto después de seleccionar
    setOpen(true);
  };

  const removeTag = (id) => {
    setSelectedTags(selectedTags.filter(tag => tag.id !== id));
  };

  const handleCreateTag = () => {
    const newTagName = query.trim();
    if (!newTagName) return;

    const newTag = { id: null, text: newTagName };
    
    // Verificar si ya existe (case-insensitive)
    const exists = availableTags.some(tag => 
      tag.tag_name.toLowerCase() === newTagName.toLowerCase()
    );

    if (!exists) {
      setSelectedTags([...selectedTags, newTag]);
    }
    
    setQuery("");
  };

  const isTagSelected = (tagId) => {
    return selectedTags.some(tag => tag.id === tagId);
  };

  return (
    <div ref={containerRef}>
      <label className="form-label mb-2" style={{ 
        color: '#ffffff', 
        fontWeight: '500',
        display: 'block'
      }}>
        Etiquetas
      </label>

      {/* Campo de búsqueda */}
      <div className="position-relative">
        <input
          type="text"
          className="form-control"
          placeholder="Buscar etiquetas..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            color: '#ffffff',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            fontSize: '1rem'
          }}
        />
        
        {loading && (
          <div className="position-absolute" style={{
            right: '10px',
            top: '50%',
            transform: 'translateY(-50%)'
          }}>
            <Spinner animation="border" size="sm" variant="light" />
          </div>
        )}
      </div>

      {/* Lista de etiquetas seleccionadas (chips) */}
      {selectedTags.length > 0 && (
        <div className="mt-3">
          <small className="text-muted mb-2 d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
            Etiquetas seleccionadas:
          </small>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {selectedTags.map((tag) => (
              <div
                key={tag.id || tag.text}
                className="d-flex align-items-center px-3 py-2"
                style={{
                  backgroundColor: 'rgba(93, 99, 153, 0.4)',
                  border: '1px solid rgba(93, 99, 153, 0.6)',
                  color: '#ffffff',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: '500',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.4)';
                }}
              >
                <span>{tag.text}</span>
                <button
                  type="button"
                  className="btn-close btn-close-white ms-2"
                  onClick={() => removeTag(tag.id)}
                  style={{
                    transform: 'scale(0.7)',
                    opacity: 0.8
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.opacity = '1';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.opacity = '0.8';
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dropdown de etiquetas disponibles */}
      {open && (
        <div style={{
          position: 'relative',
          zIndex: 9999,
          maxHeight: '250px', // Muestra aproximadamente 3 etiquetas
          overflowY: 'auto',
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          border: '1px solid rgba(74, 78, 107, 0.4)',
          borderRadius: '10px',
          marginTop: '5px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(10px)'
        }}>
          {loading ? (
            <div className="text-center py-3">
              <Spinner animation="border" size="sm" variant="light" />
              <span className="ms-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                Cargando etiquetas...
              </span>
            </div>
          ) : availableTags.length === 0 ? (
            <div className="py-3 px-3" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
              No hay etiquetas disponibles
            </div>
          ) : (
            <ul className="list-unstyled mb-0">
              {availableTags.map((tag) => {
                const isSelected = isTagSelected(tag.tag_id);
                
                return (
                  <li
                    key={tag.tag_id}
                    onClick={() => handleTagSelect(tag)}
                    style={{
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.9)',
                      backgroundColor: isSelected ? 'rgba(93, 99, 153, 0.4)' : 'transparent',
                      transition: 'all 0.2s ease',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                    className="hover-effect"
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <span>{tag.tag_name}</span>
                    {isSelected && (
                      <FaCheck style={{ fontSize: '0.9rem', opacity: 0.8 }} />
                    )}
                  </li>
                );
              })}
              
              {/* Opción para crear nueva etiqueta */}
              {query.trim() && (
                <li
                  onClick={handleCreateTag}
                  style={{
                    padding: '0.75rem 1rem',
                    cursor: 'pointer',
                    color: '#5d6399',
                    fontWeight: '500',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  className="hover-effect"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <FaPlus className="me-2" style={{ fontSize: '0.9rem' }} />
                  Crear "{query.trim()}"
                </li>
              )}
            </ul>
          )}
          
          {/* Indicador de scroll si hay muchas etiquetas */}
          {availableTags.length > 5 && (
            <div className="text-center py-2 border-top" style={{ 
              borderColor: 'rgba(255, 255, 255, 0.1)',
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '0.8rem'
            }}>
              Desplázate para ver más etiquetas
            </div>
          )}
        </div>
      )}

      {/* Contador de etiquetas */}
      <div className="mt-2" style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.85rem' }}>
        {selectedTags.length} de {availableTags.length} etiquetas seleccionadas
      </div>
    </div>
  );
}