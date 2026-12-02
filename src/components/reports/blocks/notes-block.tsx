export function NotesBlock({ notes }: { notes: string[] }) {
  if (notes.length === 1) {
    return <p className="text-sm leading-relaxed whitespace-pre-line">{notes[0]}</p>;
  }

  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
      {notes.map((note, index) => (
        <li key={index} className="whitespace-pre-line">
          {note}
        </li>
      ))}
    </ul>
  );
}
