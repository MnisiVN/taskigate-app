import { motion } from "framer-motion";
import { Shield, Users, Heart, Target, Award, Zap } from "lucide-react";

const values = [
  {
    icon: Shield,
    title: "Trust & Security",
    description: "Every transaction is protected by TradeSafe escrow. Your money is safe until the job is done right.",
  },
  {
    icon: Users,
    title: "Community First",
    description: "We're building a community of reliable taskers and happy clients across South Africa.",
  },
  {
    icon: Heart,
    title: "Fair for Everyone",
    description: "Transparent pricing, fair fees, and equal opportunities for all taskers to grow.",
  },
  {
    icon: Target,
    title: "Local Focus",
    description: "Built specifically for South Africa, understanding local needs and payment methods.",
  },
  {
    icon: Award,
    title: "Quality Matters",
    description: "Our verification and rating system ensures you connect with skilled, reliable people.",
  },
  {
    icon: Zap,
    title: "Speed & Simplicity",
    description: "Post a task in minutes, get matched fast, and complete jobs without hassle.",
  },
];

const stats = [
  { value: "10K+", label: "Tasks Completed" },
  { value: "5K+", label: "Verified Taskers" },
  { value: "4.8", label: "Average Rating" },
  { value: "9", label: "Major Cities" },
];

export const AboutSection = () => {
  return (
    <section id="about" className="py-20 lg:py-28 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
            About Us
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-6">
            Empowering South Africa's <br className="hidden sm:block" />
            <span className="text-primary">Gig Economy</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Taskigate was founded with a simple mission: make it easy for people to get work done 
            while creating fair opportunities for skilled workers. We're a proudly South African 
            platform built to serve our communities with trust, transparency, and technology.
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20"
        >
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center p-6 bg-muted/30 rounded-2xl border border-border"
            >
              <div className="text-3xl md:text-4xl font-bold text-primary mb-1">
                {stat.value}
              </div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </motion.div>

        {/* Our Story */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="max-w-4xl mx-auto mb-20"
        >
          <h3 className="text-2xl font-bold text-foreground mb-6 text-center">Our Story</h3>
          <div className="prose prose-lg max-w-none text-muted-foreground text-center">
            <p className="mb-4">
              Taskigate started when we noticed a gap in South Africa's service marketplace. 
              Clients struggled to find reliable help, and skilled workers lacked a platform 
              to showcase their talents and earn fairly.
            </p>
            <p className="mb-4">
              We built Taskigate to bridge that gap. By combining smart matching technology 
              with secure escrow payments through TradeSafe, we created a marketplace where 
              trust is built-in and everyone wins.
            </p>
            <p>
              Today, we're proud to serve thousands of clients and taskers across South Africa, 
              from Johannesburg to Cape Town, Durban to Pretoria. And we're just getting started.
            </p>
          </div>
        </motion.div>

        {/* Our Values */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-2xl font-bold text-foreground mb-8 text-center">Our Values</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map((value, index) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * index }}
                className="p-6 bg-card rounded-2xl border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <value.icon className="h-6 w-6 text-primary" />
                </div>
                <h4 className="font-semibold text-foreground mb-2">{value.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
