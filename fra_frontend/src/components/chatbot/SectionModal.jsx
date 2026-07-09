import { X, BookOpen } from 'lucide-react';
import { SECTIONS } from '../../data/fraChatbotData';

export default function SectionModal({ sectionKey, onClose }) {
  const section = SECTIONS[sectionKey];
  if (!section) return null;

  return (
    <div className="chat-modal-backdrop" onClick={onClose}>
      <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="chat-modal-close" aria-label="Close">
          <X size={18} />
        </button>
        <div className="chat-modal-head">
          <div className="chat-modal-icon"><BookOpen size={18} /></div>
          <h2 className="chat-modal-title">{section.title}</h2>
        </div>
        <div className="chat-modal-body">
          <p>{section.content}</p>
        </div>
        <p className="chat-modal-footnote">
          The Scheduled Tribes and Other Traditional Forest Dwellers (Recognition of Forest Rights) Act, 2006
        </p>
      </div>
    </div>
  );
}
