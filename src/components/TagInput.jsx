import { useState, useEffect, useRef } from "react";

/**
 * Props:
 *  - selectedTags: [{ id?: number|null, text: string, isNew?: true }]
 *  - setSelectedTags: fn
 *  - searchTags(query) => Promise<[ { tag_id, tag_name } ]>
 *  - createTag(name) => Promise<{ tag_id, tag_name }>
 */
export default function TagInput({ selectedTags, setSelectedTags, searchTags, createTag, placeholder = "Añadir etiqueta..." }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await searchTags(query);
        const filtered = (res || []).filter(r => !selectedTags.some(t => String(t.id) === String(r.tag_id) || t.text === r.tag_name));
        setResults(filtered);
      } catch (err) {
        console.error("TagInput searchTags error:", err);
        setResults([]);
      }
    }, 160);
    return () => clearTimeout(debounceRef.current);
  }, [query, searchTags, selectedTags]);

  const addExisting = (r) => {
    setSelectedTags(prev => [...prev, { id: r.tag_id, text: r.tag_name }]);
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  const createLocal = async () => {
    const text = (query || "").trim();
    if (!text) return;
    // agregamos localmente; createTag se usará en save final (useBooks.addBook)
    setSelectedTags(prev => [...prev, { id: null, text, isNew: true }]);
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  const removeAt = (i) => setSelectedTags(prev => prev.filter((_, idx) => idx !== i));

  return (
    <div className="border rounded p-2" style={{ minHeight: 46 }}>
      <div className="d-flex flex-wrap gap-2 align-items-center">
        {selectedTags.map((t, i) => (
          <span key={i} className="badge bg-secondary d-inline-flex align-items-center">
            {t.text}
            <button type="button" className="btn btn-sm btn-close ms-2" onClick={() => removeAt(i)} />
          </span>
        ))}

        <div style={{ minWidth: 160, flex: 1, position: "relative" }}>
          <input
            className="form-control form-control-sm"
            placeholder={placeholder}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                createLocal();
              } else if (e.key === "Escape") setOpen(false);
            }}
          />

          {open && (results.length > 0 || query.trim()) && (
            <ul className="list-group position-absolute w-100 mt-1" style={{ zIndex: 9999 }}>
              {results.map(r => (
                <li key={r.tag_id} className="list-group-item list-group-item-action" onClick={() => addExisting(r)} style={{ cursor: "pointer" }}>
                  {r.tag_name}
                </li>
              ))}
              <li className="list-group-item list-group-item-action text-primary" onClick={createLocal} style={{ cursor: "pointer" }}>
                Crear “{query}”
              </li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
