import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { Table, Spinner, Alert, Button, Form } from "react-bootstrap";

export default function ViewLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchLoans = async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      // 1️⃣ Obtener los préstamos y logs SIN joins automáticos
      const { data: loansData, error } = await supabase
        .schema("operations")
        .from("loans")
        .select(`
          loan_id,
          user_id,
          book_id
        `)
        .order("loan_id", { ascending: false });

      if (error) throw error;

      // 2️⃣ Obtener logs (operations.loans_log)
      const { data: logsData, error: logError } = await supabase
        .schema("operations")
        .from("loans_log")
        .select("loan_id, approved_by, loan_date, due_date, status");

      if (logError) throw logError;

      // 3️⃣ Obtener usuarios (users.profiles)
      const userIds = [...new Set(loansData.map((l) => l.user_id))];
      const { data: usersData, error: usersError } = await supabase
        .schema("users")
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      if (usersError) throw usersError;

      // 4️⃣ Obtener libros (public.books)
      const bookIds = [...new Set(loansData.map((l) => l.book_id))];
      const { data: booksData, error: booksError } = await supabase
        .schema("public")
        .from("books")
        .select("book_id, title")
        .in("book_id", bookIds);

      if (booksError) throw booksError;

      // 5️⃣ Crear diccionarios para combinar los datos
      const usersMap = Object.fromEntries(
        usersData.map((u) => [u.id, `${u.first_name} ${u.last_name || ""}`])
      );

      const booksMap = Object.fromEntries(
        booksData.map((b) => [b.book_id, b.title])
      );

      const logsMap = logsData.reduce((acc, log) => {
        acc[log.loan_id] = log;
        return acc;
      }, {});

      // 6️⃣ Combinar toda la información
      const formatted = loansData.map((loan) => {
        const log = logsMap[loan.loan_id];
        return {
          id: loan.loan_id,
          alumno: usersMap[loan.user_id] || "Desconocido",
          libro: booksMap[loan.book_id] || "Sin título",
          aprobado_por: log?.approved_by || "N/A",
          fecha_prestamo: log?.loan_date || "N/A",
          fecha_devolucion: log?.due_date || "N/A",
          estado: log?.status || "sin estado",
        };
      });

      setLoans(formatted);
    } catch (err) {
      console.error("❌ Error al obtener préstamos:", err);
      setErrorMsg("Error al cargar los préstamos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  // 🔍 Filtro de búsqueda
  const filteredLoans = loans.filter(
    (l) =>
      l.alumno.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.libro.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <h3 className="text-center mb-4 text-danger fw-bold">
        📘 Registros de Préstamos
      </h3>

      {errorMsg && <Alert variant="danger">{errorMsg}</Alert>}

      <Form className="mb-3">
        <Form.Control
          type="text"
          placeholder="Buscar por alumno o libro..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Form>

      {loading ? (
        <div className="text-center my-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3">Cargando registros...</p>
        </div>
      ) : filteredLoans.length === 0 ? (
        <Alert variant="info" className="text-center">
          No se encontraron registros.
        </Alert>
      ) : (
        <div className="table-responsive">
          <Table striped bordered hover className="align-middle text-center">
            <thead className="table-danger">
              <tr>
                <th>#</th>
                <th>Alumno</th>
                <th>Libro</th>
                <th>Fecha de Préstamo</th>
                <th>Fecha de Devolución</th>
                <th>Estado</th>
                <th>Aprobado por (ID)</th>
              </tr>
            </thead>
            <tbody>
              {filteredLoans.map((loan, index) => (
                <tr key={loan.id}>
                  <td>{index + 1}</td>
                  <td>{loan.alumno}</td>
                  <td>{loan.libro}</td>
                  <td>{loan.fecha_prestamo}</td>
                  <td>{loan.fecha_devolucion}</td>
                  <td>
                    <span
                      className={`badge ${
                        loan.estado === "prestado"
                          ? "bg-warning text-dark"
                          : loan.estado === "devuelto"
                          ? "bg-success"
                          : "bg-secondary"
                      }`}
                    >
                      {loan.estado}
                    </span>
                  </td>
                  <td>{loan.aprobado_por}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      {!loading && (
        <div className="text-center mt-3">
          <Button variant="outline-danger" onClick={fetchLoans}>
            🔄 Recargar
          </Button>
        </div>
      )}
    </div>
  );
}
