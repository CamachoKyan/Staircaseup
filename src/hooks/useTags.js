// src/hooks/useTags.js
import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export function useTags() {
  const [tagOptions, setTagOptions] = useState([]);

  // Buscar tags por texto (devuelve [{ tag_id, tag_name }])
  const searchTags = async (query) => {
    const q = (query || "").trim();
    try {
      const { data, error } = await supabase
        .from("tags")
        .select("tag_id, tag_name")
        .ilike("tag_name", `%${q}%`)
        .order("tag_name", { ascending: true })
        .limit(20);
      if (error) throw error;
      setTagOptions(data || []);
      return data || [];
    } catch (err) {
      console.error("useTags.searchTags error:", err);
      throw err;
    }
  };

  // Crear tag y devolver { tag_id, tag_name }
  const createTag = async (name) => {
    const n = (name || "").trim();
    if (!n) throw new Error("Nombre vacío");

    // Intentar buscar exacto primero (case-insensitive)
    const { data: existing } = await supabase
      .from("tags")
      .select("tag_id, tag_name")
      .ilike("tag_name", n)
      .limit(1);

    if (existing && existing.length > 0) return existing[0];

    const { data, error } = await supabase
      .from("tags")
      .insert({ tag_name: n })
      .select("tag_id, tag_name")
      .single();

    if (error) {
      console.error("useTags.createTag error:", error);
      throw error;
    }
    return data;
  };

  return {
    tagOptions,
    searchTags,
    createTag,
  };
}
