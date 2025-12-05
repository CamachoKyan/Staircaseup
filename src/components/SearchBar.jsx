// src/components/SearchBar.jsx
import { Form, Button, InputGroup } from "react-bootstrap";
import { FaSearch, FaTimes } from "react-icons/fa";

export default function SearchBar({ query, setQuery, onSearch, loading }) {
  const handleClear = () => {
    setQuery("");
    if (onSearch) onSearch();
  };

  return (
    <div className="mb-4">
      <InputGroup className="shadow-lg" style={{
        borderRadius: '12px',
        overflow: 'hidden'
      }}>
        <Form.Control
          type="search"
          placeholder="Buscar libros por título, autor, categoría..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.07)',
            border: '1px solid rgba(74, 78, 107, 0.4)',
            borderRight: 'none',
            color: '#ffffff',
            fontSize: '1rem',
            padding: '0.875rem 1.25rem',
            borderRadius: '12px 0 0 12px'
          }}
        />
        
        {query && (
          <Button
            variant="outline-secondary"
            onClick={handleClear}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.4)',
              borderLeft: 'none',
              borderRight: 'none',
              color: 'rgba(255, 255, 255, 0.7)',
              borderRadius: '0'
            }}
          >
            <FaTimes />
          </Button>
        )}
        
        <Button
          variant="primary"
          onClick={onSearch}
          disabled={loading}
          className="px-4"
          style={{
            background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
            border: 'none',
            borderRadius: '0 12px 12px 0',
            fontWeight: '500',
            fontSize: '1rem'
          }}
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2"></span>
              Buscando...
            </>
          ) : (
            <>
              <FaSearch className="me-2" />
              Buscar
            </>
          )}
        </Button>
      </InputGroup>
    
    </div>
  );
}