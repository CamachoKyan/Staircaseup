import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export function useSearchBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchBooks = async (query) => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.rpc("search_books", { query });

    if (error) {
      console.error("Error al buscar libros:", error);
      setError(error.message);
    } else {
      setBooks(data || []);
    }

    setLoading(false);
  };

  return { books, loading, error, searchBooks };
}
