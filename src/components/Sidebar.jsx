import { ListGroup } from "react-bootstrap";

export default function Sidebar() {
  return (
    <ListGroup variant="flush">
      <ListGroup.Item action href="#categorias">
        Categorías
      </ListGroup.Item>
      <ListGroup.Item action href="#autores">
        Autores
      </ListGroup.Item>
      <ListGroup.Item action href="#prestamos">
        Préstamos
      </ListGroup.Item>
      <ListGroup.Item action href="#nuevos">
        Nuevos libros
      </ListGroup.Item>
    </ListGroup>
  );
}
