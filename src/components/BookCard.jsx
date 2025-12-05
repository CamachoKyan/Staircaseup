// src/components/BookCard.jsx
import React from "react";
import { Card } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaHeart, FaEye, FaBookmark } from "react-icons/fa";

export default function BookCard({ book, onClick }) {
  const navigate = useNavigate();

  const {
    slug,
    cover,
    description,
    category,
    publisher,
    book: mainBook,
    views = 0,
    rating = 0
  } = book;

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/libro/${slug}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3 }}
    >
      <Card
        className="border-0 h-100"
        onClick={handleClick}
        style={{
          backgroundColor: 'rgba(20, 21, 25, 0.7)',
          border: '1px solid rgba(74, 78, 107, 0.3)',
          borderRadius: '16px',
          cursor: 'pointer',
          overflow: 'hidden',
          transition: 'all 0.3s ease'
        }}
      >
        <div className="position-relative" style={{ height: '250px', overflow: 'hidden' }}>
          {cover ? (
            <Card.Img
              variant="top"
              src={cover}
              alt={mainBook?.title}
              style={{
                height: '100%',
                width: '100%',
                objectFit: 'cover',
                transition: 'transform 0.5s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            />
          ) : (
            <div className="w-100 h-100 d-flex align-items-center justify-content-center" style={{
              backgroundColor: 'rgba(74, 78, 107, 0.2)'
            }}>
              <FaBookmark style={{ fontSize: '3rem', color: 'rgba(255, 255, 255, 0.2)' }} />
            </div>
          )}
          
          {/* Badge de categoría */}
          {category?.name && (
            <div className="position-absolute top-0 end-0 m-3">
              <span style={{
                backgroundColor: 'rgba(93, 99, 153, 0.9)',
                color: '#ffffff',
                padding: '0.25rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.75rem',
                fontWeight: '500'
              }}>
                {category.name}
              </span>
            </div>
          )}
        </div>

        <Card.Body className="p-4">
          <Card.Title style={{
            color: '#ffffff',
            fontWeight: '600',
            fontSize: '1.1rem',
            lineHeight: '1.4',
            marginBottom: '0.5rem',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}>
            {mainBook?.title}
          </Card.Title>
          
          <Card.Subtitle className="mb-3" style={{
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: '0.9rem',
            fontWeight: '400'
          }}>
            {mainBook?.author?.name || "Autor desconocido"}
          </Card.Subtitle>

          <div className="mb-3" style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.85rem' }}>
            <div className="mb-1">
              <strong>Editorial:</strong> {publisher?.publisher_name || "Desconocida"}
            </div>
            <div>
              <strong>Año:</strong> {mainBook?.year ? new Date(mainBook.year).getFullYear() : "N/A"}
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}>
            <div className="d-flex align-items-center">
              <FaHeart className="me-1" style={{ color: '#ff6b6b', fontSize: '0.9rem' }} />
              <small style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{rating || 0}</small>
            </div>
            <div className="d-flex align-items-center">
              <FaEye className="me-1" style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9rem' }} />
              <small style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{views || 0}</small>
            </div>
          </div>
        </Card.Body>
      </Card>
    </motion.div>
  );
}