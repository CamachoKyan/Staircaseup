import { useState } from "react";
import { Container, Row, Col, ButtonGroup, Button, Card, ListGroup } from "react-bootstrap";
import ManageUsers from "./ManageUsers";
import AddBook from "../AddBook";
import ManageBooks from "./ManageBooks"
import ManageLoans from "./ManageLoans";
import StatsView from "./StatsView";
import ViewLoans from "./ViewLoans";
import Admin from "./Admin"
import { motion } from "framer-motion";
import { useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";


import NavbarComponent from "../../components/Navbar";
import Foot from "../../components/Footer";
import Background3D from "../../components/Background";

import {
  FaUsers,
  FaBookMedical,
  FaBook,
  FaExchangeAlt,
  FaHistory,
  FaChartBar,
  FaTrash
} from 'react-icons/fa';



export default function AdminPanel() {



  const [role, setRole] = useState(null);
  const [loadingRole, setLoadingRole] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function fetchRole() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setLoadingRole(false);
        return;
      }

      const { data, error } = await supabase
        .schema("users")
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!error && mounted) {
        setRole(String(data.role).toLowerCase());
      }

      setLoadingRole(false);
    }

    fetchRole();
    return () => { mounted = false };
  }, []);

  const [activeView, setActiveView] = useState("addBook");

  const renderView = () => {
    switch (activeView) {
      case "users":
        return <ManageUsers />;
      case "addBook":
        return <AddBook />;
      case "ManageBooks":
        return <ManageBooks />;
      case "loans":
        return <ManageLoans />;
      case "stats":
        return <StatsView />;
      case "loans_log":
        return <ViewLoans />;
      case "superAdmin":
        return <Admin />;
      default:
        return <AddBook />;
    }
  };



  return (
    <div
      style={{
        minHeight: "100svh",
        paddingTop: "56px",
        position: "relative"
      }}
    >
      <Background3D />
      <NavbarComponent />

      <Container fluid className="py-4 px-xxl-5">
        <Row className="g-4">
          <Col
            md={3}
            className="p-4 rounded-4"
            style={{
              minHeight: "75vh",
              backdropFilter: "blur(12px)",
              backgroundColor: "rgba(20, 21, 25, 0.75)",
              border: "1px solid rgba(74, 78, 107, 0.3)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.25)"
            }}
          >
            <div className="d-flex flex-column h-100">
              <div className="text-center mb-5">
                <h4
                  className="fw-bold mb-2"
                  style={{
                    color: "#ffffff",
                    fontSize: "1.5rem",
                    letterSpacing: "0.5px"
                  }}
                >
                  Panel de Administración
                </h4>
                <div
                  style={{
                    height: "2px",
                    background: "linear-gradient(90deg, transparent, #4a4e6b, transparent)",
                    margin: "0 auto",
                    width: "80%"
                  }}
                />
              </div>

              <ListGroup variant="flush" className="flex-grow-1">
                {role === "admin" && (
                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "users"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "users" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "users" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("users")}
                >
                  <div className="d-flex align-items-center">
                    <FaUsers className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Usuarios</span>
                  </div>
                </ListGroup.Item>
                )}
                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "addBook"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "addBook" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "addBook" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("addBook")}
                >
                  <div className="d-flex align-items-center">
                    <FaBookMedical className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Añadir Libro</span>
                  </div>
                </ListGroup.Item>

                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "ManageBooks"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "ManageBooks" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "ManageBooks" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("ManageBooks")}
                >
                  <div className="d-flex align-items-center">
                    <FaBook className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Gestión de Libros</span>
                  </div>
                </ListGroup.Item>

                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "loans"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "loans" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "loans" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("loans")}
                >
                  <div className="d-flex align-items-center">
                    <FaExchangeAlt className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Crear Préstamo</span>
                  </div>
                </ListGroup.Item>

                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "loans_log"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "loans_log" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "loans_log" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("loans_log")}
                >
                  <div className="d-flex align-items-center">
                    <FaHistory className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Historial de Préstamos</span>
                  </div>
                </ListGroup.Item>
                {role === "admin" && (
                <ListGroup.Item
                  action
                  className="mb-3 border-0 rounded-3"
                  style={{
                    backgroundColor: activeView === "stats"
                      ? "rgba(74, 78, 107, 0.4)"
                      : "rgba(255, 255, 255, 0.05)",
                    color: activeView === "stats" ? "#ffffff" : "rgba(255, 255, 255, 0.8)",
                    borderLeft: activeView === "stats" ? "4px solid #5d6399" : "4px solid transparent",
                    transition: "all 0.3s ease",
                    padding: "0.875rem 1rem",
                    backdropFilter: "blur(4px)"
                  }}
                  onClick={() => setActiveView("stats")}
                >
                  <div className="d-flex align-items-center">
                    <FaChartBar className="me-3" style={{ fontSize: "1.1rem" }} />
                    <span className="fw-medium">Estadísticas</span>
                  </div>
                </ListGroup.Item>
                )}
                {role === "admin" && (
                  <ListGroup.Item
                    action
                    className="mb-3 border-0 rounded-3"
                    style={{
                      backgroundColor: activeView === "superAdmin"
                        ? "rgba(150, 0, 0, 0.4)"
                        : "rgba(255, 0, 0, 0.08)",
                      color: "#ff6b6b",
                      borderLeft: activeView === "superAdmin"
                        ? "4px solid #ff4d4d"
                        : "4px solid transparent",
                      transition: "all 0.3s ease",
                      padding: "0.875rem 1rem",
                    }}
                    onClick={() => setActiveView("superAdmin")}
                  >
                    <div className="d-flex align-items-center">
                      <FaTrash className="me-3" />
                      <span className="fw-medium">Zona Crítica</span>
                    </div>
                  </ListGroup.Item>
                )}

              </ListGroup>

              <div className="mt-auto pt-4">
                <div
                  className="p-3 rounded-3 text-center"
                  style={{
                    backgroundColor: "rgba(74, 78, 107, 0.2)",
                    border: "1px solid rgba(74, 78, 107, 0.3)"
                  }}
                >
                  <small className="text-white-50" style={{ fontSize: "0.8rem" }}>
                    Biblioteca Staircase Up
                  </small>
                </div>
              </div>
            </div>
          </Col>

          <Col md={9}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Card
                className="border-0 p-4 rounded-4 h-100"
                style={{
                  minHeight: "70vh",
                  backdropFilter: "blur(16px)",
                  backgroundColor: "rgba(20, 21, 25, 0.85)",
                  border: "1px solid rgba(74, 78, 107, 0.4)",
                  boxShadow: "0 12px 40px rgba(0, 0, 0, 0.3)"
                }}
              >
                <div className="h-100">
                  {renderView()}
                </div>
              </Card>
            </motion.div>
          </Col>
        </Row>
      </Container>

      <Foot />
    </div>
  );
}