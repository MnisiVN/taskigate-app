import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Loader2, Eye, EyeOff, Globe, Shield, CheckCircle, 
  Briefcase, Wrench, Smartphone, User, LayoutDashboard,
  Mail, Lock, Home, MapPin, Wallet, ShieldCheck, Sprout
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  location: z.string().min(1, 'Location is required'),
  userType: z.enum(['individual', 'business']),
  role: z.enum(['client', 'tasker']),
});

type LoginFormData = z.infer<typeof loginSchema>;
type SignupFormData = z.infer<typeof signupSchema>;

const Auth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'client' | 'tasker'>('client');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '', password: '', firstName: '', lastName: '',
      phone: '', location: '', userType: 'individual', role: 'client',
    },
  });

  const carouselSlides = [
    { icon: Home, title: 'Post a task in minutes', sub: 'Describe, budget, and set time.' },
    { icon: MapPin, title: 'Find trusted taskers nearby', sub: 'Reviewed and rated pros.' },
    { icon: Wallet, title: 'Pay securely via escrow', sub: 'Release on completion.' },
  ];

  const onLogin = async (data: LoginFormData) => {
    setIsLoading(true);
    const { error } = await signIn(data.email, data.password);
    setIsLoading(false);
    if (!error) navigate('/');
  };

  const onSignup = async (data: SignupFormData) => {
    setIsLoading(true);
    const { error } = await signUp({
      email: data.email, password: data.password,
      firstName: data.firstName, lastName: data.lastName,
      phone: data.phone, location: data.location,
      userType: data.userType, role: data.role,
    });
    setIsLoading(false);
    if (!error) {
      toast.success('Account created! Please check your email to verify your account.');
      signupForm.reset();
      setIsSignup(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Soft gradient background */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, hsl(var(--secondary)) 0%, hsl(var(--card)) 45%, hsl(var(--input)) 100%)',
        }}
      />

      {/* Decorative blobs */}
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '360px', height: '360px', top: '-120px', left: '-80px',
          background: 'hsl(var(--secondary))', filter: 'blur(40px)',
        }}
      />
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '300px', height: '300px', bottom: '120px', right: '-60px',
          background: 'hsl(var(--card))', filter: 'blur(40px)',
        }}
      />
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '260px', height: '260px', top: '180px', left: '160px',
          background: 'hsl(var(--input))', filter: 'blur(40px)',
        }}
      />

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col px-4 py-6 gap-4 max-w-md mx-auto">
        
        {/* Top bar with language selector */}
        <div className="flex justify-end pt-2 animate-fade-in">
          <button className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-1.5 text-xs font-medium hover:bg-accent transition-all">
            <Globe className="w-4 h-4" />
            <span>EN | ZU | XH | AF</span>
          </button>
        </div>

        {/* Hero section */}
        <div className="flex flex-col items-center text-center gap-2 animate-scale-in">
          <div className="w-11 h-11 rounded-[30px] bg-secondary border border-border flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-foreground" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Taskigate</h1>
          <p className="text-[13px] text-muted-foreground">
            Tasks made simple, secure, and local 🇿🇦
          </p>

          {/* Illustration */}
          <div className="w-full h-[120px] rounded-[30px] border border-border bg-card mt-2 flex items-center justify-center gap-2.5 px-2">
            <div className="flex items-center gap-2">
              <Wrench className="w-6 h-6 text-foreground" />
              <span className="text-[13px] font-medium">Tasker</span>
            </div>
            <div className="w-px h-7 bg-border" />
            <div className="flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-foreground" />
              <span className="text-[13px] font-medium">Client</span>
            </div>
          </div>
        </div>

        {/* Role toggle */}
        <div className="flex gap-1.5 bg-card border border-border rounded-[30px] p-1.5 animate-slide-up">
          <button
            onClick={() => setSelectedRole('client')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium transition-all ${
              selectedRole === 'client'
                ? 'bg-secondary border border-border text-foreground'
                : 'text-foreground bg-transparent'
            }`}
          >
            <User className="w-[18px] h-[18px]" />
            Client
          </button>
          <button
            onClick={() => setSelectedRole('tasker')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium transition-all ${
              selectedRole === 'tasker'
                ? 'bg-secondary border border-border text-foreground'
                : 'text-foreground bg-transparent'
            }`}
          >
            <LayoutDashboard className="w-[18px] h-[18px]" />
            Tasker
          </button>
        </div>

        {/* Login/Signup Card */}
        <div className="bg-card border border-border rounded-[40px] p-4 flex flex-col gap-3 mt-2 animate-slide-up">
          {!isSignup ? (
            <>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Welcome back 👋</h2>
                <p className="text-[13px] text-muted-foreground mt-0.5">
                  Login to manage your tasks or find your next opportunity.
                </p>
              </div>

              <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-[13px] font-medium">
                    Email or phone
                  </Label>
                  <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5">
                    <Mail className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      className="border-0 h-auto p-0 text-[13px] bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...loginForm.register('email')}
                    />
                  </div>
                  {loginForm.formState.errors.email && (
                    <p className="text-xs text-destructive">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-password" className="text-[13px] font-medium">
                    Password
                  </Label>
                  <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5">
                    <Lock className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      className="border-0 h-auto p-0 text-[13px] bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...loginForm.register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="ml-auto text-muted-foreground"
                    >
                      {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                    </button>
                  </div>
                  {loginForm.formState.errors.password && (
                    <p className="text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Checkbox 
                      id="remember" 
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                      className="h-[18px] w-[18px]"
                    />
                    <label htmlFor="remember" className="text-xs cursor-pointer">
                      Remember me
                    </label>
                  </div>
                  <button type="button" className="text-xs text-primary font-medium hover:underline">
                    Forgot password?
                  </button>
                </div>

                <Button 
                  type="submit" 
                  className="w-full py-3 rounded-[30px] text-sm font-medium"
                  style={{
                    background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
                    color: 'hsl(var(--primary-foreground))',
                    border: '1px solid hsl(var(--primary))',
                  }}
                  disabled={isLoading}
                >
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : 'Login Securely →'}
                </Button>
              </form>

              <div className="flex items-center gap-2 my-1">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">or continue with</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" className="rounded-[30px] text-[13px] font-medium border-border">
                  <Mail className="w-[18px] h-[18px]" />
                </Button>
                <Button variant="outline" className="rounded-[30px] text-[13px] font-medium border-border">
                  Google
                </Button>
                <Button variant="outline" className="rounded-[30px] text-[13px] font-medium border-border">
                  Apple
                </Button>
              </div>

              <p className="text-[11px] text-center text-muted-foreground">
                By logging in, you agree to our{' '}
                <button className="text-primary hover:underline">Terms</button> and{' '}
                <button className="text-primary hover:underline">Privacy Policy</button>.
              </p>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Create Account ✨</h2>
                <p className="text-[13px] text-muted-foreground mt-0.5">Join Taskigate and start today</p>
              </div>

              <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="firstName" className="text-[13px]">First Name</Label>
                    <Input
                      id="firstName"
                      placeholder="John"
                      className="h-10 rounded-xl border-border text-[13px]"
                      {...signupForm.register('firstName')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lastName" className="text-[13px]">Last Name</Label>
                    <Input
                      id="lastName"
                      placeholder="Doe"
                      className="h-10 rounded-xl border-border text-[13px]"
                      {...signupForm.register('lastName')}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-[13px]">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="you@example.com"
                    className="h-10 rounded-xl border-border text-[13px]"
                    {...signupForm.register('email')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="text-[13px]">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    className="h-10 rounded-xl border-border text-[13px]"
                    {...signupForm.register('password')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-[13px]">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+27 12 345 6789"
                    className="h-10 rounded-xl border-border text-[13px]"
                    {...signupForm.register('phone')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="location" className="text-[13px]">Location</Label>
                  <Input
                    id="location"
                    placeholder="Cape Town, ZA"
                    className="h-10 rounded-xl border-border text-[13px]"
                    {...signupForm.register('location')}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full py-3 rounded-[30px] text-sm font-medium"
                  style={{
                    background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
                    color: 'hsl(var(--primary-foreground))',
                  }}
                  disabled={isLoading}
                >
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating...</> : 'Create Account →'}
                </Button>
              </form>
            </>
          )}
        </div>

        {/* Signup/Login toggle */}
        <div className="flex items-center justify-center gap-2 animate-slide-up">
          <span className="text-[13px] text-muted-foreground">
            {!isSignup ? 'New to Taskigate?' : 'Already have an account?'}
          </span>
          <button 
            onClick={() => setIsSignup(!isSignup)}
            className="text-[13px] text-primary font-medium hover:underline"
          >
            {!isSignup ? 'Create an account →' : 'Login →'}
          </button>
        </div>

        {/* Trust strip */}
        <div className="bg-secondary border border-border rounded-[30px] p-2.5 flex items-center justify-between gap-2 animate-fade-in">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Lock className="w-4 h-4 text-foreground flex-shrink-0" />
            <span>Secure Escrow (TradeSafe)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-foreground flex-shrink-0" />
            <span>Verified Users (KYC)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <Sprout className="w-4 h-4 text-foreground flex-shrink-0" />
            <span>SA Payments</span>
          </div>
        </div>

        {/* Onboarding carousel */}
        <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory scrollbar-hide animate-fade-in" style={{ animationDelay: '0.1s' }}>
          {carouselSlides.map((slide, idx) => {
            const Icon = slide.icon;
            return (
              <div
                key={idx}
                className="flex-shrink-0 w-[72%] snap-start flex items-center gap-2 bg-card border border-border rounded-[30px] p-2.5"
                onClick={() => setCarouselIndex(idx)}
              >
                <Icon className="w-[18px] h-[18px] text-foreground flex-shrink-0" />
                <div className="flex flex-col gap-1">
                  <div className="text-sm font-semibold">{slide.title}</div>
                  <div className="text-xs text-muted-foreground">{slide.sub}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel dots */}
        <div className="flex items-center justify-center gap-1.5 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          {carouselSlides.map((_, idx) => (
            <div
              key={idx}
              className={`w-1.5 h-1.5 rounded-full transition-all ${
                idx === carouselIndex ? 'bg-foreground' : 'bg-border'
              }`}
            />
          ))}
        </div>

        {/* Skip/Next buttons */}
        <div className="flex items-center justify-end gap-3 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <button className="text-xs text-primary font-medium hover:underline">Skip</button>
          <button 
            className="text-xs text-primary font-medium hover:underline"
            onClick={() => setCarouselIndex((carouselIndex + 1) % carouselSlides.length)}
          >
            Next
          </button>
        </div>

        {/* Footer */}
        <div className="flex flex-col items-center gap-1 py-2.5 mt-auto animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <p className="text-[11px] text-muted-foreground">© 2025 Taskigate by Bestsoft</p>
          <p className="text-[11px] text-muted-foreground">Made with ❤️ in South Africa</p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
