type MaskedPngProps = {
  src: string;
  color: string;
};

export default function MaskedPng({ src, color }: MaskedPngProps) {
  return (
    <div
      className={`w-full h-full ${color} mask-alpha mask-contain bg-current`}
      style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }}
    />
  );
};