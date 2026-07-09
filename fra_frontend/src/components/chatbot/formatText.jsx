// Tiny renderer for the chatbot's answer/explanation strings, which only ever
// use **bold**, blank-line paragraph breaks, and "- "/"1. " list items — no
// need for a full markdown dependency for that small a surface.
function renderInline(line, keyPrefix) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
      : <span key={`${keyPrefix}-${i}`}>{part}</span>
  );
}

export default function FormattedText({ text }) {
  if (!text) return null;
  const blocks = text.split('\n\n');

  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split('\n').filter((l) => l.trim() !== '');
        const isList = lines.length > 0 && lines.every((l) => /^(-|\d+\.)\s/.test(l.trim()));

        if (isList) {
          const ordered = /^\d+\.\s/.test(lines[0].trim());
          const items = lines.map((l, li) => (
            <li key={li}>{renderInline(l.trim().replace(/^(-|\d+\.)\s/, ''), `${bi}-${li}`)}</li>
          ));
          return ordered
            ? <ol className="chat-list" key={bi}>{items}</ol>
            : <ul className="chat-list" key={bi}>{items}</ul>;
        }

        return (
          <p className="chat-para" key={bi}>
            {lines.map((l, li) => (
              <span key={li}>
                {renderInline(l, `${bi}-${li}`)}
                {li < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}
