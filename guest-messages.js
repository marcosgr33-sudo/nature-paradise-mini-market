// Shared formatting for guest enquiries directed to Nature Paradise.
const guestLanguages = {es:'Español', en:'Inglés', fr:'Francés', de:'Alemán'};

export function hostMessage({language, paragraphs = [], question = ''}) {
  const parts = ['¡Hola, Nature Paradise Jarabacoa!', ...paragraphs];
  if (language) parts.push('*Idioma del huésped:* ' + (guestLanguages[language] || language));
  if (question) parts.push(question);
  parts.push('Muchas gracias.');
  return parts.filter(Boolean).join('\n\n');
}

export function hostWhatsApp(options) {
  return 'https://wa.me/18497503039?text=' + encodeURIComponent(hostMessage(options));
}
