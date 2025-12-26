import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
      await queryClient.cancelQueries({ queryKey: ['tasks', taskId] });
      await queryClient.cancelQueries({ queryKey: ['my-tasks'] });

      // Snapshot previous values
      const previousTask = queryClient.getQueryData(['tasks', taskId]);
      const previousMyTasks = queryClient.getQueryData(['my-tasks']);

      // Optimistically update task status to 'in_progress'
      queryClient.setQueryData(['tasks', taskId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: 'in_progress'
        };
      });

      // Optimistically update in my-tasks list
      queryClient.setQueryData(['my-tasks'], (old: any) => {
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
        queryClient.refetchQueries({ queryKey: ['tasks', taskId] }),
        queryClient.refetchQueries({ queryKey: ['task-details', taskId] }),
        queryClient.refetchQueries({ queryKey: ['my-tasks'] }),
        queryClient.refetchQueries({ queryKey: ['bids', taskId] }),
        queryClient.refetchQueries({ queryKey: ['badge', 'pending-actions'] }),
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
        queryClient.setQueryData(['tasks', taskId], context.previousTask);
      }
      if (context?.previousMyTasks) {
        queryClient.setQueryData(['my-tasks'], context.previousMyTasks);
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
