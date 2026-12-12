export default function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">✳</div>
      <h2>{title}</h2>
      <p>{message}</p>
      {action}
    </div>
  );
}
