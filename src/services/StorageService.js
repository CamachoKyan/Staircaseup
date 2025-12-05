// src/services/StorageService.js
import { supabase } from "../lib/supabaseClient";

export async function uploadBookCover(file, bookName) {
  const fileName = `${bookName.replace(/\s+/g, "_")}_${Date.now()}.${file.name.split(".").pop()}`;

  // Subir a Supabase Storage (bucket "book-covers")
  const { error } = await supabase.storage
    .from("book-covers")
    .upload(fileName, file);

  if (error) throw error;

  // Obtener la URL pública del archivo
  const { data: publicUrl } = supabase.storage
    .from("book-covers")
    .getPublicUrl(fileName);

  return publicUrl.publicUrl; // esto es lo que guardas en la columna "cover"
}
