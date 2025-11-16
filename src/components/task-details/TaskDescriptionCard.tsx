interface TaskDescriptionCardProps {
  description: string;
}

export const TaskDescriptionCard = ({ description }: TaskDescriptionCardProps) => {
  return (
    <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
      <h2 className="text-sm md:text-base font-semibold text-foreground mb-3">Task Description</h2>
      <p className="text-muted-foreground text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
        {description}
      </p>
    </div>
  );
};
