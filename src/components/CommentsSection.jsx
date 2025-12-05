// src/components/CommentsSection.jsx - Versión con RPC
import { useState, useEffect } from "react";
import { Card, Form, Button, Spinner, Alert, Badge } from "react-bootstrap";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import { FaComment, FaUserCircle, FaCalendarAlt, FaPaperPlane } from 'react-icons/fa';

export default function CommentsSection({ bookId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState(null);
  const [newComment, setNewComment] = useState("");
  const [user, setUser] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);

  // Obtener usuario actual y su perfil
  useEffect(() => {
    const getUser = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        setUser(data?.user ?? null);
        
        if (data?.user) {
          // Obtener perfil del usuario actual
          const { data: profile, error: profileError } = await supabase
            .from("users.profiles")
            .select("first_name, last_name, middle_name")
            .eq("id", data.user.id)
            .single();
          
          if (!profileError && profile) {
            setCurrentUserProfile(profile);
          }
        }
      } catch (err) {
        console.error("Error obteniendo usuario:", err);
      }
    };

    getUser();
  }, []);

  // Cargar comentarios usando RPC
  useEffect(() => {
    if (!bookId) return;

    const fetchComments = async () => {
      try {
        setLoading(true);
        setError(null);

        // Usar el RPC para obtener comentarios con información del usuario
        const { data, error: rpcError } = await supabase
          .rpc('get_book_comments', { p_book_id: bookId });

        if (rpcError) {
          console.error("Error en RPC get_book_comments:", rpcError);
          
          // Fallback: intentar con consulta manual si el RPC falla
          return await fetchCommentsFallback();
        }

        // Transformar los datos del RPC al formato esperado
        const formattedComments = Array.isArray(data) ? data.map(comment => ({
          comments_id: comment.comments_id,
          book_id: comment.book_id,
          user_id: comment.user_id,
          comment: comment.comment,
          created_at: comment.created_at,
          profile: {
            id: comment.user_id,
            first_name: comment.user_first_name || "Usuario",
            last_name: comment.user_last_name || "",
            middle_name: comment.user_middle_name || null
          }
        })) : [];

        setComments(formattedComments);
        
      } catch (err) {
        console.error("Error cargando comentarios:", err);
        setError("Error al cargar los comentarios");
      } finally {
        setLoading(false);
      }
    };

    // Función de fallback si el RPC no existe
    const fetchCommentsFallback = async () => {
      try {
        console.log("Usando fallback para cargar comentarios...");
        
        // Consulta manual (versión anterior)
        const { data: commentsData, error: commentsError } = await supabase
          .from("comments")
          .select("*")
          .eq("book_id", bookId)
          .order("created_at", { ascending: false });

        if (commentsError) throw commentsError;

        if (!commentsData || commentsData.length === 0) {
          setComments([]);
          return;
        }

        // Obtener perfiles
        const userIds = [...new Set(commentsData.map(comment => comment.user_id))];
        let profilesData = {};
        
        if (userIds.length > 0) {
          const { data: profiles, error: profilesError } = await supabase
            .from("users.profiles")
            .select("id, first_name, last_name, middle_name")
            .in("id", userIds);

          if (!profilesError && profiles) {
            profiles.forEach(profile => {
              profilesData[profile.id] = profile;
            });
          }
        }

        // Combinar datos
        const commentsWithProfiles = commentsData.map(comment => ({
          ...comment,
          profile: profilesData[comment.user_id] || {
            id: comment.user_id,
            first_name: "Usuario",
            last_name: "",
            middle_name: null
          }
        }));

        setComments(commentsWithProfiles);
        
      } catch (fallbackErr) {
        console.error("Error en fallback:", fallbackErr);
        setError("No se pudieron cargar los comentarios");
      }
    };

    fetchComments();
    
    // Suscripción a nuevos comentarios
    const commentsSubscription = supabase
      .channel('comments-changes')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'comments',
          filter: `book_id=eq.${bookId}`
        }, 
        async (payload) => {
          // Cuando se inserta un nuevo comentario, volver a cargar todos
          // O podrías optimizar esto obteniendo solo el nuevo
          setTimeout(() => {
            fetchComments();
          }, 500);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(commentsSubscription);
    };
  }, [bookId]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    
    if (!user) {
      alert("Debes iniciar sesión para comentar.");
      return;
    }

    if (!newComment.trim()) {
      alert("El comentario no puede estar vacío.");
      return;
    }

    try {
      setPosting(true);
      
      const { data, error } = await supabase
        .from("comments")
        .insert({
          book_id: bookId,
          user_id: user.id,
          comment: newComment.trim()
        })
        .select()
        .single();

      if (error) throw error;

      // Limpiar el formulario
      setNewComment("");
      
      // Mostrar mensaje de éxito
      // El nuevo comentario se cargará automáticamente vía la suscripción
      
    } catch (err) {
      console.error("Error publicando comentario:", err);
      alert("Error al publicar el comentario");
    } finally {
      setPosting(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Obtener nombre completo del usuario
  const getUserDisplayName = (comment) => {
    const profile = comment.profile;
    
    if (profile?.first_name && profile?.last_name) {
      const names = [profile.first_name];
      
      if (profile.middle_name) {
        names.push(profile.middle_name);
      }
      
      names.push(profile.last_name);
      return names.join(' ');
    }
    
    return "Usuario";
  };

  // Obtener nombre del usuario actual
  const getCurrentUserName = () => {
    if (currentUserProfile?.first_name && currentUserProfile?.last_name) {
      const names = [currentUserProfile.first_name];
      
      if (currentUserProfile.middle_name) {
        names.push(currentUserProfile.middle_name);
      }
      
      names.push(currentUserProfile.last_name);
      return names.join(' ');
    }
    
    return user?.email?.split('@')[0] || "Usuario";
  };

  // Obtener iniciales para el avatar
  const getUserInitials = (comment) => {
    const profile = comment.profile;
    
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase();
    }
    
    return "U";
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-0 shadow-lg" style={{
        backgroundColor: 'rgba(20, 21, 25, 0.7)',
        border: '1px solid rgba(74, 78, 107, 0.3)',
        borderRadius: '16px'
      }}>
        <Card.Body className="p-4">
          <div className="d-flex align-items-center mb-4">
            <div className="me-3 p-2 rounded-3" style={{
              backgroundColor: 'rgba(93, 99, 153, 0.2)',
              border: '1px solid rgba(93, 99, 153, 0.3)'
            }}>
              <FaComment style={{ color: '#5d6399', fontSize: '1.5rem' }} />
            </div>
            <div>
              <h4 className="mb-0" style={{ color: '#ffffff', fontWeight: '600' }}>
                Comentarios
              </h4>
              <Badge bg="secondary" className="ms-2" style={{
                backgroundColor: 'rgba(93, 99, 153, 0.3)',
                color: '#e2e3ff'
              }}>
                {comments.length}
              </Badge>
            </div>
          </div>

          {/* Formulario para nuevo comentario */}
          {user ? (
            <Card className="border-0 mb-4" style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(74, 78, 107, 0.3)',
              borderRadius: '12px'
            }}>
              <Card.Body>
                <div className="d-flex align-items-center mb-3">
                  <div className="me-3 rounded-circle d-flex align-items-center justify-content-center" style={{
                    width: '40px',
                    height: '40px',
                    backgroundColor: 'rgba(93, 99, 153, 0.3)',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: 'bold'
                  }}>
                    {currentUserProfile ? 
                      `${currentUserProfile.first_name?.charAt(0)}${currentUserProfile.last_name?.charAt(0)}`.toUpperCase() 
                      : user.email?.charAt(0).toUpperCase() || "U"
                    }
                  </div>
                  <div>
                    <h6 className="mb-0" style={{ color: '#ffffff' }}>
                      {getCurrentUserName()}
                    </h6>
                    <small style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Publica tu comentario</small>
                  </div>
                </div>
                
                <Form onSubmit={handleSubmitComment}>
                  <Form.Group>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Escribe tu comentario sobre este libro..."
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
                    <Form.Text style={{ color: 'rgba(255, 255, 255, 0.5)' }}>
                      Comparte tus pensamientos sobre este libro
                    </Form.Text>
                  </Form.Group>
                  
                  <div className="d-flex justify-content-end mt-3">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={posting || !newComment.trim()}
                      style={{
                        background: 'linear-gradient(135deg, #5d6399, #4a4e6b)',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '0.5rem 1.5rem',
                        fontWeight: '500',
                        color: '#ffffff'
                      }}
                    >
                      {posting ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          Publicando...
                        </>
                      ) : (
                        <>
                          <FaPaperPlane className="me-2" />
                          Publicar comentario
                        </>
                      )}
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          ) : (
            <Alert variant="info" className="border-0 rounded-3 mb-4" style={{
              backgroundColor: 'rgba(13, 110, 253, 0.1)',
              border: '1px solid rgba(13, 110, 253, 0.2)',
              color: 'rgba(255, 255, 255, 0.9)'
            }}>
              <div className="d-flex align-items-center">
                <FaUserCircle className="me-3" />
                <div>
                  <h6 className="mb-1">Inicia sesión para comentar</h6>
                  <p className="mb-0" style={{ fontSize: '0.9rem' }}>
                    Debes iniciar sesión para poder compartir tus comentarios sobre este libro.
                  </p>
                </div>
              </div>
            </Alert>
          )}

          {/* Lista de comentarios */}
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>Cargando comentarios...</p>
            </div>
          ) : error ? (
            <Alert variant="danger" className="border-0 rounded-3" style={{
              backgroundColor: 'rgba(220, 53, 69, 0.15)',
              border: '1px solid rgba(220, 53, 69, 0.3)',
              color: '#ffffff'
            }}>
              <div className="d-flex align-items-center">
                <FaComment className="me-3" />
                <div>
                  <h6 className="mb-1">Error al cargar comentarios</h6>
                  <p className="mb-0">{error}</p>
                </div>
              </div>
            </Alert>
          ) : comments.length === 0 ? (
            <div className="text-center py-5">
              <FaComment style={{ fontSize: '3rem', color: 'rgba(255, 255, 255, 0.2)', marginBottom: '1rem' }} />
              <h5 className="mb-2" style={{ color: '#ffffff' }}>No hay comentarios aún</h5>
              <p style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Sé el primero en compartir tu opinión sobre este libro</p>
            </div>
          ) : (
            <div className="comments-list">
              {comments.map((comment) => (
                <motion.div
                  key={comment.comments_id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Card className="border-0 mb-3" style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(74, 78, 107, 0.2)',
                    borderRadius: '12px'
                  }}>
                    <Card.Body>
                      <div className="d-flex align-items-start">
                        <div className="me-3">
                          <div className="rounded-circle d-flex align-items-center justify-content-center" style={{
                            width: '45px',
                            height: '45px',
                            backgroundColor: 'rgba(93, 99, 153, 0.3)',
                            color: '#ffffff',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            minWidth: '45px'
                          }}>
                            {getUserInitials(comment)}
                          </div>
                        </div>
                        <div className="flex-grow-1">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <h6 className="mb-0" style={{ color: '#ffffff' }}>
                              {getUserDisplayName(comment)}
                            </h6>
                            <small style={{ color: 'rgba(255, 255, 255, 0.6)' }} className="d-flex align-items-center">
                              <FaCalendarAlt className="me-1" style={{ fontSize: '0.8rem' }} />
                              {formatDate(comment.created_at)}
                            </small>
                          </div>
                          <p className="mb-0" style={{ 
                            color: 'rgba(255, 255, 255, 0.9)',
                            lineHeight: '1.6',
                            fontSize: '0.95rem'
                          }}>
                            {comment.comment}
                          </p>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </Card.Body>
      </Card>
    </motion.div>
  );
}