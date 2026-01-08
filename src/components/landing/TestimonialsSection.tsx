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
        .select(`
          id,
          rating,
          comment,
          rater_id
        `)
        .gte("rating", 4)
        .not("comment", "is", null)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      // Get rater profiles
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

const TestimonialCard = ({ testimonial }: { testimonial: Testimonial }) => {
  const initials = `${testimonial.rater.first_name?.[0] || ""}${testimonial.rater.last_name?.[0] || ""}`;

  return (
    <div className="bg-background rounded-lg p-6 border border-border h-full flex flex-col">
      {/* Quote Icon */}
      <Quote className="h-8 w-8 text-primary/20 mb-4" />
      
      {/* Comment */}
      <p className="text-muted-foreground text-sm flex-1 mb-4 line-clamp-4">
        "{testimonial.comment}"
      </p>
      
      {/* Rating */}
      <div className="flex gap-1 mb-4">
        {Array(5)
          .fill(0)
          .map((_, i) => (
            <Star
              key={i}
              className={`h-4 w-4 ${
                i < testimonial.rating
                  ? "text-warning fill-warning"
                  : "text-muted"
              }`}
            />
          ))}
      </div>
      
      {/* Author */}
      <div className="flex items-center gap-3 pt-4 border-t border-border">
        <Avatar className="h-10 w-10">
          <AvatarImage src={testimonial.rater.avatar_url || undefined} />
          <AvatarFallback className="bg-primary/10 text-primary text-sm">
            {initials || "A"}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium text-foreground text-sm">
            {testimonial.rater.first_name} {testimonial.rater.last_name?.[0]}.
          </p>
          <p className="text-xs text-muted-foreground">Verified Customer</p>
        </div>
      </div>
    </div>
  );
};

export const TestimonialsSection = () => {
  const { data: testimonials, isLoading } = useTopReviews();

  // Don't render if no testimonials
  if (!isLoading && (!testimonials || testimonials.length === 0)) {
    return null;
  }

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            What Our Users Say
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands of satisfied customers and taskers.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading
            ? Array(3)
                .fill(0)
                .map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-lg" />
                ))
            : testimonials?.slice(0, 3).map((testimonial, index) => (
                <motion.div
                  key={testimonial.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <TestimonialCard testimonial={testimonial} />
                </motion.div>
              ))}
        </div>
      </div>
    </section>
  );
};
