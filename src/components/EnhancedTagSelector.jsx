// src/components/EnhancedTagSelector.jsx
import { useState, useEffect } from "react";
import { Form, Badge, Button } from "react-bootstrap";
import { FaTags, FaPlus, FaTimes, FaSearch } from 'react-icons/fa';
import { motion, AnimatePresence } from "framer-motion";

export default function EnhancedTagSelector({ tags, selectedTags, setSelectedTags }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredTags, setFilteredTags] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Filtrar tags según la búsqueda
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredTags(tags.slice(0, 10)); // Mostrar solo los primeros 10
      return;
    }

    const filtered = tags.filter(tag =>
      tag.tag_name.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 10); // Limitar a 10 resultados
    
    setFilteredTags(filtered);
  }, [searchQuery, tags]);

  const handleSelectTag = (tag) => {
    // Verificar si ya está seleccionado
    if (selectedTags.some(selected => selected.id === tag.tag_id)) {
      return;
    }

    // Añadir a los seleccionados
    setSelectedTags([
      ...selectedTags,
      { id: tag.tag_id, text: tag.tag_name }
    ]);
    
    setSearchQuery("");
    setShowDropdown(false);
  };

  const removeTag = (id) => {
    setSelectedTags(selectedTags.filter(tag => tag.id !== id));
  };

  const handleCreateNew = () => {
    if (!searchQuery.trim()) return;

    // Verificar si ya existe
    const existingTag = tags.find(tag => 
      tag.tag_name.toLowerCase() === searchQuery.toLowerCase()
    );

    if (existingTag) {
      handleSelectTag(existingTag);
      return;
    }

    // Crear nuevo tag (temporalmente, hasta que se guarde en la BD)
    const newTag = {
      id: `temp_${Date.now()}`,
      text: searchQuery.trim()
    };

    setSelectedTags([...selectedTags, newTag]);
    setSearchQuery("");
    setShowDropdown(false);
  };

  return (
    <div className="position-relative">
      {/* Input de búsqueda */}
      <div className="input-group">
        <span className="input-group-text" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.07)',
          border: '1px solid rgba(74, 78, 107, 0.4)',
          borderRight: 'none',
          color: 'rgba(255, 255, 255, 0.6)'
        }}>
          <FaSearch />
        </span>
        <Form.Control
          type="text"
          placeholder="Buscar etiquetas..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.07)',
            border: '1px solid rgba(74, 78, 107, 0.4)',
            borderLeft: 'none',
            color: '#ffffff',
            borderRadius: '0 8px 8px 0'
          }}
        />
      </div>

      {/* Tags seleccionados */}
      {selectedTags.length > 0 && (
        <div className="mt-3">
          <small className="d-block mb-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Etiquetas seleccionadas:
          </small>
          <div className="d-flex flex-wrap gap-2">
            {selectedTags.map(tag => (
              <Badge 
                key={tag.id}
                className="d-flex align-items-center px-3 py-2"
                style={{
                  backgroundColor: 'rgba(93, 99, 153, 0.3)',
                  border: '1px solid rgba(93, 99, 153, 0.5)',
                  color: '#e2e3ff',
                  borderRadius: '20px',
                  fontSize: '0.85rem'
                }}
              >
                <FaTags className="me-2" style={{ fontSize: '0.8rem' }} />
                {tag.text}
                <Button
                  variant="link"
                  className="p-0 ms-2"
                  onClick={() => removeTag(tag.id)}
                  style={{
                    color: '#e2e3ff',
                    minWidth: 'auto',
                    padding: '0'
                  }}
                >
                  <FaTimes style={{ fontSize: '0.8rem' }} />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Dropdown de sugerencias */}
      <AnimatePresence>
        {showDropdown && searchQuery && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="position-absolute w-100 mt-1"
            style={{
              zIndex: 1000,
              backgroundColor: 'rgba(20, 21, 25, 0.95)',
              border: '1px solid rgba(74, 78, 107, 0.5)',
              borderRadius: '12px',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
              maxHeight: '300px',
              overflowY: 'auto'
            }}
          >
            {/* Opción para crear nuevo */}
            {filteredTags.length === 0 && searchQuery.trim() && (
              <div
                className="p-3 border-bottom"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onClick={handleCreateNew}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div className="d-flex align-items-center">
                  <FaPlus className="me-3" style={{ color: '#5d6399' }} />
                  <div>
                    <div className="text-light">Crear nueva etiqueta</div>
                    <small className="text-muted">"{searchQuery}"</small>
                  </div>
                </div>
              </div>
            )}

            {/* Lista de tags sugeridos */}
            {filteredTags.map(tag => (
              <div
                key={tag.tag_id}
                className="p-3 border-bottom"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onClick={() => handleSelectTag(tag)}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div className="d-flex align-items-center">
                  <FaTags className="me-3" style={{ color: '#5d6399' }} />
                  <span className="text-light">{tag.tag_name}</span>
                  {selectedTags.some(selected => selected.id === tag.tag_id) && (
                    <Badge className="ms-auto" bg="success" style={{ fontSize: '0.7rem' }}>
                      Seleccionado
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cerrar dropdown al hacer clic fuera */}
      {showDropdown && (
        <div
          className="position-fixed"
          style={{
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999
          }}
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}