const NAMES = /\b(NEUCA|NEU|Near East University)\b/;

/** A translated page keeps the names as they are: « neu » is the German word for « new », so Chrome wrote « New » for NEU. */
export const KeepNames = ({ children }: { children: string }) => (
  <>
    {children.split(NAMES).map((part, index) => (index % 2 ? <span key={index} translate="no">{part}</span> : part))}
  </>
);
