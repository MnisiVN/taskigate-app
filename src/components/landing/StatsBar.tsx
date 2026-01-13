import { motion } from "framer-motion";
import { usePlatformStats } from "@/hooks/usePlatformStats";
import { Users, CheckCircle, Star, Briefcase } from "lucide-react";

export const StatsBar = () => {
  const { data: stats, isLoading } = usePlatformStats();

  const statItems = [
    {
      icon: Users,
      value: stats?.totalUsers || 0,
      label: "Active Users",
      suffix: "+",
    },
    {
      icon: Briefcase,
      value: stats?.totalTaskers || 0,
      label: "Verified Taskers",
      suffix: "+",
    },
    {
      icon: CheckCircle,
      value: stats?.completedTasks || 0,
      label: "Tasks Completed",
      suffix: "+",
    },
    {
      icon: Star,
      value: stats?.averageRating?.toFixed(1) || "4.8",
      label: "Average Rating",
      suffix: "",
    },
  ];

  return (
    <section className="bg-primary text-primary-foreground py-6">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {statItems.map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.4 }}
              className="text-center bg-primary-foreground/10 backdrop-blur-sm rounded-2xl p-4 border border-primary-foreground/20"
            >
              <item.icon className="h-5 w-5 mx-auto mb-2 opacity-90" />
              <div className="text-2xl md:text-3xl font-bold">
                {isLoading ? "—" : `${item.value}${item.suffix}`}
              </div>
              <div className="text-xs opacity-80 mt-1">{item.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
