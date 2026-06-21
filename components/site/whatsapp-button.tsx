import { MessageCircle } from "lucide-react";

export function WhatsAppButton({ phone }: { phone?: string | null }) {
  if (!phone) return null;
  const num = phone.replace(/[^0-9]/g, "");
  if (!num) return null;
  return (
    <a
      href={`https://wa.me/${num}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"
    >
      <MessageCircle size={26} />
    </a>
  );
}
