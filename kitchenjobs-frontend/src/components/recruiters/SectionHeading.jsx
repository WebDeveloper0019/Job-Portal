export default function SectionHeading({ label, title, text, center = false }) {
  return (
    <div className={`mb-10 ${center ? "text-center mx-auto max-w-3xl" : "max-w-3xl"}`}>
      {label && (
        <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
          {label}
        </p>
      )}

      <h2 className="mt-3 heading-font text-3xl font-bold text-[#1F2937]">
        {title}
      </h2>

      {text && (
        <p className="mt-3 text-sm leading-7 text-gray-500">
          {text}
        </p>
      )}
    </div>
  );
}