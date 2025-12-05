import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";

/**
 * useBooks hook
 */
export function useBooks() {
  const [books, setBooks] = useState([]);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const resolveEntity = async ({ table, idField, textField, value }) => {
    if (!value) return null;
    if (typeof value === "object") {
      if (value.id) return value.id;
      const text = (value.text || "").trim();
      if (!text) return null;
      const { data: found } = await supabase
        .from(table)
        .select(`${idField}, ${textField}`)
        .ilike(`${textField}`, text)
        .limit(1);
      if (found && found.length > 0) return found[0][idField];
      const { data, error } = await supabase
        .from(table)
        .insert({ [textField]: text })
        .select(`${idField}, ${textField}`)
        .single();
      if (error) throw error;
      return data[idField];
    } else {
      return value;
    }
  };

  const uploadCover = async (file) => {
    if (!file) return null;
    const filePath = `book_covers/${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const { error: uploadError } = await supabase.storage.from("Images").upload(filePath, file);
    if (uploadError) throw uploadError;
    const { data: urlData } = supabase.storage.from("Images").getPublicUrl(filePath);
    return urlData?.publicUrl ?? null;
  };

  // fetchBooks (simple)
  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("books")
        .select(`
          book_id,
          title,
          year,
          author:author_id(name),
          details:book_details(
            cover,
            slug,
            description,
            category:category_id(name),
            publisher:publisher_id(publisher_name),
            views,
            rating
          )
        `)
        .order("book_id", { ascending: true });

      if (error) throw error;
      setBooks(data || []);
    } catch (err) {
      console.error("fetchBooks error:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // ---- ADD BOOK: full flow ----
  const addBook = async (form) => {
    setLoading(true);
    try {
      const authorVal = form.author ?? form.author_id ?? null;
      const categoryVal = form.category ?? form.category_id ?? null;
      const publisherVal = form.publisher ?? form.publisher_id ?? null;
      const tagsVal = form.tags ?? form.selectedTags ?? [];

      const author_id = await resolveEntity({ table: "author", idField: "author_id", textField: "name", value: authorVal });
      const category_id = await resolveEntity({ table: "category", idField: "category_id", textField: "name", value: categoryVal });
      const publisher_id = await resolveEntity({ table: "publisher", idField: "publisher_id", textField: "publisher_name", value: publisherVal });

      const tagIds = [];
      for (const t of tagsVal) {
        if (!t) continue;
        if (typeof t === "object") {
          if (t.id) {
            tagIds.push(t.id);
            continue;
          }
          const name = (t.text || "").trim();
          if (!name) continue;
          const { data: found } = await supabase
            .from("tags")
            .select("tag_id, tag_name")
            .ilike("tag_name", name)
            .limit(1);
          if (found && found.length > 0) {
            tagIds.push(found[0].tag_id);
            continue;
          }
          const { data: createdTag, error: createTagError } = await supabase
            .from("tags")
            .insert({ tag_name: name })
            .select("tag_id, tag_name")
            .single();
          if (createTagError) throw createTagError;
          tagIds.push(createdTag.tag_id);
        } else {
          tagIds.push(t);
        }
      }

      let coverUrl = null;
      if (form.coverFile) {
        coverUrl = await uploadCover(form.coverFile);
      }

      const { data: bookData, error: bookError } = await supabase
        .from("books")
        .insert([
          {
            title: form.title,
            author_id: author_id ?? null,
            year: form.year || null,
          },
        ])
        .select("book_id")
        .single();
      if (bookError) throw bookError;
      const newBookId = bookData.book_id;

      const slug = (form.title || "")
        .toString()
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "")
        .slice(0, 200);

      const { error: detailsError } = await supabase
        .from("book_details")
        .insert([
          {
            book_id: newBookId,
            slug,
            description: form.description || null,
            category_id: category_id || null,
            publisher_id: publisher_id || null,
            cover: coverUrl,
            views: 0,
            rating: 0, // ahora integer
          },
        ]);
      if (detailsError) throw detailsError;

      if (tagIds.length > 0) {
        const pairs = tagIds.map((tag_id) => ({ book_id: newBookId, tag_id }));
        const { error: btError } = await supabase.from("book_tags").insert(pairs);
        if (btError) throw btError;
      }

      await fetchBooks();
      return { book_id: newBookId, slug };
    } catch (err) {
      console.error("Error al agregar libro:", err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // ------- NUEVAS FUNCIONES -------

  // obtener top N por views (desde book_details), devuelve filas de book_details con nested book
  const fetchTopViewed = useCallback(async (limit = 3) => {
    try {
      const { data, error } = await supabase
        .from("book_details")
        .select(`
          slug,
          description,
          cover,
          views,
          rating,
          category:category_id(name),
          publisher:publisher_id(publisher_name),
          book:book_id(
            book_id,
            title,
            year,
            author:author_id(name)
          )
        `)
        .order("views", { ascending: false, nulls: "last" })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error("fetchTopViewed error:", err);
      return [];
    }
  }, []);

  // obtener top N por rating (desde book_details)
  const fetchTopRated = useCallback(async (limit = 3) => {
    try {
      const { data, error } = await supabase
        .from("book_details")
        .select(`
          slug,
          description,
          cover,
          views,
          rating,
          category:category_id(name),
          publisher:publisher_id(publisher_name),
          book:book_id(
            book_id,
            title,
            year,
            author:author_id(name)
          )
        `)
        .order("rating", { ascending: false, nulls: "last" })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error("fetchTopRated error:", err);
      return [];
    }
  }, []);

  /**
   * fetchUserLikedBooks(userId)
   * - userId: uuid (auth.uid())
   * Returns array in the SAME shape that fetchTopViewed/fetchBooks produce,
   * so you can pass each item directly to <BookCard book={item} />.
   */
  const fetchUserLikedBooks = useCallback(async (userId) => {
    if (!userId) return [];

    try {
      // 1) obtener book_id desde users.liked_books (schema users)
      const { data: likedRows, error: likedErr } = await supabase
        .schema("users")
        .from("liked_books")
        .select("book_id")
        .eq("user_id", userId);

      if (likedErr) throw likedErr;

      const ids = (likedRows || []).map((r) => r.book_id).filter(Boolean);
      if (ids.length === 0) return [];

      // 2) obtener details desde public.book_details (mismo select que usas en fetchTop*)
      const { data, error } = await supabase
        .schema("public")
        .from("book_details")
        .select(`
          slug,
          description,
          cover,
          views,
          rating,
          category:category_id(name),
          publisher:publisher_id(publisher_name),
          book:book_id(
            book_id,
            title,
            year,
            author:author_id(name)
          )
        `)
        .in("book_id", ids);

      if (error) throw error;

      // data ya viene en la forma que espera BookCard (top-level slug, cover, description, category, publisher, book:{...})
      return data || [];
    } catch (err) {
      console.error("fetchUserLikedBooks error:", err);
      return [];
    }
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  return {
    books,
    book,
    loading,
    error,
    fetchBooks,
    addBook,
    fetchTopViewed,
    fetchTopRated,
    fetchUserLikedBooks, // <--- exportada
  };
}
