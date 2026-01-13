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
    location?: string | null;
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
        const { data: profiles } = await supabase.rpc("get_public_profiles", {
          profile_user_ids: raterIds,
        });

        return data.map((review) => ({
          ...review,
          rater: profiles?.find((p: any) => p.user_id === review.rater_id) || {
            first_name: "Anonymous",
            last_name: "",
            avatar_url: null,
            location: "South Africa",
          },
        })) as Testimonial[];
      }

      return [];
    },
    staleTime: 10 * 60 * 1000,
  });
};

// Fallback testimonials if none in DB
const fallbackTestimonials = [
  {
    id: "1",
    rating: 5,
    comment: "Found an amazing plumber within hours. The escrow system gave me total peace of mind.",
    rater: { first_name: "Thabo", last_name: "M", avatar_url: null, location: "Johannesburg" },
  },
  {
    id: "2",
    rating: 5,
    comment: "As a tasker, I love how fair the bidding system is. I've built a steady income on Taskigate.",
    rater: { first_name: "Sarah", last_name: "K", avatar_url: null, location: "Cape Town" },
  },
  {
    id: "3",
    rating: 5,
    comment: "The verification process means I can trust who I'm hiring. Highly recommend!",
    rater: { first_name: "Nomvula", last_name: "D", avatar_url: null, location: "Durban" },
  },
];

export const TestimonialsSection = () => {
  const { data: testimonials, isLoading } = useTopReviews();
  const displayTestimonials = testimonials && testimonials.length > 0 ? testimonials : fallbackTestimonials;

  return (
    <section className="py-20 lg:py-28 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
            Testimonials
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Loved by Thousands
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Real stories from clients and taskers across South Africa.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {isLoading
            ? Array(3)
                .fill(0)
                .map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)
            : displayTestimonials.slice(0, 3).map((testimonial, index) => {
                const initials = `${testimonial.rater.first_name?.[0] || ""}${
                  testimonial.rater.last_name?.[0] || ""
                }`;
                return (
                  <motion.div
                    key={testimonial.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-card border border-border rounded-2xl p-6 relative hover:border-primary/30 hover:shadow-lg transition-all duration-300"
                  >
                    <Quote className="absolute top-4 right-4 h-8 w-8 text-primary/10" />

                    <div className="flex gap-0.5 mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-5 w-5 ${
                            i < testimonial.rating ? "text-warning fill-warning" : "text-muted"
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-foreground mb-6 leading-relaxed">
                      "{testimonial.comment}"
                    </p>

                    <div className="flex items-center gap-3 pt-4 border-t border-border">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={testimonial.rater.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {initials || "A"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">
                          {testimonial.rater.first_name} {testimonial.rater.last_name?.[0]}.
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {testimonial.rater.location || "South Africa"}
                        </p>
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
