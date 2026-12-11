import { useState } from "react";

export function ProductImage({
  src,
  alt,
  fallbackTitle,
  className = "",
  width,
  height,
  loading = "lazy",
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: "eager" | "lazy";
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#FDEEF0] p-6 text-center text-[#3A1D18] ${className}`}
      >
        <img src="/croca/symbol.svg" alt="" width={36} height={36} className="mb-3 opacity-80" />
        <p className="text-sm font-bold leading-snug">{fallbackTitle}</p>
        <p className="mt-1 text-xs text-[#7D6660]">Imagem do produto em preparação</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
