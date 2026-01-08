import { Link } from "react-router-dom";
import tradesafeLogo from "@/assets/tradesafe-logo.svg";

export const LandingFooter = () => {
  return (
    <footer className="bg-muted/50 border-t border-border">
      <div className="mx-auto px-[15%] py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/landing" className="inline-block mb-3">
              <span className="font-anta text-2xl font-bold text-primary">Taskigate</span>
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              South Africa's trusted task marketplace with secure escrow.
            </p>
          </div>

          {/* For Clients */}
          <div>
            <h4 className="font-semibold text-foreground mb-3 text-sm">For Clients</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/auth?signup=true&role=client" className="text-muted-foreground hover:text-foreground transition-colors">
                  Post a Task
                </Link>
              </li>
              <li>
                <a href="#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/categories" className="text-muted-foreground hover:text-foreground transition-colors">
                  Browse Categories
                </Link>
              </li>
              <li>
                <a href="#trust" className="text-muted-foreground hover:text-foreground transition-colors">
                  Escrow Protection
                </a>
              </li>
              <li>
                <Link to="/browse-taskers" className="text-muted-foreground hover:text-foreground transition-colors">
                  Find Taskers
                </Link>
              </li>
            </ul>
          </div>

          {/* For Taskers */}
          <div>
            <h4 className="font-semibold text-foreground mb-3 text-sm">For Taskers</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/auth?signup=true&role=tasker" className="text-muted-foreground hover:text-foreground transition-colors">
                  Start Earning
                </Link>
              </li>
              <li>
                <a href="#trust" className="text-muted-foreground hover:text-foreground transition-colors">
                  Trust & Safety
                </a>
              </li>
              <li>
                <Link to="/discover" className="text-muted-foreground hover:text-foreground transition-colors">
                  Browse Tasks
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="text-muted-foreground hover:text-foreground transition-colors">
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link to="/tier-progress" className="text-muted-foreground hover:text-foreground transition-colors">
                  Tier Benefits
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-foreground mb-3 text-sm">Company</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/landing/about" className="text-muted-foreground hover:text-foreground transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/landing/faq" className="text-muted-foreground hover:text-foreground transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/help" className="text-muted-foreground hover:text-foreground transition-colors">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link to="/landing/contact" className="text-muted-foreground hover:text-foreground transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/landing/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/landing/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Taskigate. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Made with ❤️ in South Africa
          </p>
        </div>
      </div>
    </footer>
  );
};
