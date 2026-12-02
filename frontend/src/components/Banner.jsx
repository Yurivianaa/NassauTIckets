// Aviso de modo degradado (backend/banco indisponível)
export default function Banner({ show, children }) {
  if (!show) return null;
  return <div className="banner" role="alert">{children}</div>;
}
