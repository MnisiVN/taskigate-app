import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Testimonial {
  id: string;
  rating: number;
  comment: string;
  rater: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
}

const useTopReviews = () => {
  return useQuery({
    queryKey: ["landing-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select(`id, rating, comment, rater_id`)
        .gte("rating", 4)
        .not("comment", "is", null)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      if (data && data.length > 0) {
        const raterIds = data.map((r) => r.rater_id);
        const { data: profiles } = await supabase
          .rpc("get_public_profiles", { profile_user_ids: raterIds });

        return data.map((review) => ({
          ...review,
          rater: profiles?.find((p: any) => p.user_id === review.rater_id) || {
            first_name: "Anonymous",
            last_name: "",
            avatar_url: null,
          },
        })) as Testimonial[];
      }

      return [];
    },
    staleTime: 10 * 60 * 1000,
  });
};

export const TestimonialsSection = () => {
  const { data: testimonials, isLoading } = useTopReviews();

  if (!isLoading && (!testimonials || testimonials.length === 0)) {
    return null;
  }

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-10"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Loved by Thousands
          </h2>
          <p className="text-muted-foreground">
            Real stories from clients and taskers.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-4">
          {isLoading
            ? Array(3).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-lg" />
              ))
            : testimonials?.slice(0, 3).map((testimonial, index) => {
                const initials = `${testimonial.rater.first_name?.[0] || ""}${testimonial.rater.last_name?.[0] || ""}`;
                return (
                  <motion.div
                    key={testimonial.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-card border border-border rounded-lg p-5 relative"
                  >
                    <Quote className="absolute top-4 right-4 h-6 w-6 text-muted/20" />
                    
                    <div className="flex gap-0.5 mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < testimonial.rating ? "text-warning fill-warning" : "text-muted"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                      "{testimonial.comment}"
                    </p>

                    <div className="flex items-center gap-3 pt-3 border-t border-border">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={testimonial.rater.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {initials || "A"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground text-sm">
                          {testimonial.rater.first_name} {testimonial.rater.last_name?.[0]}.
                        </p>
                        <p className="text-xs text-muted-foreground">Verified</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
        </div>
      </div>
    </section>
  );
};
