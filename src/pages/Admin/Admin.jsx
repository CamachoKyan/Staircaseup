import { useState } from "react";
import { Card, Button, Alert, Form, Spinner } from "react-bootstrap";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabaseClient";
import SearchableSelect from "../../components/SearchableSelect";
import {
  FaTrash,
  FaExclamationTriangle,
  FaCheckCircle,
  FaExclamationCircle
} from "react-icons/fa";

export default function Admin() {
  const [entityType, setEntityType] = useState("authors");
  const [selectedItem, setSelectedItem] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const entityConfig = {
    authors: {
      table: "author",
      idField: "author_id",
      textField: "name",
      label: "Autor",
    },
    tags: {
      table: "tags",
      idField: "tag_id",
      textField: "tag_name",
      label: "Etiqueta",
    },
    categories: {
      table: "category",
      idField: "category_id",
      textField: "name",
      label: "Categoría",
    },
    publishers: {
      table: "publisher",
      idField: "publisher_id",
      textField: "publisher_name",
      label: "Editorial",
    },
  };

  const current = entityConfig[entityType];

  const handleDelete = async () => {
    if (!selectedItem) return;

    const confirmDelete = window.confirm(
      `¿Seguro que deseas eliminar "${selectedItem.text}"? Esta acción no se puede deshacer.`
    );

    if (!confirmDelete) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase
      .from(current.table)
      .delete()
      .eq(current.idField, selectedItem.id);

    setLoading(false);

    if (error) {
      setMessage("❌ No se pudo eliminar. Puede estar relacionado con libros.");
    } else {
      setMessage(`✅ ${current.label} eliminado correctamente.`);
      setSelectedItem(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card
        className="border-0 p-4 rounded-4"
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.05)",
          border: "1px solid rgba(74, 78, 107, 0.3)",
        }}
      >
        {/* Header */}
        <div className="d-flex align-items-center mb-4">
          <div
            className="me-3 p-2 rounded-3"
            style={{
              backgroundColor: "rgba(220, 53, 69, 0.15)",
              border: "1px solid rgba(220, 53, 69, 0.3)",
            }}
          >
            <FaExclamationTriangle
              style={{ color: "#dc3545", fontSize: "1.3rem" }}
            />
          </div>

          <div>
            <h4 className="mb-0" style={{ color: "#ffffff", fontWeight: 600 }}>
              Zona Crítica
            </h4>
            <p
              className="mb-0"
              style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.9rem" }}
            >
              Eliminación individual de registros del sistema
            </p>
          </div>
        </div>

        {/* Selector entidad */}
        <Form.Group className="mb-4">
          <Form.Label style={{ color: "#ffffff", fontWeight: 500 }}>
            Tipo de Entidad
          </Form.Label>

          <Form.Select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setSelectedItem(null);
              setMessage("");
            }}
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.07)",
              border: "1px solid rgba(74, 78, 107, 0.4)",
              color: "#ffffff",
              borderRadius: "10px",
            }}
          >
            <option value="authors">Autores</option>
            <option value="tags">Etiquetas</option>
            <option value="categories">Categorías</option>
            <option value="publishers">Editoriales</option>
          </Form.Select>
        </Form.Group>

        {/* SearchableSelect */}
        <Form.Group className="mb-4">
          <Form.Label style={{ color: "#ffffff", fontWeight: 500 }}>
            Seleccionar {current.label}
          </Form.Label>

          <SearchableSelect
            table={current.table}
            idField={current.idField}
            textField={current.textField}
            value={selectedItem}
            onChange={setSelectedItem}
            placeholder={`Buscar ${current.label}...`}
          />
        </Form.Group>

        {/* Warning box */}
        <div
          className="p-3 mb-4 rounded-3"
          style={{
            backgroundColor: "rgba(220, 53, 69, 0.1)",
            border: "1px solid rgba(220, 53, 69, 0.2)",
          }}
        >
          <div className="d-flex align-items-start">
            <FaExclamationCircle
              className="me-2 mt-1"
              style={{ color: "#dc3545" }}
            />
            <small style={{ color: "rgba(255,255,255,0.7)" }}>
              Esta acción eliminará el registro permanentemente. No se puede
              deshacer.
            </small>
          </div>
        </div>

        {/* Delete Button */}
        <Button
          disabled={!selectedItem || loading}
          onClick={handleDelete}
          className="w-100"
          style={{
            background: "linear-gradient(135deg, #dc3545, #a71d2a)",
            border: "none",
            borderRadius: "10px",
            padding: "0.75rem",
            fontWeight: 500,
          }}
        >
          {loading ? (
            <>
              <Spinner animation="border" size="sm" className="me-2" />
              Eliminando...
            </>
          ) : (
            <>
              <FaTrash className="me-2" />
              Eliminar {current.label}
            </>
          )}
        </Button>

        {/* Alert animada */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Alert
              className="mt-4 border-0 rounded-3"
              style={{
                backgroundColor: message.startsWith("✅")
                  ? "rgba(40, 167, 69, 0.15)"
                  : "rgba(220, 53, 69, 0.15)",
                border: "1px solid",
                borderColor: message.startsWith("✅")
                  ? "rgba(40, 167, 69, 0.3)"
                  : "rgba(220, 53, 69, 0.3)",
                color: "#ffffff",
              }}
            >
              <div className="d-flex align-items-center">
                {message.startsWith("✅") ? (
                  <FaCheckCircle
                    className="me-3"
                    style={{ color: "#28a745" }}
                  />
                ) : (
                  <FaExclamationTriangle
                    className="me-3"
                    style={{ color: "#dc3545" }}
                  />
                )}
                <span>{message}</span>
              </div>
            </Alert>
          </motion.div>
        )}
      </Card>
    </motion.div>
  );
}
