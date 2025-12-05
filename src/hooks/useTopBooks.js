// src/hooks/useTopBooks.js
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

export default function useTopBooks() {
  const [topViewed, setTopViewed] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔥 helper para formatear los resultados igual que SearchPage
  const normalize = (rows) =>
    rows.map((r) => ({
      book_id: r.book_id,
      title: r.title,
      slug: r.details.slug,
      cover: r.details.cover,
      author: { name: r.author?.name ?? "Autor desconocido" },
      category: r.details.category?.name ?? null,
      publisher: r.details.publisher?.publisher_name ?? null,
      views: r.details.views,
      rating: r.details.rating,
    }));

  const fetchHomepage = async () => {
    setLoading(true);

    try {
      // ⭐ 1. Top por vistas
      const { data: viewsData, error: viewsErr } = await supabase
        .from("books")
        .select(`
          book_id,
          title,
          author:author_id(name),
          details:book_details(
            slug,
            cover,
            views,
            rating,
            category:category_id(name),
            publisher:publisher_id(publisher_name)
          )
        `)
        .order("views", { foreignTable: "book_details", ascending: false })
        .limit(3);

      if (viewsErr) throw viewsErr;

      // ⭐ 2. Top por likes
      const { data: ratingData, error: ratingErr } = await supabase
        .from("books")
        .select(`
          book_id,
          title,
          author:author_id(name),
          details:book_details(
            slug,
            cover,
            views,
            rating,
            category:category_id(name),
            publisher:publisher_id(publisher_name)
          )
        `)
        .order("rating", { foreignTable: "book_details", ascending: false })
        .limit(3);

      if (ratingErr) throw ratingErr;

      setTopViewed(normalize(viewsData || []));
      setTopRated(normalize(ratingData || []));
    } catch (error) {
      console.error("Error cargando homepage:", error);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchHomepage();
  }, []);

  return { topViewed, topRated, loading };
}
