import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { aiApi } from '../api/ai.api.js';
import { ProgressBreakdown } from '../components/dashboard/ProgressBreakdown.jsx';
import { StatsOverview } from '../components/dashboard/StatsOverview.jsx';
import { QuickAddTask } from '../components/tasks/QuickAddTask.jsx';
import { TaskBoard } from '../components/tasks/TaskBoard.jsx';
import { TaskCard } from '../components/tasks/TaskCard.jsx';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';
import { TaskToolbar } from '../components/tasks/TaskToolbar.jsx';
import { computeStatusTransitionPayload, computeStepUpdatePayload } from '../utils/taskHelpers.js';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';

describe('Dayframe Frontend Components', () => {
  it('renders login page and navigates link to register', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register'
    );
  });

  it('displays empty state with reset action when filters match no tasks', () => {
    const onReset = vi.fn();
    render(
      <TaskList
        tasks={[]}
        loading={false}
        error=""
        hasActiveFilters={true}
        onRetry={vi.fn()}
        onResetFilters={onReset}
        onNewTask={vi.fn()}
        onToggleComplete={vi.fn()}
        onView={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText(/no matching tasks found/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear all filters/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('generates and deduplicates breakdown steps, auto-infers priority, and displays AI API errors gracefully', async () => {
    const spyDesc = vi.spyOn(aiApi, 'generateDescription').mockResolvedValueOnce({
      description: 'Urgent production fix checklist',
      suggestedPriority: 'urgent',
      estimatedMinutes: 60,
    });

    const spyBreakdown = vi
      .spyOn(aiApi, 'breakdown')
      .mockResolvedValueOnce({
        steps: [
          { text: 'Define API endpoints', completed: false },
          { text: 'Write Mongoose tests', completed: false },
        ],
        summary: 'Split task into 2 steps.',
      })
      .mockResolvedValueOnce({
        steps: [{ text: 'Define API endpoints', completed: false }],
        summary: 'Duplicate step test',
      })
      .mockRejectedValueOnce(new Error('Upstream AI quota exceeded'));

    render(
      <TaskFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={vi.fn()}
        initialTask={null}
        categories={[{ id: 'cat-1', name: 'Work', color: '#4f46e5' }]}
      />
    );

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Urgent: Build Express Task API' },
    });

    fireEvent.click(screen.getByRole('button', { name: /draft description/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/priority/i)).toHaveValue('urgent');
    });

    fireEvent.click(screen.getByRole('button', { name: /suggest steps/i }));

    await waitFor(() => {
      expect(screen.getByText('Define API endpoints')).toBeInTheDocument();
      expect(screen.getByText('Write Mongoose tests')).toBeInTheDocument();
    });

    // Second breakdown with duplicate step does not create duplicates
    fireEvent.click(screen.getByRole('button', { name: /suggest steps/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Define API endpoints')).toHaveLength(1);
    });

    // Third call triggers error alert
    fireEvent.click(screen.getByRole('button', { name: /suggest steps/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Upstream AI quota exceeded');
    });

    spyDesc.mockRestore();
    spyBreakdown.mockRestore();
  });

  it('supports one-click Auto-plan from QuickAddTask bar', async () => {
    const onCreateTask = vi.fn().mockResolvedValue({});
    const spyDesc = vi.spyOn(aiApi, 'generateDescription').mockResolvedValueOnce({
      description: 'Java practice plan',
      suggestedPriority: 'high',
      estimatedMinutes: 60,
    });
    const spyBreakdown = vi.spyOn(aiApi, 'breakdown').mockResolvedValueOnce({
      steps: [{ text: 'Review Java OOP basics', completed: false }],
    });

    render(
      <QuickAddTask
        categories={[{ id: 'cat-1', name: 'Learning', color: '#d97706' }]}
        onCreateTask={onCreateTask}
      />
    );

    fireEvent.change(screen.getByPlaceholderText(/quick add a task/i), {
      target: { value: 'Learn Java OOP' },
    });
    fireEvent.click(screen.getByRole('button', { name: /auto-plan/i }));

    await waitFor(() => {
      expect(onCreateTask).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Learn Java OOP',
          description: 'Java practice plan',
          priority: 'high',
          aiAssisted: true,
          steps: [{ text: 'Review Java OOP basics', completed: false }],
        })
      );
    });

    spyDesc.mockRestore();
    spyBreakdown.mockRestore();
  });

  it('provides one-click Start/Complete, inline checklist expansion, and auto-status step sync', () => {
    const onStatusChange = vi.fn();
    const onToggleStep = vi.fn();
    const sampleTask = {
      id: 't1',
      title: 'Learn Java',
      description: 'Practice core Java',
      status: 'todo',
      priority: 'high',
      steps: [
        { id: 's1', text: 'Step 1', completed: false },
        { id: 's2', text: 'Step 2', completed: false },
      ],
    };

    render(
      <TaskCard
        task={sampleTask}
        onStatusChange={onStatusChange}
        onToggleStep={onToggleStep}
        onView={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^start$/i }));
    expect(onStatusChange).toHaveBeenCalledWith(sampleTask, 'in_progress');

    fireEvent.click(screen.getByRole('button', { name: /^complete$/i }));
    expect(onStatusChange).toHaveBeenCalledWith(sampleTask, 'completed');

    // Expand inline steps directly on card
    fireEvent.click(screen.getByRole('button', { name: /0\/2 steps/i }));
    fireEvent.click(screen.getByLabelText('Step 1'));
    expect(onToggleStep).toHaveBeenCalledWith(sampleTask, 0);

    // Verify auto-status sync helper: 1/2 -> in_progress, 2/2 -> completed, Complete -> syncs steps
    const started = computeStepUpdatePayload(sampleTask, [
      { text: 'Step 1', completed: true },
      { text: 'Step 2', completed: false },
    ]);
    expect(started.status).toBe('in_progress');

    const finished = computeStepUpdatePayload(
      { ...sampleTask, status: 'in_progress' },
      [
        { text: 'Step 1', completed: true },
        { text: 'Step 2', completed: true },
      ]
    );
    expect(finished.status).toBe('completed');

    const directComplete = computeStatusTransitionPayload(sampleTask, 'completed');
    expect(directComplete.steps.every((s) => s.completed)).toBe(true);
  });

  it('filters board via clickable StatsOverview cards and renders workflow breakdown', () => {
    const onSelectView = vi.fn();
    const stats = {
      summary: {
        total: 4,
        todo: 1,
        inProgress: 2,
        completed: 1,
        overdue: 1,
        dueSoon: 1,
        completionRate: 25,
        totalSteps: 4,
        completedSteps: 2,
      },
      byPriority: [{ priority: 'high', total: 2, completed: 1 }],
      byCategory: [{ categoryId: 'c1', name: 'Work', color: '#4f46e5', total: 4, completed: 1 }],
    };

    render(
      <>
        <StatsOverview stats={stats} loading={false} activeView="all" onSelectView={onSelectView} />
        <ProgressBreakdown stats={stats} />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: /in progress/i }));
    expect(onSelectView).toHaveBeenCalledWith('in_progress');
    expect(screen.getByText(/1 done · 2 active · 1 to do/i)).toBeInTheDocument();
    expect(screen.getByText(/2 \/ 4 steps \(50%\)/i)).toBeInTheDocument();
  });

  it('groups tasks into Kanban columns, supports drag-drop move, and toggles Board/List mode', () => {
    const onStatusChange = vi.fn();
    const onNewTask = vi.fn();
    const onChangeViewMode = vi.fn();

    const boardTasks = [
      { id: 't-1', title: 'Draft architecture doc', status: 'todo', priority: 'medium', steps: [] },
      { id: 't-2', title: 'Build API auth', status: 'in_progress', priority: 'high', aiAssisted: true, steps: [] },
      { id: 't-3', title: 'Setup MongoDB', status: 'completed', priority: 'low', steps: [] },
    ];

    render(
      <>
        <TaskToolbar
          filters={{ search: '', status: 'all', priority: 'all', category: 'all', overdue: '', sortBy: 'createdAt', sortOrder: 'desc' }}
          categories={[]}
          hasActiveFilters={false}
          onChangeFilter={vi.fn()}
          onResetFilters={vi.fn()}
          viewMode="board"
          onChangeViewMode={onChangeViewMode}
        />
        <TaskBoard
          tasks={boardTasks}
          loading={false}
          error=""
          hasActiveFilters={false}
          onRetry={vi.fn()}
          onResetFilters={vi.fn()}
          onNewTask={onNewTask}
          onStatusChange={onStatusChange}
          onToggleStep={vi.fn()}
          onView={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </>
    );

    expect(screen.getByLabelText('To Do column')).toHaveTextContent('Draft architecture doc');
    expect(screen.getByLabelText('In Progress column')).toHaveTextContent('Build API auth');
    expect(screen.getByLabelText('In Progress column')).toHaveTextContent('AI Plan');
    expect(screen.getByLabelText('Completed column')).toHaveTextContent('Setup MongoDB');

    fireEvent.click(screen.getByRole('button', { name: 'Add task to In Progress' }));
    expect(onNewTask).toHaveBeenCalledWith('in_progress');

    fireEvent.click(screen.getByRole('button', { name: /^list$/i }));
    expect(onChangeViewMode).toHaveBeenCalledWith('list');

    // Drag card from To Do column to Completed column
    const draftCard = screen.getByText('Draft architecture doc').closest('article');
    const completedCol = screen.getByLabelText('Completed column');
    fireEvent.dragStart(draftCard, { dataTransfer: { setData: vi.fn(), getData: () => 't-1' } });
    fireEvent.drop(completedCol, { dataTransfer: { getData: () => 't-1' } });
    expect(onStatusChange).toHaveBeenCalledWith(boardTasks[0], 'completed');
  });
});
