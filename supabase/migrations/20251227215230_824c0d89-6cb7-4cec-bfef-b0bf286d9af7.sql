-- Add admin policy for tasks table to allow admins to view all tasks
CREATE POLICY "Admins can view all tasks"
ON public.tasks
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Add admin policy for tasks table to allow admins to update any task
CREATE POLICY "Admins can update any task"
ON public.tasks
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));