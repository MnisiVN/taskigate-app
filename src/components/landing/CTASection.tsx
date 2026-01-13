import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Briefcase, Users } from "lucide-react";
import { motion } from "framer-motion";

export const CTASection = () => {
  return (
    <section className="py-20 lg:py-28 bg-primary text-primary-foreground relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
      </div>

      <div className="mx-auto px-4 sm:px-6 lg:px-[15%] relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto text-center"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            Ready to Get Things Done?
          </h2>
          <p className="text-lg lg:text-xl text-primary-foreground/80 mb-10 max-w-xl mx-auto">
            Join thousands of South Africans using Taskigate to get work done and earn money.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              variant="secondary"
              className="h-14 px-8 text-base font-semibold"
              asChild
            >
              <Link to="/auth?signup=true&role=client">
                <Briefcase className="mr-2 h-5 w-5" />
                Post Your First Task
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              size="lg"
              className="h-14 px-8 text-base font-semibold bg-white/10 border border-white/30 hover:bg-white/20"
              asChild
            >
              <Link to="/auth?signup=true&role=tasker">
                <Users className="mr-2 h-5 w-5" />
                Join as a Tasker
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
