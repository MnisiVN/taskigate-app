import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { defaultCategoryImage } from "@/lib/categoryImages";

export const CategoryShowcase = () => {
  const { data: categories, isLoading } = useServiceCategories();
  
  // Take first 8 categories for display
  const featuredCategories = categories?.slice(0, 8) || [];

  return (
    <section className="py-16">
      <div className="mx-auto px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col md:flex-row md:items-end md:justify-between mb-8"
        >
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Popular Services
            </h2>
            <p className="text-muted-foreground">
              Find skilled taskers for any job.
            </p>
          </div>
          <Button variant="ghost" className="mt-4 md:mt-0" asChild>
            <Link to="/auth">
              View all
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {isLoading ? (
            // Loading skeleton
            Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="aspect-[4/3] bg-muted rounded-lg animate-pulse" />
            ))
          ) : (
            featuredCategories.map((category, index) => (
              <motion.div
                key={category.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  to={`/auth?redirect=/categories/${category.slug}`}
                  className="group block relative overflow-hidden rounded-lg aspect-[4/3] bg-muted"
                >
                  <img
                    src={category.image_url || defaultCategoryImage}
                    alt={category.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <h3 className="font-semibold text-white text-sm md:text-base">
                      {category.name}
                    </h3>
                  </div>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
