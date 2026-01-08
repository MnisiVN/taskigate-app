import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Briefcase, Users } from "lucide-react";
import { motion } from "framer-motion";

export const CTASection = () => {
  return (
    <section className="py-16 bg-primary text-primary-foreground">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Ready to Get Started?
          </h2>
          <p className="opacity-90 mb-8">
            Join thousands of South Africans using Taskigate.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              size="lg"
              variant="secondary"
              className="h-12 px-6 font-semibold"
              asChild
            >
              <Link to="/auth?signup=true&role=client">
                <Briefcase className="mr-2 h-4 w-4" />
                Post a Task
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-6 font-semibold border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
              asChild
            >
              <Link to="/auth?signup=true&role=tasker">
                <Users className="mr-2 h-4 w-4" />
                Become a Tasker
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
