import { useState, useEffect, useMemo } from 'react';
import type { Tables } from '@/integrations/supabase/types';

type Task = Tables<'tasks'> & {
  bid_count?: number;
};

interface SearchFilters {
  searchQuery: string;
  categorySlug: string;
  minBudget: number;
  maxBudget: number;
  locationType: string;
  isUrgent: boolean | null;
  sortBy: 'newest' | 'budget_high' | 'budget_low' | 'popular';
}

export const useTaskSearch = (tasks: Task[]) => {
  const [filters, setFilters] = useState<SearchFilters>({
    searchQuery: '',
    categorySlug: '',
    minBudget: 0,
    maxBudget: 100000,
    locationType: '',
    isUrgent: null,
    sortBy: 'newest',
  });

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

    // Sort
    switch (filters.sortBy) {
      case 'newest':
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'budget_high':
        result.sort((a, b) => b.budget - a.budget);
        break;
      case 'budget_low':
        result.sort((a, b) => a.budget - b.budget);
        break;
      case 'popular':
        result.sort((a, b) => (b.bid_count || 0) - (a.bid_count || 0));
        break;
    }

    return result;
  }, [tasks, debouncedSearch, filters]);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      searchQuery: '',
      categorySlug: '',
      minBudget: 0,
      maxBudget: 100000,
      locationType: '',
      isUrgent: null,
      sortBy: 'newest',
    });
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.categorySlug) count++;
    if (filters.minBudget > 0 || filters.maxBudget < 100000) count++;
    if (filters.locationType) count++;
    if (filters.isUrgent !== null) count++;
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
