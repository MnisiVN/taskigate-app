import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryImage } from "@/lib/categoryImages";

const featuredCategories = [
  { name: "Plumbing", slug: "plumbing", description: "Leaks & repairs" },
  { name: "Electrical", slug: "electrical", description: "Wiring & fixtures" },
  { name: "Cleaning", slug: "cleaning", description: "Home & office" },
  { name: "Painting", slug: "painting", description: "Interior & exterior" },
  { name: "Garden", slug: "garden-outdoor", description: "Landscaping" },
  { name: "Moving", slug: "delivery-moving", description: "Transport" },
  { name: "Tech Support", slug: "tech-support", description: "IT help" },
  { name: "Car Care", slug: "car-care", description: "Wash & detail" },
];

export const CategoryShowcase = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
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
          {featuredCategories.map((category, index) => (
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
                  src={getCategoryImage(category.slug)}
                  alt={category.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <h3 className="font-semibold text-white text-sm md:text-base">
                    {category.name}
                  </h3>
                  <p className="text-white/70 text-xs">
                    {category.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
