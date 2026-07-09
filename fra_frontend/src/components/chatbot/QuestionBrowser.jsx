import { useState } from 'react';
import { CATEGORIES, QUESTIONS } from '../../data/fraChatbotData';

export default function QuestionBrowser({ onSelect }) {
  const [activeCategory, setActiveCategory] = useState('eligibility');
  const filtered = QUESTIONS.filter((q) => q.category === activeCategory);

  return (
    <div className="chat-qbrowser">
      <div className="chat-qcategories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`chat-qcat ${activeCategory === cat.id ? 'active' : ''}`}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>
      <div className="chat-qlist">
        {filtered.map((q) => (
          <button key={q.id} type="button" onClick={() => onSelect(q)} className="chat-qitem">
            {q.text}
          </button>
        ))}
      </div>
    </div>
  );
}
