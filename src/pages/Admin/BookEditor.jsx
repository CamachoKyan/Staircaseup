// src/components/BookEditor.jsx
import { useState, useEffect } from "react";
import { Form, Button, Alert, Row, Col, Spinner, Image } from "react-bootstrap";
import { supabase } from "../../lib/supabaseClient";
import SearchableSelect from "../../components/SearchableSelect";
import TagInput from "../../components/TagInput";
import { useTags } from "../../hooks/useTags"; // asumes que existe y exporta searchTags/createTag

export default function BookEditor({ book, onSaved }) {
  const { searchTags, createTag } = useTags();
  const bookId = book?.book?.book_id ?? null;

  const [form, setForm] = useState({
    title: "",
    author_id: null,
    year: "",
    category_id: null,
    publisher_id: null,
    description: "",
    coverFile: null,
    coverUrl: null,
    quantity: 0, // stock
  });

  const [tags, setTags] = useState([]); // [{ id, text }]
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Cargar datos iniciales cuando llegue `book`
  useEffect(() => {
    if (!book) return;

    setForm(prev => ({
      ...prev,
      title: book.book?.title ?? "",
      year: book.book?.year ?? "",
      description: book.description ?? "",
      coverUrl: book.cover ?? null,
    }));

    const loadTagsAndIds = async () => {
      if (!bookId) return;

      // cargar stock
      try {
        const { data: stockData, error: stockErr } = await supabase
          .from("stock")
          .select("quantity")
          .eq("book_id", bookId)
          .single();

        if (stockErr && stockErr.code !== "PGRST116") throw stockErr; // ignore not found
        setForm(prev => ({ ...prev, quantity: stockData?.quantity ?? 0 }));

        // si no existe stock, crear 0
        if (!stockData) {
          await supabase.from("stock").insert({ book_id: bookId, quantity: 0 });
        }
      } catch (err) {
        console.error("Error cargando stock:", err);
      }

      // cargar tags
      try {
        const { data: tagRows, error: tagErr } = await supabase
          .from("book_tags")
          .select("tags(tag_id, tag_name)")
          .eq("book_id", bookId);

        if (!tagErr && tagRows) {
          const mapped = tagRows.map(r => ({ id: r.tags.tag_id, text: r.tags.tag_name }));
          setTags(mapped);
        }
      } catch (err) {
        console.error("Error cargando tags del libro:", err);
      }

      // resolver autor/category/publisher por nombre
      try {
        const authorName = book.book?.author?.name;
        if (authorName) {
          const { data: aData } = await supabase.from("author")
            .select("author_id, name")
            .ilike("name", authorName)
            .limit(1);
          if (aData?.length) setForm(prev => ({ ...prev, author_id: aData[0].author_id }));
        }

        const catName = book.category?.name;
        if (catName) {
          const { data: cData } = await supabase.from("category")
            .select("category_id, name")
            .ilike("name", catName)
            .limit(1);
          if (cData?.length) setForm(prev => ({ ...prev, category_id: cData[0].category_id }));
        }

        const pubName = book.publisher?.publisher_name;
        if (pubName) {
          const { data: pData } = await supabase.from("publisher")
            .select("publisher_id, publisher_name")
            .ilike("publisher_name", pubName)
            .limit(1);
          if (pData?.length) setForm(prev => ({ ...prev, publisher_id: pData[0].publisher_id }));
        }
      } catch (err) {
        console.error("Error resolviendo ids por nombre:", err);
      }
    };

    loadTagsAndIds();
  }, [book, bookId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    setForm(prev => ({ ...prev, coverFile: file }));
    const reader = new FileReader();
    reader.onload = (ev) => setForm(prev => ({ ...prev, coverUrl: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleRemoveCover = () => setForm(prev => ({ ...prev, coverFile: null, coverUrl: null }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bookId) return setMessage("ID del libro no encontrado");
    setLoading(true);
    setMessage("");

    try {
      // 1) upload cover if file provided
      let coverUrl = form.coverUrl;
      if (form.coverFile) {
        const filePath = `book_covers/${Date.now()}_${form.coverFile.name.replace(/\s+/g, "_")}`;
        const { error: upErr } = await supabase.storage.from("Images").upload(filePath, form.coverFile);
        if (upErr) throw upErr;
        const { data: urlData } = await supabase.storage.from("Images").getPublicUrl(filePath);
        coverUrl = urlData?.publicUrl ?? null;
      }

      // 2) update books table
      const { error: bookErr } = await supabase.from("books")
        .update({ title: form.title, author_id: form.author_id || null, year: form.year || null })
        .eq("book_id", bookId);
      if (bookErr) throw bookErr;

      // 3) update book_details
      const { error: detailsErr } = await supabase.from("book_details")
        .update({ description: form.description || null, category_id: form.category_id || null, publisher_id: form.publisher_id || null, cover: coverUrl || null })
        .eq("book_id", bookId);
      if (detailsErr) throw detailsErr;

      // 4) update stock
      const { error: stockErr } = await supabase.from("stock")
        .upsert({ book_id: bookId, quantity: form.quantity })
        .eq("book_id", bookId);
      if (stockErr) throw stockErr;

      // 5) tags
      const { error: delErr } = await supabase.from("book_tags").delete().eq("book_id", bookId);
      if (delErr) throw delErr;

      const resolvedTagIds = [];
      for (const t of tags) {
        if (!t) continue;
        if (t.id) resolvedTagIds.push(t.id);
        else {
          const { data: created, error: createErr } = await supabase
            .from("tags")
            .insert({ tag_name: t.text })
            .select("tag_id")
            .single();
          if (createErr) throw createErr;
          resolvedTagIds.push(created.tag_id);
        }
      }

      if (resolvedTagIds.length) {
        const pairs = resolvedTagIds.map(tag_id => ({ book_id: bookId, tag_id }));
        const { error: insertBtErr } = await supabase.from("book_tags").insert(pairs);
        if (insertBtErr) throw insertBtErr;
      }

      setMessage("✅ Libro actualizado con éxito");
      if (typeof onSaved === "function") onSaved();
    } catch (err) {
      console.error("Error al actualizar libro:", err);
      setMessage(`❌ ${err.message || JSON.stringify(err)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h3 style={{ color: "var(--color-primary)" }}>✏️ Editar Libro</h3>

      <Form onSubmit={handleSubmit} className="mt-4">
        <Form.Group className="mb-3">
          <Form.Label>Título</Form.Label>
          <Form.Control name="title" value={form.title} onChange={handleChange} required />
        </Form.Group>

        <Row>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Autor</Form.Label>
              <SearchableSelect
                table="author"
                idField="author_id"
                textField="name"
                value={form.author_id}
                onChange={(id) => setForm(p => ({ ...p, author_id: id }))}
                placeholder="Buscar autor..."
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Fecha de publicación</Form.Label>
              <Form.Control type="date" name="year" value={form.year} onChange={handleChange} />
            </Form.Group>
          </Col>
        </Row>

        <Row>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Categoría</Form.Label>
              <SearchableSelect
                table="category"
                idField="category_id"
                textField="name"
                value={form.category_id}
                onChange={(id) => setForm(p => ({ ...p, category_id: id }))}
                placeholder="Buscar categoría..."
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Editorial</Form.Label>
              <SearchableSelect
                table="publisher"
                idField="publisher_id"
                textField="publisher_name"
                value={form.publisher_id}
                onChange={(id) => setForm(p => ({ ...p, publisher_id: id }))}
                placeholder="Buscar editorial..."
              />
            </Form.Group>
          </Col>
        </Row>

        <Form.Group className="mb-3">
          <Form.Label>Descripción</Form.Label>
          <Form.Control as="textarea" rows={3} name="description" value={form.description} onChange={handleChange} />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Etiquetas</Form.Label>
          <TagInput selectedTags={tags} setSelectedTags={setTags} searchTags={searchTags} createTag={createTag} />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Stock disponible</Form.Label>
          <Form.Control
            type="number"
            min={0}
            name="quantity"
            value={form.quantity}
            onChange={handleChange}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Portada</Form.Label>
          {form.coverUrl && (
            <div className="mb-2 d-flex align-items-center">
              <Image src={form.coverUrl} thumbnail style={{ maxHeight: 200 }} />
              <Button variant="danger" size="sm" className="ms-2" onClick={handleRemoveCover}>Eliminar</Button>
            </div>
          )}
          <Form.Control type="file" accept="image/*" onChange={handleFileChange} />
        </Form.Group>

        <Button variant="danger" type="submit" disabled={loading}>
          { loading ? <Spinner animation="border" size="sm" /> : "Guardar cambios"}
        </Button>
      </Form>

      {message && <Alert variant={message.startsWith("✅") ? "success" : "danger"} className="mt-3">{message}</Alert>}
    </>
  );
}
