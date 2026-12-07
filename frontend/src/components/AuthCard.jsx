// Shared frame for the login and signup screens.
export default function AuthCard({ title, intro, children, footer }) {
  return (
    <div className="auth-wrap">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title" className="h3 mb-1">{title}</h1>
        {intro && <p className="text-muted mb-4">{intro}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </section>
    </div>
  );
}
