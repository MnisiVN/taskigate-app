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
              <span className="font-anta text-2xl font-bold text-primary">Taskigate.</span>
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              South Africa's trusted task marketplace with secure escrow.
            </p>
            <div className="flex items-center gap-2 mt-4">
              <span className="text-xs text-muted-foreground">Powered by</span>
              <img src={tradesafeLogo} alt="TradeSafe" className="h-6" />
            </div>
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
                <Link to="/landing#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/categories" className="text-muted-foreground hover:text-foreground transition-colors">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link to="/landing#trust" className="text-muted-foreground hover:text-foreground transition-colors">
                  Escrow Protection
                </Link>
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
                <Link to="/landing#trust" className="text-muted-foreground hover:text-foreground transition-colors">
                  Trust & Safety
                </Link>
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

        {/* App Download Section */}
        <div className="pt-6 border-t border-border mb-6">
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-foreground">Get the App</p>
            <div className="flex items-center gap-3">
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
