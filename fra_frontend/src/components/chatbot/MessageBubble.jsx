import TreeBot from './TreeBot';
import FormattedText from './formatText';
import { QUESTIONS } from '../../data/fraChatbotData';

export default function MessageBubble({ message, onSectionClick, onQuestionClick }) {
  const isBot = message.role === 'bot';

  if (!isBot) {
    return (
      <div className="chat-row user">
        <div className="chat-bubble user">{message.text}</div>
      </div>
    );
  }

  if (message.type === 'typing') {
    return (
      <div className="chat-row bot">
        <TreeBot size={30} />
        <div className="chat-bubble bot typing">
          <span className="chat-typing-dot" />
          <span className="chat-typing-dot" />
          <span className="chat-typing-dot" />
        </div>
      </div>
    );
  }

  return (
    <div className="chat-row bot">
      <TreeBot size={30} />
      <div className="chat-answer-col">
        <div className="chat-bubble bot">
          <FormattedText text={message.answer} />
        </div>

        {message.explanation && (
          <div className="chat-explanation">
            <FormattedText text={message.explanation} />
          </div>
        )}

        {message.sections?.length > 0 && (
          <div className="chat-section-badges">
            {message.sections.map((s) => (
              <button key={s} type="button" onClick={() => onSectionClick(s)} className="chat-section-badge">
                📖 {s}
              </button>
            ))}
          </div>
        )}

        {message.suggestions?.length > 0 && (
          <div className="chat-suggestions">
            <p className="chat-suggestions-label">Related questions:</p>
            {message.suggestions.map((qid) => {
              const q = QUESTIONS.find((x) => x.id === qid);
              if (!q) return null;
              return (
                <button key={qid} type="button" onClick={() => onQuestionClick(q)} className="chat-suggestion-item">
                  {q.text}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
