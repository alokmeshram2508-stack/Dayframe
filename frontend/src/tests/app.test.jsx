import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { aiApi } from '../api/ai.api.js';
import { QuickAddTask } from '../components/tasks/QuickAddTask.jsx';
import { TaskFormModal } from '../components/tasks/TaskFormModal.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';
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
});
