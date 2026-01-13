import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Smartphone } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";

// Import all app preview screenshots
import homeDashboard from "@/assets/app-preview/home-dashboard.jpg";
import discoverTasks from "@/assets/app-preview/discover-tasks.jpg";
import postTaskDetails from "@/assets/app-preview/post-task-details.jpg";
import taskDetailsView from "@/assets/app-preview/task-details-view.jpg";
import offersReceived from "@/assets/app-preview/offers-received.jpg";
import offerDetails from "@/assets/app-preview/offer-details.jpg";
import messagesList from "@/assets/app-preview/messages-list.jpg";

const slides = [
  {
    image: homeDashboard,
    title: "Your Dashboard",
    description: "Track earnings, wallet balance & quick actions",
  },
  {
    image: discoverTasks,
    title: "Browse Tasks",
    description: "Find available jobs in your area",
  },
  {
    image: postTaskDetails,
    title: "Post a Task",
    description: "Describe what you need done",
  },
  {
    image: taskDetailsView,
    title: "View Your Task",
    description: "See task details and offers received",
  },
  {
    image: offersReceived,
    title: "Compare Offers",
    description: "Review bids from verified taskers",
  },
  {
    image: offerDetails,
    title: "Review & Accept",
    description: "Accept with secure escrow payment",
  },
  {
    image: messagesList,
    title: "Stay Connected",
    description: "Chat directly with your tasker",
  },
];

export const AppPreviewSection = () => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      if (emblaApi) emblaApi.scrollTo(index);
    },
    [emblaApi]
  );

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  // Auto-play functionality
  useEffect(() => {
    if (!emblaApi || isHovered) return;

    const autoplay = setInterval(() => {
      emblaApi.scrollNext();
    }, 5000);

    return () => clearInterval(autoplay);
  }, [emblaApi, isHovered]);

  return (
    <section className="py-16 md:py-24 bg-gradient-to-b from-primary/10 via-primary/5 to-background overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12 md:mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-4">
            <Smartphone className="h-4 w-4" />
            <span className="text-sm font-medium">App Preview</span>
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            See Taskigate in Action
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Experience our intuitive mobile app interface designed for seamless task management
          </p>
        </motion.div>

        {/* Phone Mockup Carousel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative max-w-lg mx-auto"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Navigation Arrows */}
          <button
            onClick={scrollPrev}
            className={cn(
              "absolute left-0 md:-left-16 top-1/2 -translate-y-1/2 z-10",
              "w-10 h-10 md:w-12 md:h-12 rounded-full",
              "bg-background/80 backdrop-blur-sm border border-border",
              "flex items-center justify-center",
              "text-foreground hover:bg-primary hover:text-primary-foreground",
              "transition-all duration-200 shadow-lg",
              "opacity-70 hover:opacity-100"
            )}
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5 md:h-6 md:w-6" />
          </button>

          <button
            onClick={scrollNext}
            className={cn(
              "absolute right-0 md:-right-16 top-1/2 -translate-y-1/2 z-10",
              "w-10 h-10 md:w-12 md:h-12 rounded-full",
              "bg-background/80 backdrop-blur-sm border border-border",
              "flex items-center justify-center",
              "text-foreground hover:bg-primary hover:text-primary-foreground",
              "transition-all duration-200 shadow-lg",
              "opacity-70 hover:opacity-100"
            )}
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5 md:h-6 md:w-6" />
          </button>

          {/* Phone Frame */}
          <div className="relative mx-auto w-[280px] sm:w-[300px] md:w-[340px]">
            {/* Phone Bezel */}
            <div
              className={cn(
                "relative rounded-[48px] p-3",
                "bg-gradient-to-br from-zinc-800 via-zinc-900 to-black",
                "shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5),0_30px_60px_-30px_rgba(0,0,0,0.3)]"
              )}
              style={{
                boxShadow:
                  "0 50px 100px -20px rgba(0, 0, 0, 0.5), 0 30px 60px -30px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)",
              }}
            >
              {/* Screen Container */}
              <div className="relative rounded-[36px] overflow-hidden bg-black">
                {/* Dynamic Island */}
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[90px] h-[28px] bg-black rounded-full" />

                {/* Carousel */}
                <div ref={emblaRef} className="overflow-hidden">
                  <div className="flex">
                    {slides.map((slide, index) => (
                      <div
                        key={index}
                        className="flex-[0_0_100%] min-w-0"
                      >
                        <div className="aspect-[9/19.5] relative">
                          <img
                            src={slide.image}
                            alt={slide.title}
                            className="w-full h-full object-cover object-top"
                            loading={index === 0 ? "eager" : "lazy"}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Home Indicator */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[36%] h-1 bg-white/30 rounded-full" />
              </div>
            </div>

            {/* Reflection effect */}
            <div className="absolute inset-0 rounded-[48px] bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none" />
          </div>

          {/* Dots Navigation */}
          <div className="flex justify-center gap-2 mt-8">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => scrollTo(index)}
                className={cn(
                  "w-2.5 h-2.5 rounded-full transition-all duration-300",
                  selectedIndex === index
                    ? "bg-primary w-8"
                    : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                )}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          {/* Slide Caption */}
          <motion.div
            key={selectedIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-center mt-6"
          >
            <h3 className="text-xl font-semibold text-foreground">
              {slides[selectedIndex].title}
            </h3>
            <p className="text-muted-foreground mt-1">
              {slides[selectedIndex].description}
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
