// src/components/EnhancedCategorySelect.jsx
import { Form } from "react-bootstrap";
import { FaLayerGroup } from 'react-icons/fa';

export default function EnhancedCategorySelect({ categories, selectedCategory, setSelectedCategory }) {
  return (
    <div className="position-relative">
      <div className="input-group">
        <span className="input-group-text" style={{
          backgroundColor: 'rgba(255, 255, 255, 0.07)',
          border: '1px solid rgba(74, 78, 107, 0.4)',
          borderRight: 'none',
          color: 'rgba(255, 255, 255, 0.6)'
        }}>
          <FaLayerGroup />
        </span>
        <Form.Select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.07)',
            border: '1px solid rgba(74, 78, 107, 0.4)',
            borderLeft: 'none',
            color: '#ffffff',
            borderRadius: '0 8px 8px 0',
            cursor: 'pointer'
          }}
        >
          <option value="" style={{ backgroundColor: '#141519', color: '#ffffff' }}>
            Todas las categorías
          </option>
          {categories.map((cat) => (
            <option 
              key={cat.category_id} 
              value={cat.category_id}
              style={{ backgroundColor: '#141519', color: '#ffffff' }}
            >
              {cat.name}
            </option>
          ))}
        </Form.Select>
      </div>
    </div>
  );
}