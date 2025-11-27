-- Add read_at column to messages table
ALTER TABLE public.messages 
ADD COLUMN read_at timestamp with time zone;

-- Create index for efficient queries
CREATE INDEX idx_messages_read_at ON public.messages(read_at);
CREATE INDEX idx_messages_thread_sender ON public.messages(thread_id, sender_id);

-- Create function to mark messages as read
CREATE OR REPLACE FUNCTION public.mark_messages_as_read(
  p_thread_id uuid,
  p_thread_type text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Mark all unread messages in the thread that were NOT sent by current user
  UPDATE public.messages
  SET read_at = now()
  WHERE thread_id = p_thread_id
    AND thread_type = p_thread_type
    AND sender_id != auth.uid()
    AND read_at IS NULL;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.mark_messages_as_read(uuid, text) TO authenticated;