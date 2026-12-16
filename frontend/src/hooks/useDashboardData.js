import { useCallback, useEffect, useMemo, useState } from 'react';
import { aiApi } from '../api/ai.api.js';
import { categoryApi } from '../api/category.api.js';
import { taskApi } from '../api/task.api.js';
import { useDebounce } from './useDebounce.js';

export const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  overdue: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

/**
 * Encapsulates dashboard tasks, statistics, categories, daily brief, and filter state.
 */
export const useDashboardData = () => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 220);

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState('');

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [categories, setCategories] = useState([]);

  const [brief, setBrief] = useState(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState('');
  const [briefFocusArea, setBriefFocusArea] = useState('');

  const fetchCategories = useCallback(async () => {
    try {
      const data = await categoryApi.list();
      setCategories(data.categories || []);
    } catch {
      // Categories errors remain silent when transient; primary task query surfaces connectivity state.
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await taskApi.stats();
      setStats(data);
    } catch {
      // Non-blocking metrics refresh
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError('');
    try {
      const data = await taskApi.list({
        search: debouncedSearch,
        status: filters.status,
        priority: filters.priority,
        category: filters.category,
        overdue: filters.overdue,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      setTasks(data.tasks || []);
    } catch (err) {
      setTasksError(err.message || 'Could not load tasks.');
    } finally {
      setTasksLoading(false);
    }
  }, [
    debouncedSearch,
    filters.status,
    filters.priority,
    filters.category,
    filters.overdue,
    filters.sortBy,
    filters.sortOrder,
  ]);

  const fetchDailyBrief = useCallback(
    async (focusAreaOverride) => {
      const targetFocus =
        focusAreaOverride !== undefined ? focusAreaOverride : briefFocusArea;
      if (focusAreaOverride !== undefined) {
        setBriefFocusArea(focusAreaOverride);
      }

      setBriefLoading(true);
      setBriefError('');
      try {
        const data = await aiApi.dailyBrief(targetFocus ? { focusArea: targetFocus } : {});
        setBrief(data);
      } catch (err) {
        setBriefError(err.message || 'Unable to load daily focus suggestions.');
      } finally {
        setBriefLoading(false);
      }
    },
    [briefFocusArea]
  );

  useEffect(() => {
    fetchCategories();
    fetchStats();
    fetchDailyBrief('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const refreshWorkspace = useCallback(async () => {
    await Promise.all([fetchTasks(), fetchStats(), fetchCategories()]);
  }, [fetchTasks, fetchStats, fetchCategories]);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const selectSidebarView = useCallback((viewId) => {
    if (viewId === 'all') {
      setFilters((prev) => ({ ...prev, status: 'all', category: 'all', overdue: '' }));
    } else if (viewId === 'overdue') {
      setFilters((prev) => ({ ...prev, status: 'all', category: 'all', overdue: 'true' }));
    } else {
      setFilters((prev) => ({ ...prev, status: viewId, category: 'all', overdue: '' }));
    }
  }, []);

  const selectSidebarCategory = useCallback((categoryId) => {
    setFilters((prev) => ({
      ...prev,
      status: 'all',
      overdue: '',
      category: categoryId,
    }));
  }, []);

  const activeSidebarView = useMemo(() => {
    if (filters.overdue === 'true') return 'overdue';
    if (filters.status === 'in_progress') return 'in_progress';
    if (filters.status === 'completed') return 'completed';
    return 'all';
  }, [filters.overdue, filters.status]);

  const currentViewTitle = useMemo(() => {
    if (filters.category === 'uncategorized') return 'Uncategorized';
    if (filters.category !== 'all') {
      const match = categories.find((c) => c.id === filters.category);
      if (match) return match.name;
    }
    if (filters.overdue === 'true') return 'Overdue';
    if (filters.status === 'in_progress') return 'In Progress';
    if (filters.status === 'completed') return 'Completed';
    if (filters.status === 'todo') return 'To Do';
    return 'All Tasks';
  }, [filters.category, filters.overdue, filters.status, categories]);

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        filters.search ||
          filters.status !== 'all' ||
          filters.priority !== 'all' ||
          filters.category !== 'all' ||
          filters.overdue === 'true'
      ),
    [filters]
  );

  return {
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
  };
};
