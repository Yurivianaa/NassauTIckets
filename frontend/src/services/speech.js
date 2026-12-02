export const TYPE_NAMES = { SP: 'prioritária', SG: 'geral', SE: 'de exames' };

// Áudio da chamada: prioridade, sequencial e guichê. Em "Chamar novamente" vem "Última chamada".
export function speak({ code, type, counter, recall }) {
  if (!('speechSynthesis' in window)) return;
  const seq = code.slice(-3).split('').join(' ');
  const text = `${recall ? 'Última chamada. ' : ''}Senha ${TYPE_NAMES[type]}, ${type.split('').join(' ')} ${seq}. Guichê ${counter}.`;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR';
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
