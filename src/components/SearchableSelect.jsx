// src/components/SearchableSelect.jsx - Versión corregida
import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";
import { Spinner } from "react-bootstrap";
import { FaCheck } from "react-icons/fa";

export default function SearchableSelect({
  table,
  idField,
  textField,
  value,
  onChange,
  placeholder = "",
  pageLimit = 12,
  allowCreate = false,
  inputStyle = {},
  className = "",
  showAllOnEmpty = true
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Cargar todos los elementos inicialmente
  useEffect(() => {
    const fetchAllItems = async () => {
      setInitialLoading(true);
      try {
        const { data, error } = await supabase
          .from(table)
          .select(`${idField}, ${textField}`)
          .order(textField, { ascending: true });

        if (error) throw error;
        setAllItems(data || []);
        setResults(data || []);
      } catch (err) {
        console.error("Error cargando elementos:", err);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchAllItems();
  }, [table, idField, textField]);

  // Inicializar con el valor actual
  useEffect(() => {
    if (!value) {
      setQuery("");
      return;
    }

    if (typeof value === "object" && (value.id || value.text)) {
      setQuery(value.text ?? "");
      return;
    }

    // Buscar el texto correspondiente al ID
    const findItemText = async () => {
      try {
        const { data } = await supabase
          .from(table)
          .select(textField)
          .eq(idField, value)
          .single();

        if (data) {
          setQuery(data[textField] || "");
        }
      } catch (err) {
        console.error("Error cargando valor inicial:", err);
        setQuery("");
      }
    };

    findItemText();
  }, [value, table, idField, textField]);

  // Buscar resultados con debounce
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      const q = query.trim();
      
      if (!q && showAllOnEmpty) {
        setResults(allItems);
        setOpen(true);
        return;
      }

      setLoading(true);
      
      try {
        let qb = supabase
          .from(table)
          .select(`${idField}, ${textField}`)
          .order(textField, { ascending: true })
          .limit(pageLimit);

        if (q) {
          qb = qb.ilike(textField, `%${q}%`);
        }

        const { data, error } = await qb;
        
        if (error) throw error;
        
        setResults(data || []);
        setOpen(true);
      } catch (err) {
        console.error("Error buscando resultados:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query, table, idField, textField, pageLimit, showAllOnEmpty, allItems]);

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Ajustar posición del dropdown si se sale de la pantalla
  useEffect(() => {
    if (!open || !dropdownRef.current || !containerRef.current) return;

    const adjustDropdownPosition = () => {
      const dropdown = dropdownRef.current;
      const container = containerRef.current;
      const input = inputRef.current;

      if (!dropdown || !container || !input) return;

      // Resetear posición
      dropdown.style.top = "100%";
      dropdown.style.bottom = "auto";
      dropdown.style.left = "0";
      dropdown.style.right = "0";
      dropdown.style.maxHeight = "250px";

      // Obtener dimensiones
      const containerRect = container.getBoundingClientRect();
      const dropdownHeight = dropdown.offsetHeight;
      const viewportHeight = window.innerHeight;

      // Si el dropdown se sale por abajo, mostrarlo arriba
      if (containerRect.bottom + dropdownHeight > viewportHeight - 20) {
        // Verificar si hay suficiente espacio arriba
        if (containerRect.top > dropdownHeight) {
          dropdown.style.top = "auto";
          dropdown.style.bottom = "100%";
          dropdown.style.maxHeight = `${Math.min(250, containerRect.top - 20)}px`;
        } else {
          // Si no hay espacio arriba, limitar altura
          dropdown.style.maxHeight = `${viewportHeight - containerRect.bottom - 20}px`;
        }
      }
    };

    // Ajustar después de que se renderice el dropdown
    setTimeout(adjustDropdownPosition, 0);

    // Re-ajustar en redimensionamiento
    window.addEventListener("resize", adjustDropdownPosition);
    return () => window.removeEventListener("resize", adjustDropdownPosition);
  }, [open, results.length]);

  const handleSelect = (item) => {
    const newItem = { 
      id: item[idField], 
      text: item[textField] 
    };
    
    setQuery(item[textField]);
    setOpen(false);
    onChange(newItem);
  };

  const handleCreate = () => {
    const text = query.trim();
    if (!text) return;

    const newItem = { id: null, text };
    setOpen(false);
    onChange(newItem);
  };

  const clearSelection = () => {
    setQuery("");
    onChange(null);
    inputRef.current?.focus();
  };

  const isSelected = (item) => {
    if (!value) return false;
    
    if (typeof value === 'object') {
      return value.id === item[idField];
    }
    
    return value === item[idField];
  };

  return (
    <div 
      ref={containerRef} 
      className={`searchable-select position-relative ${className}`}
      style={{ width: '100%' }}
    >
      <div className="position-relative">
        <input
          ref={inputRef}
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={query}
          onFocus={() => {
            if (query.trim() || showAllOnEmpty) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim() || showAllOnEmpty) {
              setOpen(true);
            } else {
              setOpen(false);
            }
          }}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            color: '#ffffff',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            fontSize: '1rem',
            width: '100%',
            ...inputStyle
          }}
        />
        
        {/* Botón de limpiar */}
        {value && (
          <button
            type="button"
            className="btn-close btn-close-white position-absolute"
            onClick={clearSelection}
            style={{
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.7rem',
              opacity: 0.7,
              zIndex: 1
            }}
          />
        )}
        
        {/* Loading indicator */}
        {loading && (
          <div className="position-absolute" style={{
            right: value ? '35px' : '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 1
          }}>
            <Spinner animation="border" size="sm" variant="light" />
          </div>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div 
          ref={dropdownRef}
          className="searchable-dropdown"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1050, // Aumentar z-index
            maxHeight: '250px',
            overflowY: 'auto',
            backgroundColor: 'rgba(20, 21, 25, 0.98)', // Mayor opacidad
            border: '1px solid rgba(74, 78, 107, 0.6)',
            borderRadius: '10px',
            marginTop: '5px',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(10px)'
          }}
        >
          {initialLoading ? (
            <div className="text-center py-3">
              <Spinner animation="border" size="sm" variant="light" />
              <span className="ms-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                Cargando...
              </span>
            </div>
          ) : results.length === 0 ? (
            <div className="py-3 px-3" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
              {query.trim() ? 'No se encontraron resultados' : 'No hay elementos disponibles'}
            </div>
          ) : (
            <ul className="list-unstyled mb-0">
              {results.map((item) => {
                const selected = isSelected(item);
                
                return (
                  <li
                    key={item[idField]}
                    onClick={() => handleSelect(item)}
                    style={{
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      color: selected ? '#ffffff' : 'rgba(255, 255, 255, 0.9)',
                      backgroundColor: selected ? 'rgba(93, 99, 153, 0.4)' : 'transparent',
                      transition: 'all 0.2s ease',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                    className="hover-effect"
                    onMouseEnter={(e) => {
                      if (!selected) {
                        e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!selected) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <span>{item[textField]}</span>
                    {selected && (
                      <FaCheck style={{ fontSize: '0.9rem', opacity: 0.8 }} />
                    )}
                  </li>
                );
              })}
              
              {/* Opción para crear nuevo */}
              {allowCreate && query.trim() && (
                <li
                  onClick={handleCreate}
                  style={{
                    padding: '0.75rem 1rem',
                    cursor: 'pointer',
                    color: '#5d6399',
                    fontWeight: '500',
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    transition: 'all 0.2s ease'
                  }}
                  className="hover-effect"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(93, 99, 153, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <span className="d-flex align-items-center">
                    <span style={{ marginRight: '8px' }}>+</span>
                    Crear "{query.trim()}"
                  </span>
                </li>
              )}
            </ul>
          )}
          
          {/* Indicador de scroll si hay muchos elementos */}
          {results.length > 5 && (
            <div className="text-center py-2 border-top" style={{ 
              borderColor: 'rgba(255, 255, 255, 0.1)',
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '0.8rem'
            }}>
              Desplázate para ver más opciones
            </div>
          )}
        </div>
      )}
    </div>
  );
}