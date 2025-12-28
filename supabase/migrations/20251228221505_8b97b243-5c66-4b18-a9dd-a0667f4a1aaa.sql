-- Cancel the legacy task with DELIVERED allocation status
UPDATE tasks SET status = 'cancelled', updated_at = now() WHERE id = '4dfc7d0f-38b2-40fa-8123-8a9092470093';