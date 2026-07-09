export default function SectionHeader({
  eyebrow,
  title,
  accent,
  description,
  align = "left",
  action,
}) {
  const centered = align === "center";

  return (
    <div
      className={
        centered
          ? "mx-auto max-w-2xl text-center"
          : "flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
      }
    >
      <div className={centered ? "" : "max-w-2xl"}>
        {eyebrow ? (
          <p className="body-font text-sm font-bold uppercase tracking-[0.2em] text-orange-500">
            {eyebrow}
          </p>
        ) : null}

        <h2 className="kj-heading mt-4 text-3xl leading-tight md:text-5xl">
          {title}
          {accent ? <span className="kj-accent block">{accent}</span> : null}
        </h2>

        {description ? (
          <p className="kj-body mt-5 text-sm text-gray-500">{description}</p>
        ) : null}
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
