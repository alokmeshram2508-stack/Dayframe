import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { getTimeGreeting } from '../../utils/date.js';

export const Header = ({ viewTitle, userName, onOpenMenu, onOpenNewTask }) => {
  const { theme, toggleTheme } = useTheme();
  const firstName = userName?.split(' ')[0] || 'there';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="topbar-title">
          <h1>{viewTitle}</h1>
          <p>
            {getTimeGreeting()}, {firstName}
          </p>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <button type="button" className="btn btn-primary" onClick={onOpenNewTask}>
          <Plus size={16} />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
};
