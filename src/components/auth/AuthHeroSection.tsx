import { Shield, Users, BadgeCheck, CheckCircle, Star, Zap } from "lucide-react";
import logo from "@/assets/logo-taskigate.png";
import tradeSafeLogo from "@/assets/tradesafe-logo.svg";

interface AuthHeroSectionProps {
  variant?: 'login' | 'signup';
}

const AuthHeroSection = ({ variant = 'login' }: AuthHeroSectionProps) => {
  return (
    <div className="relative flex-1 flex flex-col items-center justify-center p-8 xl:p-12 overflow-hidden">
      {/* Animated gradient background */}
      <div 
        className="absolute inset-0" 
        style={{
          background: "linear-gradient(160deg, hsl(var(--primary) / 0.15) 0%, hsl(var(--primary) / 0.08) 40%, hsl(var(--secondary)) 100%)"
        }} 
      />

      {/* Animated floating shapes */}
      <div 
        className="absolute rounded-full opacity-50 animate-float-slow" 
        style={{
          width: "500px",
          height: "500px",
          top: "-200px",
          left: "-150px",
          background: "linear-gradient(135deg, hsl(var(--primary) / 0.2), hsl(var(--primary) / 0.05))",
          filter: "blur(80px)"
        }} 
      />
      <div 
        className="absolute rounded-full opacity-40 animate-float-medium" 
        style={{
          width: "400px",
          height: "400px",
          bottom: "-150px",
          right: "-100px",
          background: "linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary) / 0.15))",
          filter: "blur(60px)"
        }} 
      />
      <div 
        className="absolute rounded-full opacity-30 animate-float-fast" 
        style={{
          width: "250px",
          height: "250px",
          top: "50%",
          right: "20%",
          background: "linear-gradient(135deg, hsl(var(--primary) / 0.25), transparent)",
          filter: "blur(50px)"
        }} 
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        {/* Logo */}
        <img 
          src={logo} 
          alt="Taskigate" 
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="w-48 h-auto mb-8 drop-shadow-xl" 
        />

        {/* Headline */}
        <h1 className="text-4xl xl:text-5xl font-bold mb-4">
          <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">
            {variant === 'login' ? 'Get things done.' : 'Join thousands of users.'}
          </span>
        </h1>

        {/* Tagline */}
        <p className="text-lg text-muted-foreground mb-10">
          {variant === 'login' 
            ? 'Your trusted marketplace for local services. Book skilled taskers or earn by completing tasks.'
            : 'Empowering people to get things done. Connect with clients or find your next opportunity.'}
        </p>

        {/* Feature highlights */}
        <div className="grid grid-cols-1 gap-4 w-full">
          <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm rounded-xl p-4 border border-border/50">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium text-sm">Secure Escrow Payments</p>
              <p className="text-xs text-muted-foreground">Your money is protected until work is done</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm rounded-xl p-4 border border-border/50">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <BadgeCheck className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium text-sm">Verified Taskers</p>
              <p className="text-xs text-muted-foreground">All service providers are vetted and reviewed</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm rounded-xl p-4 border border-border/50">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-medium text-sm">Quick & Easy Booking</p>
              <p className="text-xs text-muted-foreground">Get quotes in minutes, book with confidence</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-center gap-8 mt-10">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">10K+</p>
            <p className="text-xs text-muted-foreground">Active Users</p>
          </div>
          <div className="w-px h-10 bg-border" />
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">50K+</p>
            <p className="text-xs text-muted-foreground">Tasks Completed</p>
          </div>
          <div className="w-px h-10 bg-border" />
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">4.8</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Star className="w-3 h-3 fill-primary text-primary" /> Rating
            </p>
          </div>
        </div>

        {/* TradeSafe badge */}
        <div className="flex items-center justify-center gap-2 mt-10 opacity-70">
          <span className="text-xs text-muted-foreground">Secured by</span>
          <img src={tradeSafeLogo} alt="TradeSafe" className="h-5" />
        </div>
      </div>
    </div>
  );
};

export default AuthHeroSection;
