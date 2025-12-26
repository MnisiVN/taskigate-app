import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { queryKeys } from '@/lib/queryKeys';

export type LoadingStage = 'idle' | 'starting' | 'notifying' | 'complete';

export const useStartTask = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loadingStage, setLoadingStage] = useState<LoadingStage>('idle');

  return {
    loadingStage,
    mutation: useMutation({
      mutationFn: async (taskId: string) => {
        setLoadingStage('starting');
        const { data, error } = await supabase.functions.invoke('start-task', {
          body: { taskId },
        });

        if (error) throw error;
        setLoadingStage('notifying');
        return data;
      },
    onMutate: async (taskId) => {
      // Cancel outgoing refetches to avoid overwriting optimistic update
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.detail(taskId) });
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks.myTasks() });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(queryKeys.tasks.detail(taskId));
      const previousMyTasks = queryClient.getQueryData(queryKeys.tasks.myTasks());

      // Optimistically update task status to 'in_progress'
      queryClient.setQueryData(queryKeys.tasks.detail(taskId), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'in_progress'
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(queryKeys.tasks.myTasks(), (old: any) => {
        if (!old) return old;
        
        const updateTaskInList = (tasks: any[]) => 
          tasks.map(task => 
            task.id === taskId 
              ? { ...task, status: 'in_progress' }
              : task
          );

        return {
          ...old,
          all: updateTaskInList(old.all || []),
          assigned: updateTaskInList(old.assigned || []),
          taskerReadyToStart: (old.taskerReadyToStart || []).filter((t: any) => t.id !== taskId),
          taskerActiveWork: [...(old.taskerActiveWork || []), 
            ...(old.taskerReadyToStart || []).filter((t: any) => t.id === taskId).map((t: any) => ({
              ...t,
              status: 'in_progress'
            }))
          ],
        };
      });

      // Return context with previous values for rollback
      return { previousTask, previousMyTasks };
    },
    onSuccess: async (data, taskId) => {
      setLoadingStage('complete');
      
      // Await refetches to ensure immediate UI updates
      await Promise.all([
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detail(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.detailLegacy(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.tasks.myTasks() }),
        queryClient.refetchQueries({ queryKey: queryKeys.bids.byTask(taskId) }),
        queryClient.refetchQueries({ queryKey: queryKeys.badge.pendingActions() }),
      ]);
      
      // Reset loading stage after data is fresh
      setLoadingStage('idle');
      
      // Navigate to "active work" tab where task now resides
      navigate('/my-tasks?tab=active_work');
    },
    onError: (error: Error, taskId: string, context: any) => {
      setLoadingStage('idle');
      
      // Rollback to previous values on error
      if (context?.previousTask) {
        queryClient.setQueryData(queryKeys.tasks.detail(taskId), context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(queryKeys.tasks.myTasks(), context.previousMyTasks);
      }
      
      const errorMsg = error?.message?.toLowerCase() || '';
      let friendlyMsg = "We couldn't start this task. Please try again.";
      
      if (errorMsg.includes('payment') || errorMsg.includes('escrow') || errorMsg.includes('funded')) {
        friendlyMsg = "Payment hasn't been confirmed yet. Please wait for payment to process.";
      } else if (errorMsg.includes('status') || errorMsg.includes('already')) {
        friendlyMsg = "This task has already been started or is no longer available.";
      } else if (errorMsg.includes('permission') || errorMsg.includes('auth') || errorMsg.includes('unauthorized')) {
        friendlyMsg = "You don't have permission to start this task.";
      } else if (errorMsg.includes('temporarily unavailable') || errorMsg.includes('retry in')) {
        friendlyMsg = "Service temporarily unavailable. " + error.message;
      } else if (errorMsg.includes('connection') || errorMsg.includes('network')) {
        friendlyMsg = "Connection error. Please check your internet and try again.";
      }
      
      toast.error(friendlyMsg);
    },
  })
  };
};
