import { useEffect, useState } from "react";
import { 
  Table, 
  Spinner, 
  Form, 
  Button, 
  Badge, 
  InputGroup, 
  Modal,
  Alert
} from "react-bootstrap";
import { supabase } from "../../lib/supabaseClient";
import { motion } from "framer-motion";
import { 
  FaSearch, 
  FaUserEdit, 
  FaEye, 
  FaTrash, 
  FaFilter,
  FaSync,
  FaCog,
  FaUserShield,
  FaUserGraduate,
  FaUser,
  FaTimes,
  FaBook,
  FaUsers
} from 'react-icons/fa';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [newRole, setNewRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const roles = [
    { value: "Alumno", label: "Alumno", icon: <FaUserGraduate />, color: "primary" },
    { value: "Bibliotecario", label: "Bibliotecario", icon: <FaBook />, color: "warning" },
    { value: "Admin", label: "Administrador", icon: <FaUserShield />, color: "danger" }
  ];

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .schema("users")
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      setUsers(data || []);
      setFilteredUsers(data || []);
      setMessage({ type: "", text: "" });
    } catch (err) {
      console.error("Error cargando usuarios:", err);
      setMessage({ type: "danger", text: "Error al cargar usuarios" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filtrar usuarios según búsqueda y filtros
  useEffect(() => {
    let filtered = users;

    // Filtrar por búsqueda
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(user =>
        user.first_name?.toLowerCase().includes(query) ||
        user.last_name?.toLowerCase().includes(query) ||
        user.role?.toLowerCase().includes(query) ||
        user.id?.toLowerCase().includes(query)
      );
    }

    // Filtrar por rol
    if (roleFilter !== "all") {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    setFilteredUsers(filtered);
  }, [searchQuery, roleFilter, users]);

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setEditingUser({ ...user });
    setNewRole(user.role);
    setShowEditModal(true);
  };

 const handleSaveChanges = async () => {
  if (!editingUser || !newRole) return;

  try {
    setSaving(true);
    
    // Verificar que el rol sea válido según el type user_role
    const validRoles = ["Admin", "Bibliotecario", "Alumno"];
    if (!validRoles.includes(newRole)) {
      throw new Error("Rol no válido");
    }

    // Usar función RPC para actualizar el rol
    const { data, error } = await supabase.rpc(
      "update_user_role",
      {
        user_id: editingUser.id,
        new_role: newRole
      }
    );

    if (error) throw error;

    // Actualizar lista localmente
    setUsers(users.map(user => 
      user.id === editingUser.id ? { ...user, role: newRole } : user
    ));

    setMessage({ 
      type: "success", 
      text: "Rol actualizado correctamente" 
    });
    setShowEditModal(false);
    
    // Ocultar mensaje después de 3 segundos
    setTimeout(() => setMessage({ type: "", text: "" }), 3000);
  } catch (err) {
    console.error("Error actualizando usuario:", err);
    setMessage({ 
      type: "danger", 
      text: `Error al actualizar el rol: ${err.message}` 
    });
  } finally {
    setSaving(false);
  }
};

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    try {
      // Aquí implementarías la lógica para eliminar el usuario
      // Nota: Por seguridad, normalmente no se eliminan usuarios directamente
      // Se podría desactivar o marcar como inactivo
      
      setMessage({ 
        type: "info", 
        text: `Usuario ${selectedUser.first_name} marcado para eliminación` 
      });
      setShowDeleteModal(false);
      
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (err) {
      console.error("Error eliminando usuario:", err);
      setMessage({ type: "danger", text: "Error al procesar la eliminación" });
    }
  };

  const getRoleBadge = (role) => {
    const roleConfig = roles.find(r => r.value === role);
    if (!roleConfig) return null;

    return (
      <Badge 
        className="px-3 py-2 d-inline-flex align-items-center"
        style={{
          backgroundColor: roleConfig.color === "primary" 
            ? 'rgba(13, 110, 253, 0.2)' 
            : roleConfig.color === "warning"
            ? 'rgba(255, 193, 7, 0.2)'
            : 'rgba(220, 53, 69, 0.2)',
          border: `1px solid ${
            roleConfig.color === "primary" 
              ? 'rgba(13, 110, 253, 0.4)' 
              : roleConfig.color === "warning"
              ? 'rgba(255, 193, 7, 0.4)'
              : 'rgba(220, 53, 69, 0.4)'
          }`,
          color: roleConfig.color === "primary" 
            ? '#0d6efd' 
            : roleConfig.color === "warning"
            ? '#ffc107'
            : '#dc3545',
          borderRadius: '20px',
          fontSize: '0.85rem',
          fontWeight: '500'
        }}
      >
        {roleConfig.icon}
        <span className="ms-2">{roleConfig.label}</span>
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="text-center py-5" style={{ minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
          <p className="mt-3" style={{ color: '#ffffff' }}>Cargando usuarios...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header con título y estadísticas */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="mb-0" style={{ color: '#ffffff', fontWeight: '600' }}>
            <FaUsers className="me-2" style={{ color: '#5d6399' }} />
            Gestión de Usuarios
          </h3>
          <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
            {users.length} usuarios registrados en el sistema
          </p>
        </div>
        <Button
          variant="outline-light"
          onClick={fetchUsers}
          className="d-flex align-items-center"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(74, 78, 107, 0.3)',
            borderRadius: '10px',
            color: 'rgba(255, 255, 255, 0.8)'
          }}
        >
          <FaSync className="me-2" />
          Actualizar
        </Button>
      </div>

      {/* Mensajes de estado */}
      {message.text && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Alert 
            variant={message.type} 
            className="border-0 rounded-3 mb-4"
            style={{
              backgroundColor: message.type === 'success' 
                ? 'rgba(40, 167, 69, 0.15)' 
                : message.type === 'danger'
                ? 'rgba(220, 53, 69, 0.15)'
                : 'rgba(23, 162, 184, 0.15)',
              border: '1px solid',
              borderColor: message.type === 'success'
                ? 'rgba(40, 167, 69, 0.3)'
                : message.type === 'danger'
                ? 'rgba(220, 53, 69, 0.3)'
                : 'rgba(23, 162, 184, 0.3)',
              color: '#ffffff'
            }}
            onClose={() => setMessage({ type: "", text: "" })}
            dismissible
          >
            <div className="d-flex align-items-center">
              {message.type === 'success' && <FaUserEdit className="me-3" />}
              {message.type === 'danger' && <FaTimes className="me-3" />}
              <span>{message.text}</span>
            </div>
          </Alert>
        </motion.div>
      )}

      {/* Panel de búsqueda y filtros */}
      <div className="card border-0 shadow-lg mb-4" style={{
        backgroundColor: 'rgba(20, 21, 25, 0.7)',
        border: '1px solid rgba(74, 78, 107, 0.3)',
        borderRadius: '16px'
      }}>
        <div className="card-body p-4">
          <div className="row g-3">
            <div className="col-md-8">
              <div className="position-relative">
                <FaSearch className="position-absolute" style={{
                  left: '15px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'rgba(255, 255, 255, 0.5)',
                  zIndex: 1
                }} />
                <Form.Control
                  type="search"
                  placeholder="Buscar usuarios por nombre, apellido, rol o ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.07)',
                    border: '1px solid rgba(74, 78, 107, 0.4)',
                    color: '#ffffff',
                    paddingLeft: '45px',
                    borderRadius: '10px',
                    fontSize: '1rem'
                  }}
                />
              </div>
            </div>
            <div className="col-md-4">
              <div className="d-flex align-items-center">
                <FaFilter className="me-2" style={{ color: 'rgba(255, 255, 255, 0.6)' }} />
                <Form.Select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.07)',
                    border: '1px solid rgba(74, 78, 107, 0.4)',
                    color: '#ffffff',
                    borderRadius: '10px',
                    fontSize: '1rem',
                    appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='rgba(255,255,255,0.5)' fill-rule='evenodd' d='M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z'/%3e%3c/svg%3e")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 0.75rem center',
                    backgroundSize: '16px 12px'
                  }}
                >
                  <option value="all">Todos los roles</option>
                  {roles.map(role => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </Form.Select>
              </div>
            </div>
          </div>

          {/* Estadísticas rápidas */}
          <div className="row g-3 mt-3">
            {roles.map(role => (
              <div key={role.value} className="col-md-4">
                <div className="p-3 rounded-3" style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <div className="d-flex align-items-center">
                    <div className="me-3" style={{ 
                      color: role.color === "primary" 
                        ? '#0d6efd' 
                        : role.color === "warning"
                        ? '#ffc107'
                        : '#dc3545'
                    }}>
                      {role.icon}
                    </div>
                    <div>
                      <h6 className="mb-0" style={{ color: '#ffffff' }}>
                        {users.filter(u => u.role === role.value).length}
                      </h6>
                      <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                        {role.label}
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabla de usuarios */}
      <div className="card border-0 shadow-lg" style={{
  backgroundColor: 'rgba(20, 21, 25, 0.7)',
  border: '1px solid rgba(74, 78, 107, 0.3)',
  borderRadius: '16px',
  overflow: 'hidden'
}}>
  <div className="card-body p-0">
    <div className="table-responsive">
      {/* Cambié table.table-hover por div con display: table */}
      <div style={{ 
        display: 'table',
        width: '100%',
        color: '#ffffff',
        marginBottom: 0
      }}>
        {/* Encabezado */}
        <div style={{
          display: 'table-header-group',
          backgroundColor: 'rgba(93, 99, 153, 0.3)',
          borderBottom: '2px solid rgba(93, 99, 153, 0.5)'
        }}>
          <div style={{ display: 'table-row' }}>
            <div style={{ 
              display: 'table-cell',
              padding: '1rem', 
              border: 'none',
              color: '#ffffff',
              fontWeight: '600',
              verticalAlign: 'middle'
            }}>Usuario</div>
            <div style={{ 
              display: 'table-cell',
              padding: '1rem', 
              border: 'none',
              color: '#ffffff',
              fontWeight: '600',
              verticalAlign: 'middle'
            }}>Rol</div>
            <div style={{ 
              display: 'table-cell',
              padding: '1rem', 
              border: 'none',
              color: '#ffffff',
              fontWeight: '600',
              verticalAlign: 'middle'
            }}>Fecha de registro</div>
            <div style={{ 
              display: 'table-cell',
              padding: '1rem', 
              border: 'none', 
              textAlign: 'center',
              color: '#ffffff',
              fontWeight: '600',
              verticalAlign: 'middle'
            }}>Acciones</div>
          </div>
        </div>

        {/* Cuerpo de la tabla */}
        <div style={{ display: 'table-row-group' }}>
          {filteredUsers.length === 0 ? (
            <div style={{ display: 'table-row' }}>
              <div colSpan="4" className="text-center py-5" style={{ 
                display: 'table-cell',
                border: 'none',
                padding: '2rem'
              }}>
                <FaUser className="mb-3" style={{ fontSize: '3rem', color: 'rgba(255, 255, 255, 0.2)' }} />
                <h5 className="text-light mb-2">No se encontraron usuarios</h5>
                <p className="mb-0" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                  {searchQuery ? 'Intenta con otros términos de búsqueda' : 'No hay usuarios registrados'}
                </p>
              </div>
            </div>
          ) : (
            filteredUsers.map((user) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                style={{
                  display: 'table-row',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  backgroundColor: 'transparent',
                  transition: 'background-color 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div style={{ 
                  display: 'table-cell',
                  padding: '1rem', 
                  border: 'none',
                  color: '#ffffff',
                  verticalAlign: 'middle'
                }}>
                  <div className="d-flex align-items-center">
                    <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{
                      width: '40px',
                      height: '40px',
                      backgroundColor: 'rgba(93, 99, 153, 0.3)',
                      color: '#ffffff',
                      fontWeight: 'bold',
                      fontSize: '1rem'
                    }}>
                      {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                    </div>
                    <div>
                      <div style={{ color: '#ffffff', fontWeight: '500' }}>
                        {user.first_name} {user.last_name}
                      </div>
                      <small style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.85rem' }}>
                        ID: {user.id.substring(0, 8)}...
                      </small>
                    </div>
                  </div>
                </div>
                <div style={{ 
                  display: 'table-cell',
                  padding: '1rem', 
                  border: 'none', 
                  verticalAlign: 'middle',
                  color: '#ffffff'
                }}>
                  {getRoleBadge(user.role)}
                </div>
                <div style={{ 
                  display: 'table-cell',
                  padding: '1rem', 
                  border: 'none', 
                  verticalAlign: 'middle',
                  color: '#ffffff'
                }}>
                  <div style={{ color: '#ffffff' }}>
                    {formatDate(user.created_at)}
                  </div>
                  <small style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.85rem' }}>
                    {new Date(user.created_at).toLocaleTimeString('es-ES', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </small>
                </div>
                <div style={{ 
                  display: 'table-cell',
                  padding: '1rem', 
                  border: 'none', 
                  textAlign: 'center', 
                  verticalAlign: 'middle'
                }}>
                  <div className="d-flex justify-content-center gap-2">
                    <Button
                      variant="outline-light"
                      size="sm"
                      onClick={() => handleEditUser(user)}
                      className="d-flex align-items-center"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(74, 78, 107, 0.3)',
                        borderRadius: '8px',
                        padding: '0.375rem 0.75rem',
                        color: 'rgba(255, 255, 255, 0.8)'
                      }}
                    >
                      <FaUserEdit className="me-1" />
                      Editar
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => {
                        setSelectedUser(user);
                        setShowDeleteModal(true);
                      }}
                      className="d-flex align-items-center"
                      style={{
                        backgroundColor: 'rgba(220, 53, 69, 0.1)',
                        border: '1px solid rgba(220, 53, 69, 0.3)',
                        borderRadius: '8px',
                        padding: '0.375rem 0.75rem',
                        color: '#dc3545'
                      }}
                    >
                      <FaTrash className="me-1" />
                      Eliminar
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  </div>
</div>

      {/* Modal para editar usuario */}
      <Modal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        centered
        contentClassName="border-0"
      >
        <Modal.Header closeButton style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          borderBottom: '1px solid rgba(74, 78, 107, 0.3)',
          color: '#ffffff'
        }}>
          <Modal.Title>
            <FaUserEdit className="me-2" />
            Editar Usuario
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          color: '#ffffff'
        }}>
          {editingUser && (
            <div>
              <div className="d-flex align-items-center mb-4">
                <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{
                  width: '60px',
                  height: '60px',
                  backgroundColor: 'rgba(93, 99, 153, 0.3)',
                  color: '#ffffff',
                  fontWeight: 'bold',
                  fontSize: '1.5rem'
                }}>
                  {editingUser.first_name?.charAt(0)}{editingUser.last_name?.charAt(0)}
                </div>
                <div>
                  <h5 className="mb-0" style={{ color: '#ffffff' }}>
                    {editingUser.first_name} {editingUser.last_name}
                  </h5>
                  <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                    ID: {editingUser.id.substring(0, 12)}...
                  </small>
                </div>
              </div>

              <Form.Group className="mb-4">
                <Form.Label style={{ color: '#ffffff', fontWeight: '500' }}>
                  Rol del Usuario
                </Form.Label>
                <div className="row g-2">
                  {roles.map(role => (
                    <div key={role.value} className="col-md-4">
                      <Button
                        variant={newRole === role.value ? role.color : "outline-light"}
                        className="w-100 d-flex flex-column align-items-center py-3"
                        onClick={() => setNewRole(role.value)}
                        style={{
                          border: `2px solid ${
                            newRole === role.value 
                              ? (role.color === "primary" 
                                ? '#0d6efd' 
                                : role.color === "warning"
                                ? '#ffc107'
                                : '#dc3545')
                              : 'rgba(74, 78, 107, 0.3)'
                          }`,
                          backgroundColor: newRole === role.value 
                            ? (role.color === "primary" 
                              ? 'rgba(13, 110, 253, 0.2)' 
                              : role.color === "warning"
                              ? 'rgba(255, 193, 7, 0.2)'
                              : 'rgba(220, 53, 69, 0.2)')
                            : 'rgba(255, 255, 255, 0.05)',
                          borderRadius: '10px',
                          color: newRole === role.value 
                            ? '#ffffff' 
                            : 'rgba(255, 255, 255, 0.8)'
                        }}
                      >
                        <div className="mb-2" style={{ fontSize: '1.5rem' }}>
                          {role.icon}
                        </div>
                        <div style={{ fontSize: '0.9rem' }}>{role.label}</div>
                      </Button>
                    </div>
                  ))}
                </div>
              </Form.Group>

              <div className="mt-4 pt-3 border-top" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}>
                <small className="mb-2 d-block" style={{ color: 'rgba(255, 255, 255, 0.6)' }}>
                  Información adicional
                </small>
                <div className="row">
                  <div className="col-6">
                    <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Fecha de registro:</small>
                    <div style={{ color: '#ffffff' }}>{formatDate(editingUser.created_at)}</div>
                  </div>
                  <div className="col-6">
                    <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Rol actual:</small>
                    <div>{getRoleBadge(editingUser.role)}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          borderTop: '1px solid rgba(74, 78, 107, 0.3)'
        }}>
          <Button
            variant="outline-light"
            onClick={() => setShowEditModal(false)}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              color: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '10px'
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleSaveChanges}
            disabled={saving || !newRole || newRole === editingUser?.role}
            style={{
              background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
              border: 'none',
              borderRadius: '10px',
              padding: '0.5rem 1.5rem',
              color: '#ffffff'
            }}
          >
            {saving ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Guardando...
              </>
            ) : (
              'Guardar Cambios'
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal para eliminar usuario */}
      <Modal
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        centered
        contentClassName="border-0"
      >
        <Modal.Header closeButton style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          borderBottom: '1px solid rgba(74, 78, 107, 0.3)',
          color: '#ffffff'
        }}>
          <Modal.Title style={{ color: '#dc3545' }}>
            <FaTrash className="me-2" />
            Eliminar Usuario
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          color: '#ffffff'
        }}>
          {selectedUser && (
            <div className="text-center">
              <div className="mb-4">
                <div className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3" style={{
                  width: '80px',
                  height: '80px',
                  backgroundColor: 'rgba(220, 53, 69, 0.2)',
                  color: '#dc3545',
                  fontSize: '2rem',
                  fontWeight: 'bold'
                }}>
                  {selectedUser.first_name?.charAt(0)}{selectedUser.last_name?.charAt(0)}
                </div>
                <h5 className="mb-2" style={{ color: '#ffffff' }}>{selectedUser.first_name} {selectedUser.last_name}</h5>
                <div className="mb-3">{getRoleBadge(selectedUser.role)}</div>
              </div>
              
              <Alert variant="warning" className="border-0" style={{
                backgroundColor: 'rgba(255, 193, 7, 0.15)',
                border: '1px solid rgba(255, 193, 7, 0.3)',
                color: '#ffffff'
              }}>
                <div className="d-flex align-items-center">
                  <FaUserShield className="me-3" />
                  <div>
                    <strong>Precaución:</strong> Esta acción es irreversible.
                    Considera desactivar el usuario en lugar de eliminarlo.
                  </div>
                </div>
              </Alert>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer style={{
          backgroundColor: 'rgba(20, 21, 25, 0.95)',
          borderTop: '1px solid rgba(74, 78, 107, 0.3)'
        }}>
          <Button
            variant="outline-light"
            onClick={() => setShowDeleteModal(false)}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              color: 'rgba(255, 255, 255, 0.8)',
              borderRadius: '10px'
            }}
          >
            Cancelar
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteUser}
            style={{
              backgroundColor: 'rgba(220, 53, 69, 0.2)',
              border: '1px solid rgba(220, 53, 69, 0.4)',
              color: '#dc3545',
              borderRadius: '10px'
            }}
          >
            <FaTrash className="me-2" />
            Confirmar Eliminación
          </Button>
        </Modal.Footer>
      </Modal>
    </motion.div>
  );
}