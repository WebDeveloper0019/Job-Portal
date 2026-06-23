export default function FilterSection({ title, children }) {
  return (
    <section className="border-b border-orange-100 py-4 last:border-b-0 last:pb-0">
      <h3 className="heading-font text-sm font-bold text-[#1F2937]">
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}
