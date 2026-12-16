import { useState } from 'react';
import { categoryApi } from '../api/category.api.js';
import { taskApi } from '../api/task.api.js';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { AiInsightsPanel } from '../components/dashboard/AiInsightsPanel.jsx';
import { ProgressBreakdown } from '../components/dashboard/ProgressBreakdown.jsx';
import { StatsOverview } from '../components/dashboard/StatsOverview.jsx';
import { Header } from '../components/layout/Header.jsx';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { CategoryManagerModal } from '../components/tasks/CategoryManagerModal.jsx';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal.jsx';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';
import { QuickAddTask } from '../components/tasks/QuickAddTask.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';
import { TaskToolbar } from '../components/tasks/TaskToolbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDashboardData } from '../hooks/useDashboardData.js';
import { computeStatusTransitionPayload, computeStepUpdatePayload } from '../utils/taskHelpers.js';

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
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingTask, setViewingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);

  const openNewTaskModal = () => {
    setEditingTask(null);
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
          onOpenNewTask={openNewTaskModal}
        />

        <main className="workspace-content">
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

          <TaskToolbar
            filters={filters}
            categories={categories}
            hasActiveFilters={hasActiveFilters}
            onChangeFilter={setFilter}
            onResetFilters={resetFilters}
          />

          <TaskList
            tasks={tasks}
            loading={tasksLoading}
            error={tasksError}
            hasActiveFilters={hasActiveFilters}
            onRetry={fetchTasks}
            onResetFilters={resetFilters}
            onNewTask={openNewTaskModal}
            onStatusChange={handleStatusChange}
            onToggleStep={handleToggleStepInline}
            onView={(task) => setViewingTask(task)}
            onEdit={(task) => {
              setEditingTask(task);
              setTaskModalOpen(true);
            }}
            onDelete={(task) => setDeletingTask(task)}
          />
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
