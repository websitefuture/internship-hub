import Image from "next/image";
import owl from "@/app/icon.svg";

export function Owl({ size = 42 }: { size?: number }) {
  return <Image className="owl" src={owl} width={size} height={size} alt="" unoptimized />;
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <Owl /> Internship Nest
    </span>
  );
}

export function Spark({ className }: { className?: string }) {
  return (
    <svg className={className} width="24" height="30" viewBox="0 0 24 30" aria-hidden="true" fill="currentColor">
      <path d="M12 0c1.8 11 3 13 12 15-9 1.5-10.5 4.7-12 15C10 19.6 9.8 17.5 0 15 9.7 13.6 10 10.7 12 0Z" />
    </svg>
  );
}
