import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Wrench, Zap, Droplets, Truck, Laptop, Paintbrush, Scissors, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServiceCategories } from "@/hooks/useServiceCategories";
import { defaultCategoryImage } from "@/lib/categoryImages";

const categoryIcons: Record<string, any> = {
  "home-maintenance": Wrench,
  "electrical": Zap,
  "plumbing": Droplets,
  "delivery-moving": Truck,
  "tech-support": Laptop,
  "painting": Paintbrush,
  "beauty-grooming": Scissors,
  "garden-outdoor": Leaf,
};

export const CategoryShowcase = () => {
  const { data: categories, isLoading } = useServiceCategories();
  const featuredCategories = categories?.slice(0, 8) || [];

  return (
    <section id="categories" className="py-20 lg:py-28 bg-background">
      <div className="mx-auto px-4 sm:px-6 lg:px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
            Featured Categories
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Popular Use Cases
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From home services to tech support — find skilled taskers for any job.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
          {isLoading
            ? Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="aspect-[4/3] bg-muted rounded-xl animate-pulse" />
              ))
            : featuredCategories.map((category, index) => {
                const IconComponent = categoryIcons[category.slug] || Wrench;
                return (
                  <motion.div
                    key={category.slug}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      to={`/auth?redirect=/categories/${category.slug}`}
                      className="group block relative overflow-hidden rounded-xl aspect-[4/3] bg-muted"
                    >
                      <img
                        src={category.image_url || defaultCategoryImage}
                        alt={category.name}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/20 transition-colors duration-300" />
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <div className="flex items-center gap-2 mb-1">
                          <IconComponent className="h-4 w-4 text-white/80" />
                          <ArrowRight className="h-4 w-4 text-white/0 group-hover:text-white/80 transition-all duration-300 -translate-x-2 group-hover:translate-x-0" />
                        </div>
                        <h3 className="font-semibold text-white text-base lg:text-lg">
                          {category.name}
                        </h3>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mt-10"
        >
          <Button variant="outline" size="lg" asChild>
            <Link to="/auth">
              View All Categories
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
};
