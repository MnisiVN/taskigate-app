import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff, Mail, Lock, User, MapPin, Phone, CreditCard, CheckCircle, DollarSign, Building2, Shield, Users, BadgeCheck, Gift, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import taskigateLogo from "@/assets/logo-auth.png";
import tradeSafeLogo from "@/assets/tradesafe-logo.svg";
import { isAdminMode, isAppMode, isFullMode } from "@/lib/appMode";

import AuthHeroSection from "@/components/auth/AuthHeroSection";
import React from "react";

// Move these components OUTSIDE Auth to prevent re-creation on every render

// Mobile background with gradient
const MobileBackground = () => (
  <div className="absolute inset-0 lg:hidden">
    <div 
      className="absolute inset-0" 
      style={{
        background: "linear-gradient(160deg, hsl(var(--primary) / 0.12) 0%, hsl(var(--background)) 50%, hsl(var(--secondary) / 0.3) 100%)"
      }} 
    />
    <div 
      className="absolute rounded-full opacity-40 animate-float-slow" 
      style={{
        width: "350px",
        height: "350px",
        top: "-100px",
        right: "-80px",
        background: "linear-gradient(135deg, hsl(var(--primary) / 0.2), hsl(var(--primary) / 0.05))",
        filter: "blur(60px)"
      }} 
    />
    <div 
      className="absolute rounded-full opacity-30 animate-float-medium" 
      style={{
        width: "250px",
        height: "250px",
        bottom: "20%",
        left: "-60px",
        background: "linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary) / 0.1))",
        filter: "blur(50px)"
      }} 
    />
  </div>
);

// Logo for mobile - needs logo prop since it's outside the component
const MobileLogo = ({ logoSrc }: { logoSrc: string }) => (
  <div className="flex flex-col items-center lg:hidden">
    <img 
      src={logoSrc} 
      alt="Taskigate" 
      className="h-20 w-auto object-contain drop-shadow-xl"
    />
  </div>
);

// Trust indicators
const TrustIndicators = () => (
  <div className="flex items-center justify-center gap-6 py-4 lg:hidden">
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
  </div>
);

// TradeSafe badge - needs logo prop
const TradeSafeBadge = ({ logoSrc }: { logoSrc: string }) => (
  <div className="flex items-center justify-center gap-2 py-4 lg:hidden">
    <span className="text-xs text-muted-foreground">Secured by</span>
    <img src={logoSrc} alt="TradeSafe" className="h-5 opacity-60" />
  </div>
);

// Input field component - using forwardRef for react-hook-form compatibility
interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  error?: string;
  hint?: React.ReactNode;
}

const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ icon: Icon, label, error, hint, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <div className="flex items-center gap-3 bg-card lg:bg-input border border-border rounded-2xl px-4 py-3.5 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all shadow-sm">
        <Icon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
        <input 
          ref={ref}
          {...props}
          className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground" 
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {hint && <p className="text-xs text-muted-foreground flex items-center gap-1">{hint}</p>}
    </div>
  )
);
InputField.displayName = "InputField";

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
  const location = useLocation();
  const referralCode = searchParams.get('ref');
  const [isLogin, setIsLogin] = useState(!referralCode);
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
  const { signIn, signUp } = useAuth();

  // Preload logo image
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
      } catch {}
      markLoaded();
    };
    img.onerror = markLoaded;
    img.src = taskigateLogo;
    const timeout = setTimeout(markLoaded, 15000);
    return () => {
      done = true;
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    if (logoLoaded) {
      const timer = setTimeout(() => setIsPageReady(true), 100);
      return () => clearTimeout(timer);
    }
  }, [logoLoaded]);

  useEffect(() => {
    if (referralCode) {
      toast.success("Referral code applied! Sign up to get started.");
    }
  }, [referralCode]);

  // Handle error states passed via navigation (mode-aware access control)
  const errorState = (location.state as { error?: string })?.error;
  useEffect(() => {
    if (errorState === 'admin_required') {
      toast.error("Admin access required. Please login with an admin account.");
      // Clear the state to prevent showing the toast again
      navigate(location.pathname, { replace: true, state: {} });
    } else if (errorState === 'app_role_required') {
      toast.error("You need a client or tasker account to access the app.");
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [errorState, navigate, location.pathname]);

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false
    }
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

  const password = step2Form.watch("password") || "";
  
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
      const { error } = await signIn(data.email, data.password);
      if (error) throw new Error(error);
      
      // Get fresh user after sign in
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user?.id) {
        // Auth succeeded but user not ready yet - let auth state change handle navigation
        return;
      }
      
      // Fetch all user roles for mode-aware routing
      const { data: userRoles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user.id);
      
      const roles = userRoles?.map(r => r.role) || [];
      const hasAdminRole = roles.includes('admin');
      const hasAppRole = roles.includes('client') || roles.includes('tasker');
      
      // Mode-aware post-login routing
      if (isAdminMode) {
        // Port 3002: Only allow users with admin role
        if (!hasAdminRole) {
          toast.error("You don't have admin access. Please use the main app.");
          await supabase.auth.signOut({ scope: 'local' });
          setIsLoading(false);
          return;
        }
        navigate("/admin");
      } else if (isAppMode) {
        // Port 3001: Only allow users with client/tasker role
        if (!hasAppRole) {
          toast.error("You don't have app access. Please contact support.");
          await supabase.auth.signOut({ scope: 'local' });
          setIsLoading(false);
          return;
        }
        navigate("/");
      } else {
        // Full mode: Route based on primary role
        if (hasAdminRole) {
          navigate("/admin");
        } else {
          navigate("/");
        }
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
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
      const { error } = await signUp({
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


  // Show skeleton until page is ready
  if (!isPageReady) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />

        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="login" />
        </div>

        {/* Form skeleton */}
        <div className="relative flex-1 flex flex-col px-6 py-8 lg:p-8 overflow-y-auto scrollbar-hide lg:justify-center lg:bg-background">
          {/* Mobile Header skeleton */}
          <div className="lg:hidden mb-8 mt-12">
            <div className="flex flex-col items-center">
              <div className="h-20 w-20 rounded-2xl bg-muted animate-pulse" />
            </div>

            <div className="text-left mt-12">
              <div className="h-8 w-56 rounded bg-muted animate-pulse" />
              <div className="h-5 w-80 max-w-full rounded bg-muted animate-pulse mt-2" />
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:bg-card lg:border lg:border-border lg:rounded-3xl lg:p-6 lg:shadow-lg lg:max-w-md lg:mx-auto lg:w-full">
            {/* Desktop Header skeleton */}
            <div className="hidden lg:block text-left mb-2">
              <div className="h-8 w-48 rounded bg-muted animate-pulse" />
              <div className="h-5 w-80 rounded bg-muted animate-pulse mt-2" />
            </div>

            {/* Email field */}
            <div className="space-y-2">
              <div className="h-4 w-12 rounded bg-muted animate-pulse" />
              <div className="h-14 w-full rounded-2xl bg-muted animate-pulse" />
            </div>

            {/* Password field */}
            <div className="space-y-2">
              <div className="h-4 w-16 rounded bg-muted animate-pulse" />
              <div className="h-14 w-full rounded-2xl bg-muted animate-pulse" />
            </div>

            {/* Remember me & Forgot password */}
            <div className="flex items-center justify-between">
              <div className="h-5 w-28 rounded bg-muted animate-pulse" />
              <div className="h-5 w-32 rounded bg-muted animate-pulse" />
            </div>

            {/* Primary button */}
            <div className="h-12 w-full rounded-full bg-muted animate-pulse" />

            {/* Social divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <div className="h-4 w-24 rounded bg-muted animate-pulse" />
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Social buttons */}
            <div className="grid grid-cols-2 gap-4">
              <div className="h-12 w-full rounded-full bg-muted animate-pulse" />
              <div className="h-12 w-full rounded-full bg-muted animate-pulse" />
            </div>

            {/* Footer text */}
            <div className="h-4 w-72 max-w-full rounded bg-muted animate-pulse mx-auto" />
            <div className="h-5 w-60 rounded bg-muted animate-pulse mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  // Signup Step 1
  if (!isLogin && signupStep === 1) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />
        
        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="signup" />
        </div>

        {/* Mobile Form Section - No Card */}
        <div className="relative flex-1 flex flex-col px-6 pt-0 pb-4 lg:p-8 overflow-y-auto scrollbar-hide lg:justify-center lg:bg-background">
          {/* Mobile Header */}
          <div className="lg:hidden mb-6">
            <MobileLogo logoSrc={taskigateLogo} />
            <div className="text-center mt-6">
              <h1 className="text-2xl font-bold text-foreground">Join Taskigate</h1>
              <p className="text-sm text-muted-foreground mt-1">Empowering people to get things done</p>
            </div>
          </div>

          {/* Step indicator - Mobile */}
          <div className="flex items-center justify-center gap-6 mb-6 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/30">
                1
              </div>
              <span className="text-sm font-medium text-primary">Personal</span>
            </div>
            <div className="w-8 h-0.5 bg-border" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground font-semibold text-sm">
                2
              </div>
              <span className="text-sm text-muted-foreground">Account</span>
            </div>
          </div>

          {/* Referral Banner */}
          {referralCode && (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 mb-6 lg:max-w-md lg:mx-auto lg:w-full">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                <Gift className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-violet-700 dark:text-violet-300">Referral code applied!</p>
                <p className="text-xs text-muted-foreground">You'll both earn rewards</p>
              </div>
            </div>
          )}

          {/* Desktop Card Wrapper */}
          <form 
            onSubmit={step1Form.handleSubmit(onStep1Submit)} 
            className="flex flex-col gap-5 lg:bg-card lg:border lg:border-border lg:rounded-3xl lg:p-6 lg:shadow-lg lg:max-w-md lg:mx-auto lg:w-full"
          >
            {/* Desktop Header */}
            <div className="hidden lg:block text-left mb-2">
              <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
              <p className="text-sm text-muted-foreground">Start getting things done today</p>
            </div>

            <InputField 
              icon={User}
              label="First name"
              placeholder="Johanna"
              error={step1Form.formState.errors.firstName?.message}
              {...step1Form.register("firstName")}
            />

            <InputField 
              icon={User}
              label="Last name"
              placeholder="Terry"
              error={step1Form.formState.errors.lastName?.message}
              {...step1Form.register("lastName")}
            />

            <InputField 
              icon={MapPin}
              label="Home suburb"
              placeholder="Cape Town, South Africa"
              error={step1Form.formState.errors.location?.message}
              {...step1Form.register("location")}
            />

            <InputField 
              icon={Phone}
              label="Phone number"
              placeholder="+27 12 345 6789"
              error={step1Form.formState.errors.phone?.message}
              hint={<><Shield className="w-3 h-3" /> Required for secure payments</>}
              {...step1Form.register("phone")}
            />

            <InputField 
              icon={CreditCard}
              label="RSA ID / Passport"
              placeholder="ID or Passport Number"
              error={step1Form.formState.errors.idNumber?.message}
              {...step1Form.register("idNumber")}
            />

            <button 
              type="submit" 
              className="w-full py-4 rounded-full text-primary-foreground text-sm font-semibold transition-all mt-2 hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/20 active:scale-[0.98]" 
              style={{ background: "var(--gradient-button)" }}
            >
              Continue →
            </button>

            <div className="text-center">
              <span className="text-sm text-muted-foreground">Already have an account? </span>
              <button 
                type="button" 
                onClick={() => setIsLogin(true)} 
                className="text-sm text-primary font-semibold hover:underline"
              >
                Log in
              </button>
            </div>
          </form>

        </div>
      </div>
    );
  }

  // Signup Step 2
  if (!isLogin && signupStep === 2) {
    const goal = step2Form.watch("goal");
    const userType = step2Form.watch("userType");
    
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />
        
        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="signup" />
        </div>

        {/* Mobile Form Section - No Card */}
        <div className="relative flex-1 flex flex-col px-6 py-8 lg:p-8 overflow-y-auto scrollbar-hide lg:justify-center lg:bg-background">
          {/* Mobile Header */}
          <div className="lg:hidden mb-8">
            <MobileLogo logoSrc={taskigateLogo} />
            <div className="text-center mt-6">
              <h1 className="text-2xl font-bold text-foreground">Almost there!</h1>
              <p className="text-sm text-muted-foreground mt-1">Just a few more details</p>
            </div>
          </div>

          {/* Step indicator - Mobile */}
          <div className="flex items-center justify-center gap-6 mb-6 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm text-muted-foreground">Personal</span>
            </div>
            <div className="w-8 h-0.5 bg-primary/30" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm shadow-lg shadow-primary/30">
                2
              </div>
              <span className="text-sm font-medium text-primary">Account</span>
            </div>
          </div>

          {/* Desktop Card Wrapper */}
          <form 
            onSubmit={step2Form.handleSubmit(onStep2Submit)} 
            className="flex flex-col gap-5 lg:bg-card lg:border lg:border-border lg:rounded-3xl lg:p-6 lg:shadow-lg lg:max-w-md lg:mx-auto lg:w-full"
          >
            {/* Desktop Header */}
            <div className="hidden lg:block text-left mb-2">
              <h1 className="text-2xl font-bold text-foreground">Almost there!</h1>
              <p className="text-sm text-muted-foreground">Set up your account details</p>
            </div>

            <InputField 
              icon={Mail}
              label="Email"
              type="email"
              placeholder="your@email.com"
              error={step2Form.formState.errors.email?.message}
              {...step2Form.register("email")}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Password</label>
              <div className="flex items-center gap-3 bg-card lg:bg-input border border-border rounded-2xl px-4 py-3.5 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all shadow-sm">
                <Lock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                <input 
                  {...step2Form.register("password")} 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground" 
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)} 
                  className="flex-shrink-0 hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5 text-muted-foreground" /> : <Eye className="w-5 h-5 text-muted-foreground" />}
                </button>
              </div>
              {step2Form.formState.errors.password && (
                <p className="text-xs text-destructive">{step2Form.formState.errors.password.message}</p>
              )}
              
              {/* Password Strength */}
              {password && (
                <div className="flex flex-col gap-2 mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          level <= passwordStrength.score
                            ? passwordStrength.score === 1 ? "bg-destructive"
                            : passwordStrength.score === 2 ? "bg-orange-500"
                            : passwordStrength.score === 3 ? "bg-yellow-500"
                            : "bg-green-500"
                            : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs font-medium ${
                    passwordStrength.score === 1 ? "text-destructive"
                    : passwordStrength.score === 2 ? "text-orange-500"
                    : passwordStrength.score === 3 ? "text-yellow-600"
                    : passwordStrength.score === 4 ? "text-green-500"
                    : "text-muted-foreground"
                  }`}>
                    {passwordStrength.label}
                  </span>
                </div>
              )}
            </div>

            {/* Goal Selection */}
            <div className="flex flex-col gap-3">
              <label className="text-sm font-medium text-foreground">What's your main goal?</label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  type="button" 
                  onClick={() => step2Form.setValue("goal", "client")} 
                  className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${
                    goal === "client" 
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" 
                      : "border-border/60 bg-background/50 hover:border-primary/30"
                  }`}
                >
                  <CheckCircle className={`w-6 h-6 mx-auto mb-2 ${goal === "client" ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="text-sm font-medium">Get things done</p>
                </button>
                <button 
                  type="button" 
                  onClick={() => step2Form.setValue("goal", "tasker")} 
                  className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${
                    goal === "tasker" 
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" 
                      : "border-border/60 bg-background/50 hover:border-primary/30"
                  }`}
                >
                  <DollarSign className={`w-6 h-6 mx-auto mb-2 ${goal === "tasker" ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="text-sm font-medium">Earn money</p>
                </button>
              </div>
            </div>

            {/* User Type Selection */}
            <div className="flex flex-col gap-3">
              <label className="text-sm font-medium text-foreground">Tell us about yourself</label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  type="button" 
                  onClick={() => step2Form.setValue("userType", "individual")} 
                  className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${
                    userType === "individual" 
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" 
                      : "border-border/60 bg-background/50 hover:border-primary/30"
                  }`}
                >
                  <User className={`w-6 h-6 mx-auto mb-2 ${userType === "individual" ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="text-sm font-medium">Individual</p>
                </button>
                <button 
                  type="button" 
                  onClick={() => step2Form.setValue("userType", "business")} 
                  className={`p-4 rounded-2xl border-2 transition-all hover:scale-[1.02] ${
                    userType === "business" 
                      ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" 
                      : "border-border/60 bg-background/50 hover:border-primary/30"
                  }`}
                >
                  <Building2 className={`w-6 h-6 mx-auto mb-2 ${userType === "business" ? "text-primary" : "text-muted-foreground"}`} />
                  <p className="text-sm font-medium">Business</p>
                </button>
              </div>
            </div>

            {/* Terms */}
            <div className="flex flex-col gap-3 bg-secondary/20 rounded-2xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="w-5 h-5 mt-0.5 rounded border border-border accent-primary" />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  I agree to receive product updates and marketing materials
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input {...step2Form.register("agreeToTerms")} type="checkbox" className="w-5 h-5 mt-0.5 rounded border border-border accent-primary" />
                <span className="text-xs leading-relaxed">
                  I agree to the <span className="text-primary hover:underline">Terms</span>,{" "}
                  <span className="text-primary hover:underline">Guidelines</span>, and{" "}
                  <span className="text-primary hover:underline">Privacy Policy</span>
                </span>
              </label>
              {step2Form.formState.errors.agreeToTerms && (
                <p className="text-xs text-destructive">{step2Form.formState.errors.agreeToTerms.message}</p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-3">
              <button 
                type="button" 
                onClick={() => setSignupStep(1)} 
                className="flex-1 py-4 rounded-full border border-border/60 bg-background/50 text-sm font-medium transition-all hover:bg-secondary/50 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button 
                type="submit" 
                disabled={isLoading} 
                className="flex-1 py-4 rounded-full text-primary-foreground text-sm font-semibold disabled:opacity-50 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/20 active:scale-[0.98]" 
                style={{ background: "var(--gradient-button)" }}
              >
                {isLoading ? "Creating..." : "Create account"}
              </button>
            </div>

            <div className="text-center">
              <span className="text-sm text-muted-foreground">Already have an account? </span>
              <button 
                type="button" 
                onClick={() => setIsLogin(true)} 
                className="text-sm text-primary font-semibold hover:underline"
              >
                Log in
              </button>
            </div>
          </form>

          <TradeSafeBadge logoSrc={tradeSafeLogo} />
        </div>
      </div>
    );
  }

  // Forgot Password View
  if (showForgotPassword) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
        <MobileBackground />
        
        {/* Desktop Hero Section */}
        <div className="hidden lg:flex lg:w-1/2">
          <AuthHeroSection variant="login" />
        </div>

        {/* Mobile Form Section - No Card */}
        <div className="relative flex-1 flex flex-col px-6 py-8 lg:p-8 overflow-y-auto scrollbar-hide lg:justify-center lg:bg-background">
          {/* Mobile Header */}
          <div className="lg:hidden mb-8">
            <MobileLogo logoSrc={taskigateLogo} />
            <div className="text-center mt-6">
              <h1 className="text-2xl font-bold text-foreground">Reset Password</h1>
              <p className="text-sm text-muted-foreground mt-1">
                {resetEmailSent 
                  ? "Check your email for a reset link"
                  : "Enter your email to get a reset link"}
              </p>
            </div>
          </div>

          {/* Desktop Card Wrapper */}
          <div className="flex flex-col gap-5 lg:bg-card lg:border lg:border-border lg:rounded-3xl lg:p-6 lg:shadow-lg lg:max-w-md lg:mx-auto lg:w-full">
            {/* Desktop Header */}
            <div className="hidden lg:block text-left mb-2">
              <h1 className="text-2xl font-bold text-foreground">Reset Password</h1>
              <p className="text-sm text-muted-foreground">
                {resetEmailSent 
                  ? "Check your email for a password reset link."
                  : "Enter your email and we'll send you a reset link."}
              </p>
            </div>

            {!resetEmailSent ? (
              <>
                <InputField 
                  icon={Mail}
                  label="Email"
                  type="email"
                  value={forgotPasswordEmail}
                  onChange={(e: any) => setForgotPasswordEmail(e.target.value)}
                  placeholder="you@example.com"
                />

                <button 
                  type="button" 
                  onClick={handleForgotPassword}
                  disabled={isLoading} 
                  className="w-full py-4 rounded-full text-primary-foreground text-sm font-semibold disabled:opacity-50 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/20 active:scale-[0.98]" 
                  style={{ background: "var(--gradient-button)" }}
                >
                  {isLoading ? "Sending..." : "Send Reset Link"}
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-4 py-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-primary" />
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  We've sent a password reset link to<br />
                  <strong className="text-foreground">{forgotPasswordEmail}</strong>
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
              className="text-sm text-primary font-semibold hover:underline text-center flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </button>
          </div>

          <TradeSafeBadge logoSrc={tradeSafeLogo} />
        </div>
      </div>
    );
  }

  // Login View
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row relative overflow-hidden">
      <MobileBackground />
      
      {/* Desktop Hero Section */}
      <div className="hidden lg:flex lg:w-1/2">
        <AuthHeroSection variant="login" />
      </div>

      {/* Mobile Form Section - No Card */}
      <div className="relative flex-1 flex flex-col px-6 py-8 lg:p-8 overflow-y-auto scrollbar-hide lg:justify-center lg:bg-background">
        {/* Mobile Header */}
        <div className="lg:hidden mb-8 mt-12">
          <MobileLogo logoSrc={taskigateLogo} />
          <div className="text-left mt-12">
            <h1 className="text-2xl font-bold text-primary">Welcome back 👋</h1>
            <p className="text-sm text-muted-foreground mt-1">Login to post and manage your tasks or find your next opportunity to earn money.</p>
          </div>
        </div>

        {/* Desktop Card Wrapper */}
        <form 
          onSubmit={loginForm.handleSubmit(onLoginSubmit)} 
          className="flex flex-col gap-5 lg:bg-card lg:border lg:border-border lg:rounded-3xl lg:p-6 lg:shadow-lg lg:max-w-md lg:mx-auto lg:w-full"
        >
          {/* Desktop Header */}
          <div className="hidden lg:block text-left mb-2">
            <h1 className="text-2xl font-bold text-primary">Welcome back</h1>
            <p className="text-sm text-muted-foreground">Login to post and manage your tasks or find your next opportunity to earn money.</p>
          </div>

          <InputField 
            icon={Mail}
            label="Email"
            type="email"
            placeholder="you@example.com"
            error={loginForm.formState.errors.email?.message}
            {...loginForm.register("email")}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Password</label>
            <div className="flex items-center gap-3 bg-card lg:bg-input border border-border rounded-2xl px-4 py-3.5 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all shadow-sm">
              <Lock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              <input 
                {...loginForm.register("password")} 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••" 
                className="flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground" 
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                className="flex-shrink-0 hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5 text-muted-foreground" /> : <Eye className="w-5 h-5 text-muted-foreground" />}
              </button>
            </div>
            {loginForm.formState.errors.password && (
              <p className="text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
            )}
          </div>

          {/* Remember me & Forgot password */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input {...loginForm.register("rememberMe")} type="checkbox" className="w-5 h-5 rounded border border-border accent-primary" />
              <span className="text-sm text-muted-foreground">Remember me</span>
            </label>
            <button 
              type="button" 
              onClick={() => setShowForgotPassword(true)} 
              className="text-sm text-primary font-medium hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button 
            type="submit" 
            disabled={isLoading} 
            className="w-full py-4 rounded-full text-primary-foreground text-sm font-semibold disabled:opacity-50 transition-all hover:scale-[1.02] hover:shadow-xl hover:shadow-primary/20 active:scale-[0.98]" 
            style={{ background: "var(--gradient-button)" }}
          >
            {isLoading ? "Loading..." : "Login Securely →"}
          </button>

          {/* Social Login Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">or continue with</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Social Login Buttons */}
          <div className="flex gap-3">
            <button 
              type="button" 
              onClick={handleGoogleSignIn} 
              className="flex-1 bg-background/50 lg:bg-card border border-border/60 rounded-full py-3 flex items-center justify-center gap-2 text-sm font-medium hover:bg-secondary/50 hover:border-primary/30 hover:scale-[1.02] transition-all"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>
            <button 
              type="button" 
              className="flex-1 bg-background/50 lg:bg-card border border-border/60 rounded-full py-3 flex items-center justify-center gap-2 text-sm font-medium hover:bg-secondary/50 hover:border-primary/30 hover:scale-[1.02] transition-all"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              Apple
            </button>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            By logging in, you agree to our Terms and Privacy Policy.
          </p>

          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-muted-foreground">New to Taskigate?</span>
            <button 
              type="button" 
              onClick={() => {
                setIsLogin(false);
                setSignupStep(1);
              }} 
              className="text-sm text-primary font-semibold hover:underline"
            >
              Create an account →
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default Auth;
