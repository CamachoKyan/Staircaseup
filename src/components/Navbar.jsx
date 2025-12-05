import { Navbar, Container, Nav } from "react-bootstrap";

export default function NavbarComponent() {
  return (
    <Navbar expand="lg" bg="danger" variant="dark" className="shadow-sm" fixed="top">
      <Container fluid>
        <Navbar.Brand href="/" style={{ textDecoration: "none" }}>
          {/* Logo desde carpeta public */}
          <img
            src="/Staircase up.png"  // Ruta absoluta desde la carpeta public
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
            <Nav.Link href="/search" style={{ textDecoration: "none" }}>Buscar</Nav.Link>
            <Nav.Link href="/login" style={{ textDecoration: "none" }}>Login</Nav.Link>
            <Nav.Link href="/profile" style={{ textDecoration: "none" }}>Perfil</Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}