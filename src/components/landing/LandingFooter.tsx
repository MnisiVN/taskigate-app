import { Link } from "react-router-dom";
import { Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import tradesafeLogo from "@/assets/tradesafe-logo.svg";

const scrollToSection = (href: string) => {
  const element = document.querySelector(href);
  if (element) {
    const offset = 80;
    const elementPosition = element.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: elementPosition - offset,
      behavior: "smooth",
    });
  }
};

export const LandingFooter = () => {
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link to="/landing" className="inline-block mb-4">
              <span className="font-anta text-2xl font-bold text-primary">Taskigate.</span>
            </Link>
            <p className="text-sm text-background/70 mb-4">
              South Africa's trusted task marketplace with secure escrow protection.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="#"
                className="w-8 h-8 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors"
              >
                <Twitter className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="w-8 h-8 rounded-full bg-background/10 flex items-center justify-center hover:bg-background/20 transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* For Clients */}
          <div>
            <h4 className="font-semibold text-background mb-4">For Clients</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/auth?signup=true&role=client"
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Post a Task
                </Link>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#how-it-works")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#categories")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Browse Categories
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#trust")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Escrow Protection
                </button>
              </li>
            </ul>
          </div>

          {/* For Taskers */}
          <div>
            <h4 className="font-semibold text-background mb-4">For Taskers</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/auth?signup=true&role=tasker"
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Start Earning
                </Link>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#for-taskers")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Why Join
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#pricing")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Fees & Payouts
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#faqs")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  FAQs
                </button>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-background mb-4">Company</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <button
                  onClick={() => scrollToSection("#about")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToSection("#contact")}
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Contact
                </button>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-background/70 hover:text-background transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* App Download */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <h4 className="font-semibold text-background mb-4">Get the App</h4>
            <div className="flex flex-col gap-3">
              <a
                href="https://apps.apple.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-opacity hover:opacity-80"
              >
                <img
                  src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
                  alt="Download on the App Store"
                  className="h-10"
                />
              </a>
              <a
                href="https://play.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-opacity hover:opacity-80"
              >
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
                  alt="Get it on Google Play"
                  className="h-10"
                />
              </a>
            </div>
            <div className="mt-6">
              <img src={tradesafeLogo} alt="TradeSafe" className="h-8 opacity-70" />
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-background/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-background/60">
            © {new Date().getFullYear()} Taskigate. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-background/60">
            <span>🇿🇦 South Africa</span>
            <span>Made with ❤️ in Johannesburg</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
