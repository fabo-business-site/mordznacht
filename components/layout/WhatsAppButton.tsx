/**
 * Floating WhatsApp-Button für direkte Kontaktaufnahme.
 *
 * Die Telefonnummer wird aus NEXT_PUBLIC_WHATSAPP_NUMBER gelesen (im Format
 * ohne Leerzeichen und ohne '+', z.B. '41791234567'). Ist sie nicht gesetzt,
 * rendert die Komponente nichts — so lassen sich Preview-Umgebungen sauber
 * ohne Nummer bauen.
 */
export function WhatsAppButton() {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER
  if (!number) return null

  const text = encodeURIComponent(
    "Grüezi Mord'Z'Nacht, ich habe eine Frage zu …",
  )
  const href = `https://wa.me/${number}?text=${text}`

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Kontakt via WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/40 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-16 sm:w-16"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        className="h-7 w-7 sm:h-8 sm:w-8"
        aria-hidden="true"
        fill="currentColor"
      >
        <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.09-.832-2.335-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.264v.114c-.015.99.472 1.977 1.017 2.78 1.23 1.82 2.506 3.41 4.554 4.34.616.287 2.035.888 2.722.888.817 0 2.15-.515 2.394-1.332.15-.495.15-.932.072-1.032-.1-.15-.33-.215-.602-.33-.268-.128-1.46-.71-1.675-.78zM16.065 5.805c-5.635 0-10.218 4.58-10.218 10.218 0 1.99.568 3.925 1.64 5.596L6 26.215l4.75-1.486a10.176 10.176 0 0 0 5.315 1.486c5.635 0 10.22-4.58 10.22-10.217 0-5.637-4.586-10.22-10.22-10.22z"/>
      </svg>
    </a>
  )
}
