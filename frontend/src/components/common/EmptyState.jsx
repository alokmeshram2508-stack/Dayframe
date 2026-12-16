export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card empty-state">
    {Icon && (
      <div className="empty-icon">
        <Icon size={24} />
      </div>
    )}
    <h3>{title}</h3>
    <p>{description}</p>
    {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
  </div>
);
