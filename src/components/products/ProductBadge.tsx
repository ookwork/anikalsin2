interface ProductBadgeProps {
  text: string;
  bgColor?: string | null;
  textColor?: string | null;
  className?: string;
}

export default function ProductBadge({ text, bgColor, textColor, className = "" }: ProductBadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide shadow-md sm:text-sm ${className}`}
      style={{ backgroundColor: bgColor || "#dc2626", color: textColor || "#ffffff" }}
    >
      {text}
    </span>
  );
}
