import { usePlatformStats } from "@/hooks/usePlatformStats";
import { motion } from "framer-motion";
import { Users, CheckCircle2, Star, Briefcase } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const StatsBar = () => {
  const { data: stats, isLoading } = usePlatformStats();

  const statItems = [
    {
      icon: Users,
      value: stats?.totalUsers || "0",
      label: "Registered Users",
    },
    {
      icon: Briefcase,
      value: stats?.totalTaskers?.toLocaleString() || "0",
      label: "Verified Taskers",
    },
    {
      icon: CheckCircle2,
      value: stats?.completedTasks?.toLocaleString() || "0",
      label: "Tasks Completed",
    },
    {
      icon: Star,
      value: stats?.averageRating?.toFixed(1) || "0.0",
      label: "Average Rating",
      suffix: "★",
    },
  ];

  return (
    <section className="py-12 bg-primary text-primary-foreground">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {statItems.map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center"
            >
              <item.icon className="h-8 w-8 mx-auto mb-3 opacity-80" />
              {isLoading ? (
                <Skeleton className="h-10 w-20 mx-auto mb-2 bg-primary-foreground/20" />
              ) : (
                <div className="text-3xl md:text-4xl font-bold mb-1">
                  {item.value}
                  {item.suffix && <span className="text-2xl">{item.suffix}</span>}
                </div>
              )}
              <div className="text-sm opacity-80">{item.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
