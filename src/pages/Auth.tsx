import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff, Mail, Lock, User, MapPin, Phone, CreditCard, CheckCircle, DollarSign, Building2, Shield, Users, BadgeCheck, Gift, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import logo from "@/assets/logo-taskigate.png";
import tradeSafeLogo from "@/assets/tradesafe-logo.svg";

import AuthHeroSection from "@/components/auth/AuthHeroSection";
const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().optional()
});
const signupStep1Schema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  location: z.string().min(1, "Location is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  idNumber: z.string().min(1, "RSA ID / Passport Number is required")
});
const signupStep2Schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  goal: z.enum(["client", "tasker"]),
  userType: z.enum(["individual", "business"]),
  agreeToTerms: z.boolean().refine(val => val === true, "You must agree to terms")
});
type LoginFormData = z.infer<typeof loginSchema>;
type SignupStep1Data = z.infer<typeof signupStep1Schema>;
type SignupStep2Data = z.infer<typeof signupStep2Schema>;
const Auth = () => {
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref');
  const [isLogin, setIsLogin] = useState(!referralCode); // Default to signup if referral code present
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [step1Data, setStep1Data] = useState<SignupStep1Data | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isPageReady, setIsPageReady] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const navigate = useNavigate();
  const {
    signIn,
    signUp
  } = useAuth();

  // Preload logo image (wait for full decode to avoid flashing)
  useEffect(() => {
    let done = false;

    const img = new Image();
    const markLoaded = () => {
      if (done) return;
      done = true;
      setLogoLoaded(true);
    };

    img.onload = async () => {
      try {
        if (img.decode) await img.decode();
      } catch {
        // ignore
      }
      markLoaded();
    };
    img.onerror = markLoaded; // Still proceed if fails
    img.src = logo;

    // Fallback timeout to prevent infinite loading (more generous for slow networks)
    const timeout = setTimeout(markLoaded, 15000);

    return () => {
      done = true;
      clearTimeout(timeout);
    };
  }, []);

  // Mark page ready when logo is loaded
  useEffect(() => {
    if (logoLoaded) {
      const timer = setTimeout(() => setIsPageReady(true), 100);
      return () => clearTimeout(timer);
    }
  }, [logoLoaded]);

  // Show referral banner if code is present
  useEffect(() => {
    if (referralCode) {
      toast.success("Referral code applied! Sign up to get started.");
    }
  }, [referralCode]);
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  });
  const step1Form = useForm<SignupStep1Data>({
    resolver: zodResolver(signupStep1Schema)
  });
  const step2Form = useForm<SignupStep2Data>({
    resolver: zodResolver(signupStep2Schema),
    defaultValues: {
      goal: "client",
      userType: "individual",
      agreeToTerms: false
    }
  });

  // Watch password for strength indicator
  const password = step2Form.watch("password") || "";
  
  // Calculate password strength
  const getPasswordStrength = (pwd: string): { score: number; label: string } => {
    if (!pwd) return { score: 0, label: "" };
    
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    
    const labels = ["", "Weak", "Fair", "Good", "Strong"];
    return { score, label: labels[score] };
  };
  
  const passwordStrength = getPasswordStrength(password);
  const onLoginSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      const {
        error
      } = await signIn(data.email, data.password);
      if (error) throw new Error(error);
      
      // Check if user is admin and redirect accordingly
      const { data: userRoles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .eq('role', 'admin')
        .maybeSingle();
      
      if (userRoles?.role === 'admin') {
        navigate("/admin");
      } else {
        navigate("/");
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordEmail) {
      toast.error("Please enter your email address");
      return;
    }
    
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail, {
        redirectTo: `${window.location.origin}/auth?reset=true`,
      });
      
      if (error) throw error;
      
      setResetEmailSent(true);
      toast.success("Password reset email sent! Check your inbox.");
    } catch (error: any) {
      toast.error(error.message || "Failed to send reset email");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast.error(error.message || "Failed to sign in with Google");
    }
  };

  const onStep1Submit = (data: SignupStep1Data) => {
    setStep1Data(data);
    setSignupStep(2);
  };
  const onStep2Submit = async (data: SignupStep2Data) => {
    if (!step1Data) return;
    setIsLoading(true);
    try {
      const {
        error
      } = await signUp({
        email: data.email,
        password: data.password,
        firstName: step1Data.firstName,
        lastName: step1Data.lastName,
        phone: step1Data.phone,
        location: step1Data.location,
        userType: data.userType,
        role: data.goal,
        referralCode: referralCode || undefined
      });
      if (error) throw new Error(error);
      toast.success("Account created successfully!");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // Mobile background component
  const MobileBackground = () => <>
      <div className="absolute inset-0 lg:hidden" style={{
      background: "linear-gradient(160deg, hsl(var(--primary) / 0.08) 0%, hsl(var(--card)) 40%, hsl(var(--secondary)) 100%)"
    }} />
      <div className="absolute rounded-full opacity-50 animate-float-slow lg:hidden" style={{
      width: "400px",
      height: "400px",
      top: "-150px",
      left: "-100px",
      background: "linear-gradient(135deg, hsl(var(--primary) / 0.15), hsl(var(--primary) / 0.05))",
      filter: "blur(60px)"
    }} />
      <div className="absolute rounded-full opacity-40 animate-float-medium lg:hidden" style={{
      width: "300px",
      height: "300px",
      bottom: "-100px",
      right: "-80px",
      background: "linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary) / 0.1))",
      filter: "blur(50px)"
    }} />
      <div className="absolute rounded-full opacity-30 animate-float-fast lg:hidden" style={{
      width: "200px",
      height: "200px",
      top: "40%",
      right: "10%",
      background: "linear-gradient(135deg, hsl(var(--primary) / 0.2), transparent)",
      filter: "blur(40px)"
    }} />
    </>;

  // Trust indicators for mobile
  const TrustIndicators = () => <div className="flex items-center justify-center gap-6 py-4 lg:hidden">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Shield className="w-4 h-4 text-primary" />
        <span className="text-xs">Secure</span>
      </div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Users className="w-4 h-4 text-primary" />
        <span className="text-xs">10K+ Users</span>
      </div>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <BadgeCheck className="w-4 h-4 text-primary" />
        <span className="text-xs">Verified</span>
      </div>
    </div>;

  // TradeSafe badge for mobile
  const TradeSafeBadge = () => <div className="flex items-center justify-center gap-2 pb-4 lg:hidden">
      <span className="text-xs text-muted-foreground">Secured by</span>
      <img src={tradeSafeLogo} alt="TradeSafe" className="h-5 opacity-60" />
    </div>;

  // Logo component with fixed dimensions to prevent layout shift - memoized to prevent re-renders
  const LogoWithReservedSpace = React.memo(({ size = "default" }: { size?: "default" | "small" }) => {
    // Fixed dimensions - logo is approximately 128x40 aspect ratio
    const dimensions = size === "small" 
      ? { width: 32, height: 32, containerHeight: 40 }
      : { width: 128, height: 40, containerHeight: 56 };
    
    return (
      <div 
        className={`flex items-center justify-center lg:hidden ${size === "small" ? "py-1" : "py-2"}`}
        style={{ 
          height: dimensions.containerHeight,
          minHeight: dimensions.containerHeight,
          contain: "strict",
          transform: "translateZ(0)"
        }}
      >
        <img 
          src={logo} 
          alt="Taskigate" 
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          width={dimensions.width}
          height={dimensions.height}
          className="drop-shadow-lg"
          style={{ 
            width: dimensions.width, 
            height: dimensions.height,
            willChange: "transform",
            transform: "translateZ(0)"
          }}
        />
      </div>
    );
  });

  // Show loading screen until page is ready
  if (!isPageReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Signup Step 1
  if (!isLogin && signupStep === 1) {
    return <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />
        
        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="signup" />
        </div>

        {/* Form Section */}
        <div className="relative flex-1 flex flex-col p-4 lg:p-8 gap-4 overflow-y-auto scrollbar-hide mt-8 lg:mt-0 lg:justify-center lg:bg-background">
          {/* Desktop Header */}
          <div className="hidden lg:block text-center lg:text-left mb-4 lg:max-w-md lg:mx-auto lg:w-full">
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Create your account</span>
            </h1>
            <p className="text-sm text-muted-foreground">Start getting things done today.</p>
          </div>

          {/* Referral Banner */}
          {referralCode && <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 lg:max-w-md lg:mx-auto lg:w-full">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                <Gift className="w-4 h-4 text-violet-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-violet-700 dark:text-violet-300">Referral code applied!</p>
                <p className="text-xs text-muted-foreground">You'll both earn rewards after your first task</p>
              </div>
            </div>}

          <form onSubmit={step1Form.handleSubmit(onStep1Submit)} className="bg-card/80 lg:bg-card backdrop-blur-md lg:backdrop-blur-none border border-border/50 lg:border-border rounded-3xl p-6 flex flex-col gap-4 shadow-xl lg:shadow-lg shadow-black/5 hover:shadow-2xl hover:shadow-primary/5 transition-all duration-300 lg:max-w-md lg:mx-auto lg:w-full">
            {/* Mobile Header - Inside Form */}
            <div className="text-center lg:hidden">
              <div className="inline-flex items-center gap-2 mb-4">
                <LogoWithReservedSpace size="small" />
              </div>
              <h1 className="text-3xl font-bold mb-2">
                <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Join Taskigate</span>
              </h1>
              <p className="text-sm text-muted-foreground">Empowering people to get things done.</p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center justify-center gap-8 lg:hidden">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/30">
                  1
                </div>
                <span className="text-sm font-medium text-primary">Personal Info</span>
              </div>
              <div className="w-8 h-0.5 bg-border" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-semibold text-sm">
                  2
                </div>
                <span className="text-sm text-muted-foreground">Account Info</span>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold mb-1">Personal Information</h2>
              <p className="text-sm text-muted-foreground">Tell us about yourself to get started</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">First name *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <User className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step1Form.register("firstName")} placeholder="Johanna" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step1Form.formState.errors.firstName && <p className="text-xs text-destructive">{step1Form.formState.errors.firstName.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Last name *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <User className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step1Form.register("lastName")} placeholder="Terry" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step1Form.formState.errors.lastName && <p className="text-xs text-destructive">{step1Form.formState.errors.lastName.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Enter your home suburb *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <MapPin className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step1Form.register("location")} placeholder="Cape Town, South Africa" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step1Form.formState.errors.location && <p className="text-xs text-destructive">{step1Form.formState.errors.location.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Phone Number *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <Phone className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step1Form.register("phone")} placeholder="+27 12 345 6789 or 012 345 6789" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step1Form.formState.errors.phone && <p className="text-xs text-destructive">{step1Form.formState.errors.phone.message}</p>}
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Shield className="w-3 h-3" /> Required for secure payments via TradeSafe
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">RSA ID / Passport Number *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <CreditCard className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step1Form.register("idNumber")} placeholder="ID or Passport Number" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step1Form.formState.errors.idNumber && <p className="text-xs text-destructive">{step1Form.formState.errors.idNumber.message}</p>}
            </div>

            <button type="submit" className="w-full py-3 rounded-full text-primary-foreground text-sm font-medium transition-all mt-2 hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98]" style={{
            background: "var(--gradient-button)"
          }}>
              Continue to Account Setup
            </button>

            <div className="text-center mt-2">
              <span className="text-xs text-muted-foreground">Already have an account? </span>
              <button type="button" onClick={() => setIsLogin(true)} className="text-xs text-primary font-medium hover:underline">
                Log in
              </button>
            </div>
          </form>

          <TrustIndicators />
          <TradeSafeBadge />
        </div>
      </div>;
  }

  // Signup Step 2
  if (!isLogin && signupStep === 2) {
    const goal = step2Form.watch("goal");
    const userType = step2Form.watch("userType");
    return <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />
        
        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="signup" />
        </div>

        {/* Form Section */}
        <div className="relative flex-1 flex flex-col p-4 lg:p-8 gap-4 overflow-y-auto scrollbar-hide mt-8 lg:mt-0 lg:justify-center lg:bg-background">
          {/* Desktop Header */}
          <div className="hidden lg:block text-center lg:text-left mb-4 lg:max-w-md lg:mx-auto lg:w-full">
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Almost there!</span>
            </h1>
            <p className="text-sm text-muted-foreground">Just a few more details to get you started.</p>
          </div>

          {/* Referral Banner */}
          {referralCode && <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 lg:max-w-md lg:mx-auto lg:w-full">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center">
                <Gift className="w-4 h-4 text-violet-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-violet-700 dark:text-violet-300">Referral code applied!</p>
                <p className="text-xs text-muted-foreground">You'll both earn rewards after your first task</p>
              </div>
            </div>}

          <form onSubmit={step2Form.handleSubmit(onStep2Submit)} className="bg-card/80 lg:bg-card backdrop-blur-md lg:backdrop-blur-none border border-border/50 lg:border-border rounded-3xl p-6 flex flex-col gap-4 shadow-xl lg:shadow-lg shadow-black/5 hover:shadow-2xl hover:shadow-primary/5 transition-all duration-300 lg:max-w-md lg:mx-auto lg:w-full">
            {/* Mobile Header - Inside Form */}
            <div className="text-center lg:hidden">
              <div className="inline-flex items-center gap-2 mb-4">
                <LogoWithReservedSpace size="small" />
              </div>
              <h1 className="text-3xl font-bold mb-2">
                <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Almost there!</span>
              </h1>
              <p className="text-sm text-muted-foreground">Just a few more details to get you started.</p>
            </div>

            {/* Step indicator */}
            <div className="flex items-center justify-center gap-8 lg:hidden">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-sm">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <span className="text-sm text-muted-foreground">Personal Info</span>
              </div>
              <div className="w-8 h-0.5 bg-primary/30" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/30">
                  2
                </div>
                <span className="text-sm font-medium text-primary">Account Info</span>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold mb-1">Account Info</h2>
              <p className="text-sm text-muted-foreground">Set up your account details</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Email *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <Mail className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step2Form.register("email")} type="email" placeholder="your@email.com" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              {step2Form.formState.errors.email && <p className="text-xs text-destructive">{step2Form.formState.errors.email.message}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Password *</label>
              <div className="flex items-center gap-2 bg-input/80 lg:bg-input border border-border rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 transition-all">
                <Lock className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                <input {...step2Form.register("password")} type={showPassword ? "text" : "password"} placeholder="••••••••" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="ml-auto flex-shrink-0 hover:text-primary transition-colors">
                  {showPassword ? <EyeOff className="w-[18px] h-[18px] text-muted-foreground" /> : <Eye className="w-[18px] h-[18px] text-muted-foreground" />}
                </button>
              </div>
              {step2Form.formState.errors.password && <p className="text-xs text-destructive">{step2Form.formState.errors.password.message}</p>}
              {/* Password Strength Indicator */}
              {password && (
                <div className="flex flex-col gap-1.5 mt-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          level <= passwordStrength.score
                            ? passwordStrength.score === 1
                              ? "bg-destructive"
                              : passwordStrength.score === 2
                              ? "bg-orange-500"
                              : passwordStrength.score === 3
                              ? "bg-yellow-500"
                              : "bg-green-500"
                            : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${
                      passwordStrength.score === 1
                        ? "text-destructive"
                        : passwordStrength.score === 2
                        ? "text-orange-500"
                        : passwordStrength.score === 3
                        ? "text-yellow-600"
                        : passwordStrength.score === 4
                        ? "text-green-500"
                        : "text-muted-foreground"
                    }`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <ul className="text-xs text-muted-foreground space-y-0.5">
                    <li className={password.length >= 8 ? "text-green-500" : ""}>
                      {password.length >= 8 ? "✓" : "○"} At least 8 characters
                    </li>
                    <li className={/[A-Z]/.test(password) ? "text-green-500" : ""}>
                      {/[A-Z]/.test(password) ? "✓" : "○"} One uppercase letter
                    </li>
                    <li className={/[0-9]/.test(password) ? "text-green-500" : ""}>
                      {/[0-9]/.test(password) ? "✓" : "○"} One number
                    </li>
                    <li className={/[^A-Za-z0-9]/.test(password) ? "text-green-500" : ""}>
                      {/[^A-Za-z0-9]/.test(password) ? "✓" : "○"} One special character
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">What is your main goal on Taskigate? *</label>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => step2Form.setValue("goal", "client")} className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${goal === "client" ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/30"}`}>
                  <CheckCircle className={`w-6 h-6 mx-auto mb-2 ${goal === "client" ? "text-primary" : ""}`} />
                  <p className="text-sm font-medium">Get things done</p>
                </button>
                <button type="button" onClick={() => step2Form.setValue("goal", "tasker")} className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${goal === "tasker" ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/30"}`}>
                  <DollarSign className={`w-6 h-6 mx-auto mb-2 ${goal === "tasker" ? "text-primary" : ""}`} />
                  <p className="text-sm font-medium">Earn money</p>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Tell us about yourself *</label>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => step2Form.setValue("userType", "individual")} className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${userType === "individual" ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/30"}`}>
                  <User className={`w-6 h-6 mx-auto mb-2 ${userType === "individual" ? "text-primary" : ""}`} />
                  <p className="text-sm font-medium">Individual</p>
                </button>
                <button type="button" onClick={() => step2Form.setValue("userType", "business")} className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${userType === "business" ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "border-border bg-card hover:border-primary/30"}`}>
                  <Building2 className={`w-6 h-6 mx-auto mb-2 ${userType === "business" ? "text-primary" : ""}`} />
                  <p className="text-sm font-medium">Business user</p>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 bg-secondary/30 rounded-xl p-3">
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" className="w-5 h-5 mt-0.5 rounded border border-border accent-primary" />
                <span className="text-xs text-muted-foreground">
                  I agree to receive product updates, marketing materials and special offers
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input {...step2Form.register("agreeToTerms")} type="checkbox" className="w-5 h-5 mt-0.5 rounded border border-border accent-primary" />
                <span className="text-xs">
                  I agree to the <span className="text-primary hover:underline cursor-pointer">Terms & Conditions</span>,{" "}
                  <span className="text-primary hover:underline cursor-pointer">Community Guidelines</span>, and{" "}
                  <span className="text-primary hover:underline cursor-pointer">Privacy Policy</span> *
                </span>
              </label>
              {step2Form.formState.errors.agreeToTerms && <p className="text-xs text-destructive">{step2Form.formState.errors.agreeToTerms.message}</p>}
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => setSignupStep(1)} className="flex-1 py-3 rounded-full border border-border text-sm font-medium transition-all hover:bg-secondary/50 hover:scale-[1.02] active:scale-[0.98]">
                Back
              </button>
              <button type="submit" disabled={isLoading} className="flex-1 py-3 rounded-full text-primary-foreground text-sm font-medium disabled:opacity-50 transition-all hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98]" style={{
              background: "var(--gradient-button)"
            }}>
                {isLoading ? "Creating..." : "Create account"}
              </button>
            </div>

            <div className="text-center mt-2">
              <span className="text-xs text-muted-foreground">Already have an account? </span>
              <button type="button" onClick={() => setIsLogin(true)} className="text-xs text-primary font-medium hover:underline">
                Log in
              </button>
            </div>
          </form>

          {/* Feature highlights mobile */}
          <div className="flex items-center justify-center gap-4 py-3 lg:hidden">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle className="w-3.5 h-3.5 text-primary" />
              <span>Secure Escrow</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle className="w-3.5 h-3.5 text-primary" />
              <span>Verified Taskers</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle className="w-3.5 h-3.5 text-primary" />
              <span>Easy Booking</span>
            </div>
          </div>

          <TradeSafeBadge />
        </div>
      </div>;
  }

  // Forgot Password View
  if (showForgotPassword) {
    return <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
      <MobileBackground />
      
      {/* Desktop Hero Section */}
      <div className="hidden lg:flex lg:w-1/2">
        <AuthHeroSection variant="login" />
      </div>

      {/* Form Section */}
      <div className="relative flex-1 flex flex-col p-4 lg:p-8 gap-4 overflow-y-auto scrollbar-hide mt-2 lg:mt-0 lg:justify-center lg:bg-background">
        {/* Forgot Password Card */}
        <div className="relative bg-card/95 lg:bg-card backdrop-blur-md lg:backdrop-blur-none border border-border/50 lg:border-border rounded-[32px] p-5 flex flex-col gap-4 shadow-elevated lg:shadow-lg transition-all duration-300 hover:shadow-2xl hover:border-primary/20 lg:max-w-md lg:mx-auto lg:w-full">
          <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
          
          {/* Mobile Logo - Inside Form */}
          <div className="relative lg:hidden flex justify-center">
            <LogoWithReservedSpace />
          </div>
          
          <div className="relative text-left">
            <h2 className="text-2xl font-bold">
              <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Reset Password</span>
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1">
              {resetEmailSent 
                ? "Check your email for a password reset link."
                : "Enter your email and we'll send you a link to reset your password."}
            </p>
          </div>

          {!resetEmailSent ? (
            <>
              <div className="relative flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Email</label>
                <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5 transition-all duration-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                  <Mail className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                  <input 
                    type="email" 
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    placeholder="you@example.com" 
                    className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" 
                  />
                </div>
              </div>

              <button 
                type="button" 
                onClick={handleForgotPassword}
                disabled={isLoading} 
                className="relative w-full py-3 rounded-full text-primary-foreground text-[14px] font-semibold disabled:opacity-50 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] overflow-hidden group" 
                style={{ background: "var(--gradient-button)" }}
              >
                <span className="relative z-10">{isLoading ? "Sending..." : "Send Reset Link"}</span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </button>
            </>
          ) : (
            <div className="relative flex flex-col items-center gap-3 py-4">
              <CheckCircle className="w-12 h-12 text-primary" />
              <p className="text-[13px] text-center text-muted-foreground">
                We've sent a password reset link to <strong>{forgotPasswordEmail}</strong>
              </p>
            </div>
          )}

          <button 
            type="button" 
            onClick={() => {
              setShowForgotPassword(false);
              setResetEmailSent(false);
              setForgotPasswordEmail("");
            }} 
            className="relative text-[13px] text-primary font-medium hover:underline text-center"
          >
            ← Back to Login
          </button>
        </div>

        <TradeSafeBadge />
      </div>
    </div>;
  }

  // Login View
  return <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
      <MobileBackground />
      
      {/* Desktop Hero Section */}
      <div className="hidden lg:flex lg:w-1/2">
        <AuthHeroSection variant="login" />
      </div>

      {/* Form Section */}
      <div className="relative flex-1 flex flex-col p-4 lg:p-8 gap-4 overflow-y-auto scrollbar-hide mt-2 lg:mt-0 lg:justify-center lg:bg-background">
        {/* Enhanced form card */}
        <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="relative bg-gradient-to-b from-transparent via-card/80 to-card/95 lg:bg-card backdrop-blur-md lg:backdrop-blur-none border-x border-b border-border/50 border-t-0 lg:border lg:border-border rounded-[32px] pt-16 px-5 pb-5 flex flex-col gap-3.5 shadow-elevated lg:shadow-lg transition-all duration-300 hover:shadow-2xl hover:border-primary/20 lg:max-w-md lg:mx-auto lg:w-full mt-0">
          {/* Subtle gradient overlay on card */}
          <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
          {/* Top fade overlay for seamless blend */}
          <div className="absolute top-0 left-0 right-0 h-16 rounded-t-[32px] bg-gradient-to-b from-background/80 to-transparent pointer-events-none lg:hidden" />
          
          {/* Mobile Logo - Inside Form */}
          <div className="relative lg:hidden flex justify-center">
            <LogoWithReservedSpace />
          </div>
          
          {/* Mobile Header */}
          <div className="relative mb-2 lg:hidden text-left">
            <h2 className="text-2xl font-bold"><span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Welcome back</span> 👋</h2>
            <p className="text-[13px] text-muted-foreground mt-1">Login to post and manage your tasks or find your next opportunity to earn money.</p>
          </div>

          {/* Desktop Header */}
          <div className="relative hidden lg:block text-center lg:text-left mb-2">
            <h1 className="text-2xl font-bold mb-1">
              <span className="bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">Welcome back</span>
            </h1>
            <p className="text-sm text-muted-foreground">Login to manage your tasks or find your next opportunity.</p>
          </div>

          

          <div className="relative flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Email</label>
            <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5 transition-all duration-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <Mail className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
              <input {...loginForm.register("email")} type="email" placeholder="you@example.com" className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" />
            </div>
            {loginForm.formState.errors.email && <p className="text-[11px] text-destructive">{loginForm.formState.errors.email.message}</p>}
          </div>

          <div className="relative flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Password</label>
            <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5 transition-all duration-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <Lock className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
              <input {...loginForm.register("password")} type={showPassword ? "text" : "password"} placeholder="••••••••" className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="ml-auto flex-shrink-0 hover:text-primary transition-colors">
                {showPassword ? <EyeOff className="w-[18px] h-[18px] text-muted-foreground" /> : <Eye className="w-[18px] h-[18px] text-muted-foreground" />}
              </button>
            </div>
            {loginForm.formState.errors.password && <p className="text-[11px] text-destructive">{loginForm.formState.errors.password.message}</p>}
          </div>

          <div className="relative flex items-center justify-between">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input {...loginForm.register("rememberMe")} type="checkbox" className="w-[18px] h-[18px] rounded border border-border accent-primary" />
              <span className="text-[12px]">Remember me</span>
            </label>
            <button type="button" onClick={() => setShowForgotPassword(true)} className="text-[12px] text-primary font-medium hover:underline">
              Forgot password?
            </button>
          </div>

          <button type="submit" disabled={isLoading} className="relative w-full py-3 rounded-full text-primary-foreground text-[14px] font-semibold disabled:opacity-50 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] overflow-hidden group" style={{
          background: "var(--gradient-button)"
        }}>
            <span className="relative z-10">{isLoading ? "Loading..." : "Login Securely →"}</span>
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          </button>

          <div className="relative flex items-center gap-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-muted-foreground">or continue with</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div className="relative flex gap-2">
            <button type="button" onClick={handleGoogleSignIn} className="flex-1 bg-card border border-border rounded-full py-2.5 flex items-center justify-center gap-2 text-[13px] font-medium hover:bg-secondary/50 hover:border-primary/30 hover:scale-[1.02] transition-all duration-200">
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>
            <button type="button" className="flex-1 bg-card border border-border rounded-full py-2.5 flex items-center justify-center gap-2 text-[13px] font-medium hover:bg-secondary/50 hover:border-primary/30 hover:scale-[1.02] transition-all duration-200">
              <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              Apple
            </button>
          </div>

          <p className="relative text-[11px] text-muted-foreground text-center">
            By logging in, you agree to our Terms and Privacy Policy.
          </p>

          <div className="relative flex items-center justify-center gap-2 mt-1">
            <span className="text-[13px] text-muted-foreground">New to Taskigate?</span>
            <button type="button" onClick={() => {
            setIsLogin(false);
            setSignupStep(1);
          }} className="text-[13px] text-primary font-semibold hover:underline">
              Create an account →
            </button>
          </div>
        </form>

        {/* Feature highlights mobile */}
        

        {/* TradeSafe badge mobile */}
        
      </div>
    </div>;
};
export default Auth;