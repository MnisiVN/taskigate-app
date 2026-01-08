import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { LandingNav } from "@/components/landing/LandingNav";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { Shield, Users, Zap, Heart, Target, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePlatformStats } from "@/hooks/usePlatformStats";

const About = () => {
  const { data: platformStats } = usePlatformStats();

  const values = [
    {
      icon: Shield,
      title: "Trust & Safety",
      description: "Every transaction is protected by secure escrow. Your money is safe until the job is done right."
    },
    {
      icon: Users,
      title: "Community First",
      description: "We're building a community of skilled professionals and satisfied clients across South Africa."
    },
    {
      icon: Zap,
      title: "Efficiency",
      description: "Quick connections between those who need help and those who can provide it. No middlemen, no delays."
    },
    {
      icon: Heart,
      title: "Fair Opportunities",
      description: "We believe everyone deserves access to work. Our platform levels the playing field for all taskers."
    }
  ];

  const stats = [
    { value: platformStats?.completedTasks?.toLocaleString() || "–", label: "Tasks Completed" },
    { value: platformStats?.totalTaskers?.toLocaleString() || "–", label: "Verified Taskers" },
    { value: platformStats?.serviceCategories?.toString() || "–", label: "Service Categories" },
    { value: platformStats?.averageRating ? `${platformStats.averageRating.toFixed(1)}★` : "–", label: "Average Rating" }
  ];

  const team = [
    {
      name: "Our Mission",
      icon: Target,
      description: "To create meaningful work opportunities for South Africans while making it easy for people to get things done."
    },
    {
      name: "Our Vision",
      icon: Award,
      description: "To become the most trusted marketplace for services in Africa, empowering millions of skilled professionals."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      
      {/* Hero Section */}
      <section className="pt-24 pb-16 px-[10%] lg:px-[15%]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto"
        >
          <h1 className="text-4xl lg:text-5xl font-bold text-foreground mb-6">
            About <span className="text-primary">Taskigate</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            We're on a mission to connect South Africans with skilled local professionals. 
            Whether you need a plumber, an electrician, or help moving house — Taskigate makes it simple, 
            safe, and secure with our built-in escrow protection.
          </p>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section className="py-12 px-[10%] lg:px-[15%] bg-muted/30">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center"
            >
              <div className="text-3xl lg:text-4xl font-bold text-primary mb-1">{stat.value}</div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Our Story Section */}
      <section className="py-16 px-[10%] lg:px-[15%]">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold text-foreground mb-6 text-center">Our Story</h2>
            <div className="prose prose-lg dark:prose-invert mx-auto">
              <p className="text-muted-foreground leading-relaxed mb-4">
                Taskigate was born from a simple observation: finding reliable help for everyday tasks 
                in South Africa was unnecessarily difficult. Whether it was a leaky tap, a garden that 
                needed attention, or help with a move, people struggled to find trustworthy professionals.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-4">
                At the same time, skilled workers faced challenges finding consistent work and building 
                their client base. We saw an opportunity to bridge this gap with technology, creating 
                a platform that prioritizes trust, safety, and fair opportunity for all.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Today, Taskigate is proud to serve thousands of South Africans, connecting clients with 
                verified taskers across dozens of service categories. Our secure escrow system ensures 
                that every transaction is protected, giving peace of mind to both parties.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 px-[10%] lg:px-[15%] bg-muted/30">
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {team.map((item, index) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-card rounded-xl p-6 shadow-sm border border-border"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <item.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">{item.name}</h3>
              <p className="text-muted-foreground">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Leadership Section */}
      <section className="py-16 px-[10%] lg:px-[15%]">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-bold text-foreground mb-4 text-center"
        >
          Meet Our Leadership
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto"
        >
          A passionate team dedicated to transforming how South Africans connect with skilled professionals.
        </motion.p>
        <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {[
            {
              name: "Thabo Mokoena",
              role: "Founder & CEO",
              bio: "Former fintech executive with 15 years in digital payments. Passionate about creating economic opportunities.",
              avatar: "TM"
            },
            {
              name: "Lerato Ndlovu",
              role: "Chief Operations Officer",
              bio: "Operations specialist who scaled multiple startups. Focused on delivering exceptional user experiences.",
              avatar: "LN"
            },
            {
              name: "James van der Berg",
              role: "Chief Technology Officer",
              bio: "Software engineer with a background in secure payment systems and marketplace platforms.",
              avatar: "JV"
            }
          ].map((person, index) => (
            <motion.div
              key={person.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center"
            >
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mx-auto mb-4 text-primary-foreground text-2xl font-bold">
                {person.avatar}
              </div>
              <h3 className="text-lg font-semibold text-foreground">{person.name}</h3>
              <p className="text-sm text-primary font-medium mb-2">{person.role}</p>
              <p className="text-sm text-muted-foreground">{person.bio}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 px-[10%] lg:px-[15%]">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-bold text-foreground mb-12 text-center"
        >
          Our Values
        </motion.h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((value, index) => (
            <motion.div
              key={value.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center p-6"
            >
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <value.icon className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{value.title}</h3>
              <p className="text-sm text-muted-foreground">{value.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-[10%] lg:px-[15%] bg-primary/5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-2xl mx-auto"
        >
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of South Africans already using Taskigate to get things done.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg">
              <Link to="/auth?signup=true&role=client">Post a Task</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/auth?signup=true&role=tasker">Become a Tasker</Link>
            </Button>
          </div>
        </motion.div>
      </section>

      <LandingFooter />
    </div>
  );
};

export default About;
