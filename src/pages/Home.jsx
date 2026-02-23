import { useEffect, useState } from "react";
import { Container, Row, Col, Button } from "react-bootstrap";
import { motion } from "framer-motion";

import Background3D from "../components/Background";
import Navb from "../components/Navbar";
import Foot from "../components/Footer";
import BookCard from "../components/BookCard";
import { useBooks } from "../hooks/useBooks";

export default function Home() {
  const { fetchTopViewed, fetchTopRated } = useBooks();

  const [topViewed, setTopViewed] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [loadingTopViewed, setLoadingTopViewed] = useState(false);
  const [loadingTopRated, setLoadingTopRated] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoadingTopViewed(true);
        const viewed = await fetchTopViewed(3);
        setTopViewed(viewed || []);
      } catch (err) {
        console.error("Error cargando destacados:", err);
        setTopViewed([]);
      } finally {
        setLoadingTopViewed(false);
      }

      try {
        setLoadingTopRated(true);
        const rated = await fetchTopRated(3);
        setTopRated(rated || []);
      } catch (err) {
        console.error("Error cargando populares:", err);
        setTopRated([]);
      } finally {
        setLoadingTopRated(false);
      }
    };

    load();
  }, [fetchTopViewed, fetchTopRated]);

  return (
    <div style={{ 
      minHeight: "100dvh",
      paddingTop: "56px",
      position:"relative",
      background: "var(--bg-gradient)",
      overflowX: "hidden" // Evita scroll horizontal
    }}>
      {/* Navbar */}
      <Navb />

      {/* Background3D */}
      <Background3D style={{ marginTop: "56px" }} />

      {/* Contenido principal */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100dvh"
      }}>
        {/* Sección Hero - Ocupa toda la pantalla visible inicialmente */}
        <section style={{
          minHeight: "calc(100dvh - 56px)", // Altura completa menos navbar
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
          <Container className="text-center" style={{ color: "#f3f3f3" }}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 3 }}
            >
              <h1
                className="display-4 fw-bold mb-4"
                style={{
                  color: "#f3f3f3",
                  textShadow: `
                    0 0 6px rgba(255,255,255,0.7),
                    0 0 14px rgba(255,255,255,0.3),
                    0 0 3px black,
                    0 0 6px black,
                    2px 2px 3px black,
                    -2px -2px 3px black,
                    2px -2px 3px black,
                    -2px 2px 3px black
                  `
                }}
              >
                Biblioteca Staircase Up
              </h1>
              <p
                className="fs-5"
                style={{
                  color: "#f3f3f3",
                  textShadow: `
                    0 0 4px rgba(255,255,255,0.6),
                    0 0 3px black,
                    0 0 6px black,
                    2px 2px 3px black,
                    -2px -2px 3px black,
                    2px -2px 3px black,
                    -2px 2px 3px black
                  `
                }}
              >
                Tu ascenso al saber comienza aquí
              </p>
            </motion.div>
          </Container>
        </section>

        {/* Contenido restante - Aparece al hacer scroll */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: false }}
          style={{ flex: 1 }}
        >
          {/* Destacados */}
          <section className="py-5">
            <Container>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
              >
                <h2
                  className="text-center mb-4"
                  style={{
                    color: "#f3f3f3",
                    textShadow: `
                      0 0 6px rgba(255,255,255,0.7),
                      0 0 14px rgba(255,255,255,0.3),
                      0 0 3px black,
                      0 0 6px black,
                      2px 2px 3px black,
                      -2px -2px 3px black,
                      2px -2px 3px black,
                      -2px 2px 3px black
                    `
                  }}
                >
                  Libros Destacados
                </h2>

                <Row className="g-4 justify-content-center">
                  {loadingTopViewed ? (
                    <p className="text-center w-100">Cargando...</p>
                  ) : topViewed.length === 0 ? (
                    <p className="text-center w-100 text-muted">No hay libros destacados.</p>
                  ) : (
                    topViewed.map((item) => (
                      <Col key={item.slug} md={4}>
                        <BookCard book={item} />
                      </Col>
                    ))
                  )}
                </Row>
              </motion.div>
            </Container>
          </section>

          {/* Populares */}
          <section className="py-5">
            <Container>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                viewport={{ once: true }}
              >
                <h2
                  className="text-center mb-4"
                  style={{
                    color: "#f3f3f3",
                    textShadow: `
                      0 0 6px rgba(255,255,255,0.7),
                      0 0 14px rgba(255,255,255,0.3),
                      0 0 3px black,
                      0 0 6px black,
                      2px 2px 3px black,
                      -2px -2px 3px black,
                      2px -2px 3px black,
                      -2px 2px 3px black
                    `
                  }}
                >
                  Populares
                </h2>

                <Row className="g-4 justify-content-center">
                  {loadingTopRated ? (
                    <p className="text-center w-100">Cargando...</p>
                  ) : topRated.length === 0 ? (
                    <p className="text-center w-100 text-muted">No hay libros populares.</p>
                  ) : (
                    topRated.map((item) => (
                      <Col key={item.slug} md={4}>
                        <BookCard book={item} />
                      </Col>
                    ))
                  )}
                </Row>
              </motion.div>
            </Container>
          </section>

          {/* Footer */}
          <Foot />
        </motion.div>
      </div>
    </div>
  );
}