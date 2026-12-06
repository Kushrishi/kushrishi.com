import paragraphs from "@/data/biography.json";

export function Biography({ showHeading = false }: { showHeading?: boolean }) {
  return (
    <section className="biography">
      {showHeading && <h3>Beyond engineering</h3>}
      {paragraphs.map((text) => <p key={text}>{text}</p>)}
    </section>
  );
}
