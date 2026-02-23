// src/components/NavbarComponent.jsx
import { useEffect, useState } from "react";
import { Navbar, Container, Nav, Spinner } from "react-bootstrap";
import { supabase } from "../lib/supabaseClient";

export default function NavbarComponent() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      try {
        // 1️⃣ Obtener usuario autenticado
        const { data: { user }, error: userErr } = await supabase.auth.getUser();

        if (userErr || !user) {
          if (mounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        if (mounted) setUser(user);

        // 2️⃣ Obtener rol desde schema users.profiles
        const { data: profile, error: profileErr } = await supabase
          .schema("users")
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        if (!profileErr && profile) {
          if (mounted) setRole(String(profile.role || "").toLowerCase());
        }

      } catch (err) {
        console.error("Navbar auth error:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    checkUser();

    return () => { mounted = false; };
  }, []);

  // 🔐 Roles permitidos para ver panel
  const allowedRoles = ["bibliotecario", "admin", "administrador"];
  const isAdmin = allowedRoles.includes(role);

  return (
    <Navbar expand="lg" bg="danger" variant="dark" className="shadow-sm" fixed="top">
      <Container fluid>
        <Navbar.Brand href="/" style={{ textDecoration: "none" }}>
          <img
            src="/Staircase up.png"
            alt="Staircase Up Logo"
            width="30"
            height="30"
            className="d-inline-block align-top me-2"
          />
          Staircase Up
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="nav" />
        <Navbar.Collapse id="nav">
          <Nav className="ms-auto">

            {loading ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <>
                {/* 🔎 Siempre visible */}
                <Nav.Link href="/search" style={{ textDecoration: "none" }}>
                  Buscar
                </Nav.Link>

                {/* ❌ NO logeado */}
                {!user && (
                  <Nav.Link href="/login" style={{ textDecoration: "none" }}>
                    Login
                  </Nav.Link>
                )}

                {/* ✅ Logeado */}
                {user && !isAdmin && (
                  <Nav.Link href="/profile" style={{ textDecoration: "none" }}>
                    Perfil
                  </Nav.Link>
                )}

                {/* 👑 Admin o Bibliotecario */}
                {user && isAdmin && (
                  <>
                    <Nav.Link href="/panel" style={{ textDecoration: "none" }}>
                      Panel
                    </Nav.Link>
                    <Nav.Link href="/profile" style={{ textDecoration: "none" }}>
                      Perfil
                    </Nav.Link>
                  </>
                )}
              </>
            )}

          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
