import { useState } from 'react';
import { Kanban, LayoutList, Plus, Sparkles } from 'lucide-react';
import { categoryApi } from '../api/category.api.js';
import { taskApi } from '../api/task.api.js';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { AiInsightsPanel } from '../components/dashboard/AiInsightsPanel.jsx';
import { ProgressBreakdown } from '../components/dashboard/ProgressBreakdown.jsx';
import { StatsOverview } from '../components/dashboard/StatsOverview.jsx';
import { Header } from '../components/layout/Header.jsx';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { CategoryManagerModal } from '../components/tasks/CategoryManagerModal.jsx';
import { QuickAddTask } from '../components/tasks/QuickAddTask.jsx';
import { TaskBoard } from '../components/tasks/TaskBoard.jsx';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal.jsx';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';
import { TaskToolbar } from '../components/tasks/TaskToolbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDashboardData } from '../hooks/useDashboardData.js';
import { getTimeGreeting } from '../utils/date.js';
import { computeStatusTransitionPayload, computeStepUpdatePayload } from '../utils/taskHelpers.js';

const getInitialViewMode = () => {
  try {
    const saved = localStorage.getItem('dayframe_view_mode');
    return saved === 'list' ? 'list' : 'board';
  } catch {
    return 'board';
  }
};

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const { pushToast } = useToast();

  const {
    filters,
    tasks,
    tasksLoading,
    tasksError,
    stats,
    statsLoading,
    categories,
    brief,
    briefLoading,
    briefError,
    activeSidebarView,
    currentViewTitle,
    hasActiveFilters,
    fetchTasks,
    fetchCategories,
    fetchDailyBrief,
    refreshWorkspace,
    setFilter,
    resetFilters,
    selectSidebarView,
    selectSidebarCategory,
  } = useDashboardData();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultNewStatus, setDefaultNewStatus] = useState('todo');
  const [viewingTask, setViewingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);

  const handleChangeViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('dayframe_view_mode', mode);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const openNewTaskModal = (status = 'todo') => {
    setEditingTask(null);
    setDefaultNewStatus(typeof status === 'string' ? status : 'todo');
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await taskApi.update(editingTask.id, payload);
      pushToast('Task updated.', 'success');
    } else {
      await taskApi.create(payload);
      pushToast('Task created.', 'success');
    }
    await refreshWorkspace();
    fetchDailyBrief();
  };

  const handleQuickCreateTask = async (payload) => {
    await taskApi.create(payload);
    pushToast('Task added.', 'success');
    await refreshWorkspace();
    fetchDailyBrief();
  };

  const handleUpdateTaskInline = async (taskId, updates) => {
    const data = await taskApi.update(taskId, updates);
    if (viewingTask?.id === taskId) {
      setViewingTask(data.task);
    }
    await refreshWorkspace();
    return data.task;
  };

  const handleStatusChange = async (task, nextStatus) => {
    try {
      const payload = computeStatusTransitionPayload(task, nextStatus);
      await handleUpdateTaskInline(task.id, payload);
      const label =
        nextStatus === 'completed'
          ? 'Task completed!'
          : nextStatus === 'in_progress'
            ? 'Task started — moved to In Progress.'
            : 'Task reopened.';
      pushToast(label, 'success');
      fetchDailyBrief();
    } catch (err) {
      pushToast(err.message || 'Could not update task status.', 'error');
    }
  };

  const handleToggleStepInline = async (task, stepIndex) => {
    const nextSteps = (task.steps || []).map((step, idx) =>
      idx === stepIndex
        ? { text: step.text, completed: !step.completed }
        : { text: step.text, completed: step.completed }
    );
    const payload = computeStepUpdatePayload(task, nextSteps);
    try {
      await handleUpdateTaskInline(task.id, payload);
      if (payload.status === 'completed') {
        pushToast('All steps checked — task completed!', 'success');
        fetchDailyBrief();
      } else if (payload.status === 'in_progress' && task.status === 'todo') {
        pushToast('Started task — moved to In Progress.', 'info');
        fetchDailyBrief();
      }
    } catch (err) {
      pushToast(err.message || 'Could not update checklist step.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeleteLoading(true);
    try {
      await taskApi.remove(deletingTask.id);
      pushToast('Task deleted.', 'info');
      setDeletingTask(null);
      await refreshWorkspace();
      fetchDailyBrief();
    } catch (err) {
      pushToast(err.message || 'Could not delete task.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleCreateCategory = async (payload) => {
    await categoryApi.create(payload);
    pushToast('Category added.', 'success');
    await fetchCategories();
  };

  const handleDeleteCategory = async (categoryId) => {
    await categoryApi.remove(categoryId);
    if (filters.category === categoryId) {
      setFilter('category', 'all');
    }
    pushToast('Category deleted.', 'info');
    await refreshWorkspace();
  };

  const handleOpenTaskById = async (taskId) => {
    const localMatch = tasks.find((t) => t.id === taskId);
    if (localMatch) {
      setViewingTask(localMatch);
      return;
    }
    try {
      const data = await taskApi.getById(taskId);
      setViewingTask(data.task);
    } catch (err) {
      pushToast(err.message || 'Could not open task details.', 'error');
    }
  };

  const summary = stats?.summary || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    completionRate: 0,
    totalSteps: 0,
    completedSteps: 0,
  };
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        stats={stats}
        categories={categories}
        activeView={activeSidebarView}
        selectedCategory={filters.category}
        onSelectView={selectSidebarView}
        onSelectCategory={selectSidebarCategory}
        onOpenCategories={() => setCategoriesModalOpen(true)}
        onLogout={logout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-column">
        <Header
          viewTitle={currentViewTitle}
          userName={user?.name}
          onOpenMenu={() => setSidebarOpen(true)}
          onOpenNewTask={() => openNewTaskModal('todo')}
        />

        <main className="workspace-content">
          <section className="hero-banner" aria-label="Workspace overview">
            <div className="hero-copy">
              <span className="hero-eyebrow">
                <Sparkles size={13} />
                <span>Dayframe Workspace</span>
              </span>
              <h2>
                {getTimeGreeting()}, {firstName}.{' '}
                <span>
                  {summary.total === 0
                    ? 'Start your day with a clear plan.'
                    : summary.inProgress > 0
                      ? `You have ${summary.inProgress} active ${
                          summary.inProgress === 1 ? 'task' : 'tasks'
                        } in motion.`
                      : `${summary.todo} ${
                          summary.todo === 1 ? 'task' : 'tasks'
                        } queued and ready to start.`}
                </span>
              </h2>
              <p className="hero-sub">
                Organize priorities across your Kanban board, break goals into AI action steps, and
                track completion in real time.
              </p>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric-pill">
                <span className="hero-metric-label">Completion</span>
                <strong className="hero-metric-val">{summary.completionRate}%</strong>
              </div>
              <div className="hero-metric-pill">
                <span className="hero-metric-label">Steps Done</span>
                <strong className="hero-metric-val">
                  {summary.completedSteps}/{summary.totalSteps}
                </strong>
              </div>
              <button
                type="button"
                className="btn btn-primary hero-cta"
                onClick={() => openNewTaskModal('todo')}
              >
                <Plus size={16} />
                <span>Create Task</span>
              </button>
            </div>
          </section>

          <StatsOverview
            stats={stats}
            loading={statsLoading}
            activeView={activeSidebarView}
            onSelectView={selectSidebarView}
          />

          <div className="insights-split">
            <ProgressBreakdown stats={stats} />
            <AiInsightsPanel
              brief={brief}
              loading={briefLoading}
              error={briefError}
              onRefresh={fetchDailyBrief}
              onSelectTaskId={handleOpenTaskById}
            />
          </div>

          <QuickAddTask categories={categories} onCreateTask={handleQuickCreateTask} />

          <div className="tasks-section-header">
            <div className="tasks-heading-group">
              <h2>
                <span>{currentViewTitle}</span>
                <span className="tasks-count-pill">{tasks.length}</span>
              </h2>
              <p className="section-sub">
                {viewMode === 'board'
                  ? 'Drag tasks between To Do, In Progress, and Completed — or use 1-click actions.'
                  : 'Compact list view with inline step checklists and status actions.'}
              </p>
            </div>

            <div className="view-toggle" role="group" aria-label="Task view mode">
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
                onClick={() => handleChangeViewMode('board')}
                aria-pressed={viewMode === 'board'}
              >
                <Kanban size={15} />
                <span>Board</span>
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => handleChangeViewMode('list')}
                aria-pressed={viewMode === 'list'}
              >
                <LayoutList size={15} />
                <span>List</span>
              </button>
            </div>
          </div>

          <TaskToolbar
            filters={filters}
            categories={categories}
            hasActiveFilters={hasActiveFilters}
            onChangeFilter={setFilter}
            onResetFilters={resetFilters}
          />

          {viewMode === 'board' ? (
            <TaskBoard
              tasks={tasks}
              loading={tasksLoading}
              error={tasksError}
              hasActiveFilters={hasActiveFilters}
              onRetry={fetchTasks}
              onResetFilters={resetFilters}
              onNewTask={(status) => openNewTaskModal(status)}
              onStatusChange={handleStatusChange}
              onToggleStep={handleToggleStepInline}
              onView={(task) => setViewingTask(task)}
              onEdit={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onDelete={(task) => setDeletingTask(task)}
            />
          ) : (
            <TaskList
              tasks={tasks}
              loading={tasksLoading}
              error={tasksError}
              hasActiveFilters={hasActiveFilters}
              onRetry={fetchTasks}
              onResetFilters={resetFilters}
              onNewTask={() => openNewTaskModal('todo')}
              onStatusChange={handleStatusChange}
              onToggleStep={handleToggleStepInline}
              onView={(task) => setViewingTask(task)}
              onEdit={(task) => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              onDelete={(task) => setDeletingTask(task)}
            />
          )}
        </main>
      </div>

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
        defaultStatus={defaultNewStatus}
        categories={categories}
      />

      <TaskDetailModal
        task={viewingTask}
        isOpen={Boolean(viewingTask)}
        onClose={() => setViewingTask(null)}
        onEdit={(task) => {
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
        onUpdateTask={handleUpdateTaskInline}
      />

      <ConfirmModal
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        message={
          deletingTask
            ? `Are you sure you want to permanently delete "${deletingTask.title}"?`
            : ''
        }
        confirmLabel="Delete Task"
        loading={deleteLoading}
      />

      <CategoryManagerModal
        isOpen={categoriesModalOpen}
        onClose={() => setCategoriesModalOpen(false)}
        categories={categories}
        onCreate={handleCreateCategory}
        onDelete={handleDeleteCategory}
      />
    </div>
  );
};
