import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderKanban,
  Layers,
  LogOut,
  Settings2,
  X,
} from 'lucide-react';

export const Sidebar = ({
  user,
  stats,
  categories,
  activeView,
  selectedCategory,
  onSelectView,
  onSelectCategory,
  onOpenCategories,
  onLogout,
  isOpen,
  onClose,
}) => {
  const summary = stats?.summary || {};
  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const quickViews = [
    { id: 'all', label: 'All Tasks', icon: Layers, count: summary.total ?? 0 },
    { id: 'in_progress', label: 'In Progress', icon: Clock, count: summary.inProgress ?? 0 },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, count: summary.completed ?? 0 },
    { id: 'overdue', label: 'Overdue', icon: AlertTriangle, count: summary.overdue ?? 0 },
  ];

  const handleViewClick = (viewId) => {
    onSelectView(viewId);
    onClose();
  };

  const handleCategoryClick = (categoryId) => {
    onSelectCategory(categoryId);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div>
          <div className="sidebar-logo">
            <div className="sidebar-brand">
              <div className="brand-mark">
                <CheckSquare size={18} />
              </div>
              <span>TaskFlow</span>
            </div>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          </div>

          <div className="sidebar-section-title">
            <span>Workspace</span>
          </div>
          <nav className="nav-list">
            {quickViews.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id && selectedCategory === 'all';
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleViewClick(item.id)}
                >
                  <span className="nav-item-label">
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </span>
                  <span className="nav-count">{item.count}</span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-section-title" style={{ marginTop: '0.6rem' }}>
            <span>Categories</span>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ border: 'none', padding: '0.15rem 0.4rem', fontSize: '0.75rem' }}
              onClick={onOpenCategories}
              title="Manage categories"
            >
              <Settings2 size={13} />
              <span>Manage</span>
            </button>
          </div>

          <nav className="nav-list">
            <button
              type="button"
              className={`nav-item ${selectedCategory === 'uncategorized' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('uncategorized')}
            >
              <span className="nav-item-label">
                <FolderKanban size={15} />
                <span>Uncategorized</span>
              </span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`nav-item ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => handleCategoryClick(cat.id)}
              >
                <span className="nav-item-label">
                  <span className="cat-dot" style={{ backgroundColor: cat.color }} />
                  <span>{cat.name}</span>
                </span>
                <span className="nav-count">{cat.taskCount ?? 0}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-user">
          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
