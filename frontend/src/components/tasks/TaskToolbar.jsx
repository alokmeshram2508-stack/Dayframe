import { ArrowUpDown, Kanban, LayoutList, RotateCcw, Search } from 'lucide-react';

export const TaskToolbar = ({
  filters,
  categories,
  hasActiveFilters,
  onChangeFilter,
  onResetFilters,
  viewMode = 'board',
  onChangeViewMode,
}) => (
  <section className="toolbar-strip" aria-label="Search, filter, and sort tasks">
    <div className="toolbar-row">
      <div className="search-box">
        <Search size={16} />
        <input
          id="task-search-input"
          name="search"
          type="search"
          className="input"
          value={filters.search}
          onChange={(e) => onChangeFilter('search', e.target.value)}
          placeholder="Search tasks by title or description..."
          aria-label="Search tasks"
        />
      </div>

      <select
        id="filter-status"
        name="status"
        className="select filter-select"
        value={filters.status}
        onChange={(e) => onChangeFilter('status', e.target.value)}
        aria-label="Filter by status"
      >
        <option value="all">All Statuses</option>
        <option value="todo">To Do</option>
        <option value="in_progress">In Progress</option>
        <option value="completed">Completed</option>
      </select>

      <select
        id="filter-priority"
        name="priority"
        className="select filter-select"
        value={filters.priority}
        onChange={(e) => onChangeFilter('priority', e.target.value)}
        aria-label="Filter by priority"
      >
        <option value="all">All Priorities</option>
        <option value="urgent">Urgent</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      <select
        id="filter-category"
        name="category"
        className="select filter-select"
        value={filters.category}
        onChange={(e) => onChangeFilter('category', e.target.value)}
        aria-label="Filter by category"
      >
        <option value="all">All Categories</option>
        <option value="uncategorized">Uncategorized</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </select>

      <select
        id="sort-by"
        name="sortBy"
        className="select filter-select"
        value={filters.sortBy}
        onChange={(e) => onChangeFilter('sortBy', e.target.value)}
        aria-label="Sort tasks by"
      >
        <option value="createdAt">Sort: Created</option>
        <option value="dueDate">Sort: Deadline</option>
        <option value="priority">Sort: Priority</option>
        <option value="title">Sort: Title</option>
        <option value="updatedAt">Sort: Updated</option>
      </select>

      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => onChangeFilter('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
        title="Toggle sort direction"
      >
        <ArrowUpDown size={14} />
        <span>{filters.sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
      </button>

      <button
        type="button"
        className={`btn btn-sm ${filters.overdue === 'true' ? 'btn-danger' : 'btn-secondary'}`}
        onClick={() =>
          onChangeFilter('overdue', filters.overdue === 'true' ? '' : 'true')
        }
      >
        Overdue only
      </button>

      {hasActiveFilters && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      )}

      {onChangeViewMode && (
        <div className="view-toggle" role="group" aria-label="Task view mode">
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('board')}
            aria-pressed={viewMode === 'board'}
          >
            <Kanban size={14} />
            <span>Board</span>
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('list')}
            aria-pressed={viewMode === 'list'}
          >
            <LayoutList size={14} />
            <span>List</span>
          </button>
        </div>
      )}
    </div>
  </section>
);
