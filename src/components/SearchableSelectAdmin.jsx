// src/components/SearchableSelect.jsx
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../lib/supabaseClient";
import { Spinner } from "react-bootstrap";
import { FaCheck } from "react-icons/fa";
import { useLayoutEffect } from "react";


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
  showAllOnEmpty = true,
  autoSaveOnBlur = true // guardar automáticamente al perder foco
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasFocus, setHasFocus] = useState(false);

  const debounceRef = useRef(null);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Cargar todos los elementos inicialmente
  useEffect(() => {
    let mounted = true;
    const fetchAllItems = async () => {
      setInitialLoading(true);
      try {
        const { data, error } = await supabase
          .from(table)
          .select(`${idField}, ${textField}`)
          .order(textField, { ascending: true });

        if (error) throw error;
        if (!mounted) return;
        setAllItems(data || []);
        setResults(data || []);
      } catch (err) {
        console.error("Error cargando elementos:", err);
      } finally {
        if (mounted) setInitialLoading(false);
      }
    };

    fetchAllItems();
    return () => { mounted = false; };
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

  // Función para guardar el valor actual en el formulario (sin crear DB)
  const saveCurrentValue = () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      onChange(null);
      return;
    }

    const existingItem = allItems.find(item =>
      item[textField].toLowerCase() === trimmedQuery.toLowerCase()
    );

    if (existingItem) {
      onChange({ id: existingItem[idField], text: existingItem[textField] });
    } else {
      // marcar como nuevo (se creará en submit)
      onChange({ id: null, text: trimmedQuery });
    }
  };

  // Buscar resultados con debounce (solo buscar si user ha interactuado: hasFocus o escribió)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      const q = query.trim();

      // Si no hay query y showAllOnEmpty está activo, solo mostrar si el input tiene foco
      if (!q && showAllOnEmpty) {
        setResults(allItems);
        if (hasFocus) setOpen(true);
        return;
      }

      // si no hay query y no mostrar todo, limpiar y cerrar
      if (!q) {
        setResults([]);
        setOpen(false);
        return;
      }

      // buscar solo si hay texto
      setLoading(true);

      try {
        let qb = supabase
          .from(table)
          .select(`${idField}, ${textField}`)
          .order(textField, { ascending: true })
          .limit(pageLimit);

        qb = qb.ilike(textField, `%${q}%`);

        const { data, error } = await qb;
        if (error) throw error;

        setResults(data || []);
        if (hasFocus) setOpen(true);
      } catch (err) {
        console.error("Error buscando resultados:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query, table, idField, textField, pageLimit, showAllOnEmpty, allItems, hasFocus]);

  // Cerrar dropdown al hacer clic fuera (considera portal)
  useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        if (autoSaveOnBlur && hasFocus) {
          saveCurrentValue();
        }
        setOpen(false);
        setHasFocus(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [hasFocus, query, autoSaveOnBlur]);

  useLayoutEffect(() => {
  if (!open || !dropdownRef.current) return;

  const updatePosition = () => {
    const style = calculateDropdownStyle();
    if (!style) return;

    const el = dropdownRef.current;

    Object.entries(style).forEach(([key, value]) => {
      el.style[key] = typeof value === "number" ? `${value}px` : value;
    });
  };

  // posición inicial (sin lag)
  updatePosition();

  window.addEventListener("scroll", updatePosition, true);
  window.addEventListener("resize", updatePosition);

  return () => {
    window.removeEventListener("scroll", updatePosition, true);
    window.removeEventListener("resize", updatePosition);
  };
}, [open]);


  // Reposicionar dropdown (fixed) cuando esté abierto
  const calculateDropdownStyle = () => {
    if (!containerRef.current) return null;

    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const preferredHeight = 250;
    const topGap = 6;

    const style = {
      position: "fixed",
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
      maxHeight: `${preferredHeight}px`,
      overflowY: "auto",
      backgroundColor: "rgba(20, 21, 25, 0.98)",
      border: "1px solid rgba(74, 78, 107, 0.6)",
      borderRadius: "10px",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
      backdropFilter: "blur(10px)"
    };

    if (spaceBelow > preferredHeight + 20) {
      style.top = rect.bottom + topGap;
    } else {
      // colocar arriba si hay más espacio
      const spaceAbove = rect.top;
      if (spaceAbove > preferredHeight + 20) {
        style.bottom = viewportHeight - rect.top + topGap;
      } else {
        // ajustar altura si no hay suficiente en ninguno
        const maxH = Math.max(spaceBelow - 20, rect.top - 20, 100);
        style.top = rect.bottom + topGap;
        style.maxHeight = `${maxH}px`;
      }
    }

    return style;
  };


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

    // SOLO informar al formulario (no crear en BD aquí)
    onChange({ id: null, text });
    setOpen(false);
  };

  const clearSelection = () => {
    setQuery("");
    onChange(null);
    inputRef.current?.focus();
  };

  const isSelected = (item) => {
    if (!value) return false;
    if (typeof value === "object") {
      return value.id === item[idField];
    }
    return value === item[idField];
  };

  const handleInputBlur = () => {
    // delay para permitir clics en dropdown
    setTimeout(() => {
      if (autoSaveOnBlur && !open) {
        saveCurrentValue();
      }
      setHasFocus(false);
    }, 120);
  };

  const handleInputFocus = () => {
    setHasFocus(true);
    // solo abrir si ya hay texto (evita abrir al enfocar sin escribir)
    if (query.trim()) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`searchable-select position-relative ${className}`}
      style={{ width: "100%" }}
    >
      <div className="position-relative">
        <input
          ref={inputRef}
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={query}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onChange={(e) => {
            setQuery(e.target.value);
            // abrir solo cuando hay texto
            if (e.target.value.trim()) setOpen(true);
            else setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              saveCurrentValue();
              setOpen(false);
              inputRef.current?.blur();
            }
            if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(74, 78, 107, 0.3)",
            color: "#ffffff",
            borderRadius: "10px",
            padding: "0.75rem 1rem",
            fontSize: "1rem",
            width: "100%",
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
              right: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              fontSize: "0.7rem",
              opacity: 0.7,
              zIndex: 1
            }}
          />
        )}

        {/* Loading indicator */}
        {loading && (
          <div
            className="position-absolute"
            style={{
              right: value ? "35px" : "10px",
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 1
            }}
          >
            <Spinner animation="border" size="sm" variant="light" />
          </div>
        )}
      </div>

      {/* Dropdown renderizado en portal para evitar stacking context issues */}
      {open &&
        createPortal(
          <div
            ref={dropdownRef}
            className="searchable-dropdown"
            style={{ display: open ? "block" : "none" }}

          >
            {initialLoading ? (
              <div className="text-center py-3">
                <Spinner animation="border" size="sm" variant="light" />
                <span className="ms-2" style={{ color: "rgba(255,255,255,0.7)" }}>
                  Cargando...
                </span>
              </div>
            ) : results.length === 0 && query.trim() ? (
              <div
                className="py-3 px-3 hover-effect"
                style={{ cursor: "pointer", color: "#5d6399" }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleCreate}
              >
                ➕ Guardar "{query.trim()}"
              </div>
            ) : (
              <ul className="list-unstyled mb-0">
                {results.map((item) => {
                  const selected = isSelected(item);

                  return (
                    <li
                      key={item[idField]}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelect(item)}
                      style={{
                        padding: "0.75rem 1rem",
                        cursor: "pointer",
                        color: selected ? "#ffffff" : "rgba(255, 255, 255, 0.9)",
                        backgroundColor: selected ? "rgba(93, 99, 153, 0.4)" : "transparent",
                        transition: "all 0.2s ease",
                        borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between"
                      }}
                      className="hover-effect"
                      onMouseEnter={(e) => {
                        if (!selected) e.currentTarget.style.backgroundColor = "rgba(93, 99, 153, 0.2)";
                      }}
                      onMouseLeave={(e) => {
                        if (!selected) e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <span>{item[textField]}</span>
                      {selected && <FaCheck style={{ fontSize: "0.9rem", opacity: 0.8 }} />}
                    </li>
                  );
                })}

                {/* Opción para crear nuevo (solo si no hay resultados exactos) */}
                {allowCreate &&
                  query.trim() &&
                  !results.some(item => item[textField].toLowerCase() === query.trim().toLowerCase()) && (
                    <li
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={handleCreate}
                      style={{
                        padding: "0.75rem 1rem",
                        cursor: "pointer",
                        color: "#5d6399",
                        fontWeight: "500",
                        borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                        transition: "all 0.2s ease"
                      }}
                      className="hover-effect"
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(93, 99, 153, 0.2)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
                    >
                      <span className="d-flex align-items-center">
                        <span style={{ marginRight: "8px" }}>+</span>
                        Crear "{query.trim()}"
                      </span>
                    </li>
                  )}
              </ul>
            )}

            {/* Indicador de scroll si hay muchos elementos */}
            {results.length > 5 && (
              <div className="text-center py-2 border-top" style={{
                borderColor: "rgba(255, 255, 255, 0.1)",
                color: "rgba(255, 255, 255, 0.5)",
                fontSize: "0.8rem"
              }}>
                Desplázate para ver más opciones
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
