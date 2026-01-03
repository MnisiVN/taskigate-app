import { useState, useEffect, useMemo } from 'react';
import type { Tables } from '@/integrations/supabase/types';

type Task = Tables<'tasks'> & {
  bid_count?: number;
};

export interface SearchFilters {
  searchQuery: string;
  categorySlug: string;
  minBudget: number;
  maxBudget: number;
  locationType: string;
  isUrgent: boolean | null;
  sortBy: 'recommended' | 'newest' | 'due_soon' | 'closest' | 'budget_high' | 'budget_low' | 'popular';
  availableTasksOnly: boolean;
  tasksWithNoBids: boolean;
  location: string;
  invitedOnly: boolean;
}

const DEFAULT_FILTERS: SearchFilters = {
  searchQuery: '',
  categorySlug: '',
  minBudget: 0,
  maxBudget: 100000,
  locationType: '',
  isUrgent: null,
  sortBy: 'recommended',
  availableTasksOnly: false,
  tasksWithNoBids: false,
  location: '',
  invitedOnly: false,
};

// Load initial filters from localStorage
const getInitialFilters = (): SearchFilters => {
  try {
    const saved = localStorage.getItem('discoverFilterPreferences');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_FILTERS,
        isUrgent: parsed.isUrgent ?? null,
        tasksWithNoBids: parsed.tasksWithNoBids ?? false,
      };
    }
  } catch {
    // Ignore parse errors
  }
  return DEFAULT_FILTERS;
};

export const useTaskSearch = (tasks: Task[], userLocation?: string | null, userId?: string | null) => {
  const [filters, setFilters] = useState<SearchFilters>(getInitialFilters);

  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.searchQuery]);

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    // Search filter
    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase();
      result = result.filter(task =>
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        task.category?.toLowerCase().includes(query) ||
        task.location?.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (filters.categorySlug) {
      result = result.filter(task => task.category_slug === filters.categorySlug);
    }

    // Budget filter
    result = result.filter(task => 
      task.budget >= filters.minBudget && 
      task.budget <= filters.maxBudget
    );

    // Location type filter
    if (filters.locationType) {
      result = result.filter(task => task.location_type === filters.locationType);
    }

    // Urgency filter
    if (filters.isUrgent !== null) {
      result = result.filter(task => task.is_urgent === filters.isUrgent);
    }

    // Available tasks only filter
    if (filters.availableTasksOnly) {
      result = result.filter(task => task.status === 'open');
    }

    // Tasks with no bids filter
    if (filters.tasksWithNoBids) {
      result = result.filter(task => !task.bid_count || task.bid_count === 0);
    }

    // Location filter
    if (filters.location) {
      result = result.filter(task => 
        task.location?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    // Invited only filter - show tasks where user is preferred tasker
    if (filters.invitedOnly && userId) {
      result = result.filter(task => task.preferred_tasker_id === userId);
    }

    // Sort and filter based on sortBy
    switch (filters.sortBy) {
      case 'recommended':
        // Combination of recency and bid activity
        result.sort((a, b) => {
          const aScore = new Date(a.created_at).getTime() / 1000000 + (a.bid_count || 0) * 10;
          const bScore = new Date(b.created_at).getTime() / 1000000 + (b.bid_count || 0) * 10;
          return bScore - aScore;
        });
        break;
      case 'newest':
        // Filter to tasks created in last 48 hours
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        result = result.filter(task => new Date(task.created_at) > twoDaysAgo);
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'due_soon':
        result.sort((a, b) => {
          const aDate = a.specific_date ? new Date(a.specific_date).getTime() : Infinity;
          const bDate = b.specific_date ? new Date(b.specific_date).getTime() : Infinity;
          return aDate - bDate;
        });
        break;
      case 'closest':
        // Filter to tasks in the same city/region as user
        if (userLocation) {
          // Extract city from user location (e.g., "Johannesburg, Gauteng" -> "Johannesburg")
          const userCity = userLocation.split(',')[0].trim().toLowerCase();
          result = result.filter(task => {
            if (!task.location || task.location_type !== 'in-person') return false;
            const taskCity = task.location.split(',')[0].trim().toLowerCase();
            return taskCity.includes(userCity) || userCity.includes(taskCity);
          });
        } else {
          // If no user location, just show tasks with location
          result = result.filter(task => task.location && task.location_type === 'in-person');
        }
        result.sort((a, b) => {
          if (a.location && !b.location) return -1;
          if (!a.location && b.location) return 1;
          return 0;
        });
        break;
      case 'budget_high':
        result.sort((a, b) => b.budget - a.budget);
        break;
      case 'budget_low':
        result.sort((a, b) => a.budget - b.budget);
        break;
      case 'popular':
        // Filter to tasks with at least 1 bid
        result = result.filter(task => (task.bid_count || 0) > 0);
        result.sort((a, b) => (b.bid_count || 0) - (a.bid_count || 0));
        // Limit to top 10 trending tasks
        result = result.slice(0, 10);
        break;
    }

    return result;
  }, [tasks, debouncedSearch, filters, userLocation, userId]);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  // Persist isUrgent and tasksWithNoBids to localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('discoverFilterPreferences');
      const current = saved ? JSON.parse(saved) : {};
      localStorage.setItem('discoverFilterPreferences', JSON.stringify({
        ...current,
        isUrgent: filters.isUrgent,
        tasksWithNoBids: filters.tasksWithNoBids,
      }));
    } catch {
      // Ignore storage errors
    }
  }, [filters.isUrgent, filters.tasksWithNoBids]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.categorySlug) count++;
    if (filters.minBudget > 0 || filters.maxBudget < 100000) count++;
    // locationType and isUrgent filters do not add to badge count
    if (filters.availableTasksOnly) count++;
    if (filters.tasksWithNoBids) count++;
    if (filters.location) count++;
    return count;
  }, [filters]);

  return {
    filters,
    filteredTasks,
    updateFilter,
    clearFilters,
    activeFiltersCount,
  };
};
