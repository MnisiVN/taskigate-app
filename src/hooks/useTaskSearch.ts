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

type AppRole = 'client' | 'tasker' | 'admin' | null | undefined;

const getDefaultFilters = (role?: AppRole): SearchFilters => ({
  searchQuery: '',
  categorySlug: '',
  minBudget: 0,
  maxBudget: 100000,
  locationType: '',
  isUrgent: null,
  sortBy: 'recommended',
  // These are tasker-only controls; for clients/admin keep them off
  availableTasksOnly: role === 'tasker',
  tasksWithNoBids: false,
  location: '',
  invitedOnly: false,
});

// Load initial filters from localStorage
const getInitialFilters = (role?: AppRole): SearchFilters => {
  const defaults = getDefaultFilters(role);

  try {
    const saved = localStorage.getItem('discoverFilterPreferences');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...defaults,
        isUrgent: parsed.isUrgent ?? null,
        sortBy: parsed.sortBy ?? 'recommended',
        // Only taskers should restore these prefs
        ...(role === 'tasker'
          ? {
              tasksWithNoBids: parsed.tasksWithNoBids ?? false,
              availableTasksOnly: parsed.availableTasksOnly ?? true,
            }
          : {
              tasksWithNoBids: false,
              availableTasksOnly: false,
            }),
      };
    }
  } catch {
    // Ignore parse errors
  }

  return defaults;
};

export const useTaskSearch = (
  tasks: Task[],
  userLocation?: string | null,
  userId?: string | null,
  role?: AppRole
) => {
  const [filters, setFilters] = useState<SearchFilters>(() => getInitialFilters(role));

  const [debouncedSearch, setDebouncedSearch] = useState('');

  // If the user is not a tasker, forcibly disable tasker-only filters
  useEffect(() => {
    if (role !== 'tasker' && (filters.availableTasksOnly || filters.tasksWithNoBids)) {
      setFilters(prev => ({
        ...prev,
        availableTasksOnly: false,
        tasksWithNoBids: false,
      }));
    }
  }, [role, filters.availableTasksOnly, filters.tasksWithNoBids]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.searchQuery]);

  const filteredTasks = useMemo(() => {
    const effectiveFilters =
      role === 'tasker'
        ? filters
        : {
            ...filters,
            availableTasksOnly: false,
            tasksWithNoBids: false,
          };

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
    if (effectiveFilters.categorySlug) {
      result = result.filter(task => task.category_slug === effectiveFilters.categorySlug);
    }

    // Budget filter
    result = result.filter(
      task => task.budget >= effectiveFilters.minBudget && task.budget <= effectiveFilters.maxBudget
    );

    // Location type filter
    if (effectiveFilters.locationType) {
      result = result.filter(task => task.location_type === effectiveFilters.locationType);
    }

    // Urgency filter
    if (effectiveFilters.isUrgent !== null) {
      result = result.filter(task => task.is_urgent === effectiveFilters.isUrgent);
    }

    // Available tasks only filter (tasker-only)
    if (effectiveFilters.availableTasksOnly) {
      result = result.filter(task => task.status === 'open');
    }

    // Tasks with no bids filter (tasker-only)
    if (effectiveFilters.tasksWithNoBids) {
      result = result.filter(task => !task.bid_count || task.bid_count === 0);
    }

    // Location filter
    if (effectiveFilters.location) {
      result = result.filter(task =>
        task.location?.toLowerCase().includes(effectiveFilters.location.toLowerCase())
      );
    }

    // Invited only filter - show tasks where user is preferred tasker
    if (effectiveFilters.invitedOnly && userId) {
      result = result.filter(task => task.preferred_tasker_id === userId);
    }

    // Sort based on sortBy - NEVER filter, only sort
    switch (effectiveFilters.sortBy) {
      case 'recommended':
        // Combination of recency and bid activity
        result.sort((a, b) => {
          const aScore = new Date(a.created_at).getTime() / 1000000 + (a.bid_count || 0) * 10;
          const bScore = new Date(b.created_at).getTime() / 1000000 + (b.bid_count || 0) * 10;
          return bScore - aScore;
        });
        break;
      case 'newest':
        // Sort by creation date, newest first
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'due_soon':
        // Sort by specific_date ascending, tasks without dates go to the end
        result.sort((a, b) => {
          const aDate = a.specific_date ? new Date(a.specific_date).getTime() : Infinity;
          const bDate = b.specific_date ? new Date(b.specific_date).getTime() : Infinity;
          return aDate - bDate;
        });
        break;
      case 'closest':
        // Sort by location proximity to user, tasks without location go to the end
        if (userLocation) {
          const userCity = userLocation.split(',')[0].trim().toLowerCase();
          result.sort((a, b) => {
            const aMatches =
              a.location?.split(',')[0]?.trim().toLowerCase().includes(userCity) ||
              userCity.includes(a.location?.split(',')[0]?.trim().toLowerCase() || '');
            const bMatches =
              b.location?.split(',')[0]?.trim().toLowerCase().includes(userCity) ||
              userCity.includes(b.location?.split(',')[0]?.trim().toLowerCase() || '');
            if (aMatches && !bMatches) return -1;
            if (!aMatches && bMatches) return 1;
            // Secondary sort: tasks with location before those without
            if (a.location && !b.location) return -1;
            if (!a.location && b.location) return 1;
            return 0;
          });
        } else {
          // No user location - just sort tasks with location first
          result.sort((a, b) => {
            if (a.location && !b.location) return -1;
            if (!a.location && b.location) return 1;
            return 0;
          });
        }
        break;
      case 'budget_high':
        result.sort((a, b) => (b.budget ?? 0) - (a.budget ?? 0));
        break;
      case 'budget_low':
        result.sort((a, b) => (a.budget ?? 0) - (b.budget ?? 0));
        break;
      case 'popular':
        // Sort by bid count descending
        result.sort((a, b) => (b.bid_count || 0) - (a.bid_count || 0));
        break;
    }

    return result;
  }, [tasks, debouncedSearch, filters, userLocation, userId, role]);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(getDefaultFilters(role));
  };

  // Persist user prefs to localStorage
  // - taskers: persist availability toggles too
  // - clients/admin: ignore availability toggles entirely
  useEffect(() => {
    try {
      const saved = localStorage.getItem('discoverFilterPreferences');
      const current = saved ? JSON.parse(saved) : {};

      const base = {
        ...current,
        isUrgent: filters.isUrgent,
        sortBy: filters.sortBy,
      };

      const next =
        role === 'tasker'
          ? {
              ...base,
              tasksWithNoBids: filters.tasksWithNoBids,
              availableTasksOnly: filters.availableTasksOnly,
            }
          : base;

      localStorage.setItem('discoverFilterPreferences', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, [filters.isUrgent, filters.tasksWithNoBids, filters.sortBy, filters.availableTasksOnly, role]);

  const activeFiltersCount = useMemo(() => {
    const effectiveFilters =
      role === 'tasker'
        ? filters
        : {
            ...filters,
            availableTasksOnly: false,
            tasksWithNoBids: false,
          };

    let count = 0;
    if (effectiveFilters.searchQuery) count++;
    if (effectiveFilters.categorySlug) count++;
    if (effectiveFilters.minBudget > 0 || effectiveFilters.maxBudget < 100000) count++;
    // locationType and isUrgent filters do not add to badge count
    if (role === 'tasker' && effectiveFilters.availableTasksOnly) count++;
    if (role === 'tasker' && effectiveFilters.tasksWithNoBids) count++;
    if (effectiveFilters.location) count++;
    return count;
  }, [filters, role]);

  return {
    filters,
    filteredTasks,
    updateFilter,
    clearFilters,
    activeFiltersCount,
  };
};
