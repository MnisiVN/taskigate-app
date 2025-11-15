import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Eye, EyeOff, User, LayoutDashboard,
  Mail, Lock, Home, MapPin, Wallet, ShieldCheck, Sprout
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const authSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

type AuthFormData = z.infer<typeof authSchema>;

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'client' | 'tasker'>('client');
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
  });

  const onSubmit = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      if (isLogin) {
        const { error } = await signIn(data.email, data.password);
        if (error) throw new Error(error);
        toast.success('Welcome back!');
      } else {
        const { error } = await signUp({
          email: data.email,
          password: data.password,
          firstName: '',
          lastName: '',
          phone: '',
          location: '',
          userType: 'individual',
          role: selectedRole,
        });
        if (error) throw new Error(error);
        toast.success('Account created successfully!');
      }
      
      navigate(selectedRole === 'client' ? '/client-home' : '/tasker-home');
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const slides = [
    { icon: Home, title: 'Post a task in minutes', sub: 'Describe, budget, and set time.' },
    { icon: MapPin, title: 'Find trusted taskers nearby', sub: 'Reviewed and rated pros.' },
    { icon: Wallet, title: 'Pay securely via escrow', sub: 'Release on completion.' },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      {/* Gradient Background */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(160deg, hsl(var(--secondary)) 0%, hsl(var(--card)) 45%, hsl(var(--input)) 100%)',
        }}
      />
      
      {/* Decorative Blobs */}
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '360px',
          height: '360px',
          top: '-120px',
          left: '-80px',
          background: 'hsl(var(--secondary))',
          filter: 'blur(40px)',
        }}
      />
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '300px',
          height: '300px',
          bottom: '120px',
          right: '-60px',
          background: 'hsl(var(--card))',
          filter: 'blur(40px)',
        }}
      />
      <div 
        className="absolute rounded-full opacity-70"
        style={{
          width: '260px',
          height: '260px',
          top: '180px',
          left: '160px',
          background: 'hsl(var(--input))',
          filter: 'blur(40px)',
        }}
      />
      
      {/* Content */}
      <div className="relative flex-1 flex flex-col p-4 gap-4 overflow-y-auto scrollbar-hide">
        {/* Hero */}
        <div className="relative flex flex-col items-center text-center gap-2 pt-2">
          <p className="text-[13px] text-muted-foreground">
            Tasks made simple, secure, and local 🇿🇦
          </p>
        </div>

        {/* Role Toggle */}
        <div className="flex gap-1.5 bg-card/90 backdrop-blur-sm border border-border rounded-[30px] p-1.5 shadow-card">
          <button
            type="button"
            onClick={() => setSelectedRole('client')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium transition-all ${
              selectedRole === 'client'
                ? 'bg-secondary border border-border'
                : 'bg-transparent border border-transparent'
            }`}
          >
            <User className="w-[18px] h-[18px]" />
            Client
          </button>
          <button
            type="button"
            onClick={() => setSelectedRole('tasker')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium transition-all ${
              selectedRole === 'tasker'
                ? 'bg-secondary border border-border'
                : 'bg-transparent border border-transparent'
            }`}
          >
            <LayoutDashboard className="w-[18px] h-[18px]" />
            Tasker
          </button>
        </div>

        {/* Login Card */}
        <form 
          onSubmit={handleSubmit(onSubmit)} 
          className="relative bg-card/90 backdrop-blur-sm border border-border rounded-[40px] p-4 flex flex-col gap-3 mt-2 shadow-card"
        >
          <h2 className="text-lg font-semibold">Welcome back 👋</h2>
          <p className="text-[13px] text-muted-foreground">
            {isLogin 
              ? 'Login to manage your tasks or find your next opportunity.'
              : 'Create an account to get started with Taskigate.'}
          </p>

          {/* Email Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Email</label>
            <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5">
              <Mail className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
              <input
                {...register('email')}
                type="email"
                placeholder="you@example.com"
                className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
              />
            </div>
            {errors.email && (
              <p className="text-[11px] text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Password Field */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">Password</label>
            <div className="flex items-center gap-2 bg-input border border-border rounded-xl px-3 py-2.5">
              <Lock className="w-[18px] h-[18px] text-muted-foreground flex-shrink-0" />
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="ml-auto flex-shrink-0"
              >
                {showPassword ? (
                  <EyeOff className="w-[18px] h-[18px] text-muted-foreground" />
                ) : (
                  <Eye className="w-[18px] h-[18px] text-muted-foreground" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-destructive">{errors.password.message}</p>
            )}
          </div>

          {/* Remember Me / Forgot Password */}
          {isLogin && (
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  {...register('rememberMe')}
                  type="checkbox"
                  className="w-[18px] h-[18px] rounded border border-border accent-primary"
                />
                <span className="text-[12px]">Remember me</span>
              </label>
              <button type="button" className="text-[12px] text-primary font-medium">
                Forgot password?
              </button>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-[30px] border border-primary text-primary-foreground text-[14px] font-medium disabled:opacity-50 transition-all"
            style={{
              background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
            }}
          >
            {isLoading ? 'Loading...' : isLogin ? 'Login Securely →' : 'Create Account →'}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-muted-foreground">or continue with</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Social Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 bg-card border border-border rounded-[30px] py-2.5 flex items-center justify-center gap-2 text-[13px] font-medium hover:bg-secondary/50 transition-colors"
            >
              <Mail className="w-[18px] h-[18px]" />
              Google
            </button>
            <button
              type="button"
              className="flex-1 bg-card border border-border rounded-[30px] py-2.5 flex items-center justify-center gap-2 text-[13px] font-medium hover:bg-secondary/50 transition-colors"
            >
              <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              Apple
            </button>
          </div>

          {/* Policy */}
          <p className="text-[11px] text-muted-foreground text-center">
            By logging in, you agree to our Terms and Privacy Policy.
          </p>

          {/* Signup Prompt */}
          <div className="flex items-center justify-center gap-2 mt-2">
            <span className="text-[13px] text-muted-foreground">
              {isLogin ? 'New to Taskigate?' : 'Already have an account?'}
            </span>
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-[13px] text-primary font-medium hover:underline"
            >
              {isLogin ? 'Create an account →' : 'Login →'}
            </button>
          </div>
        </form>

        {/* Trust Section */}
        <div className="mt-1 bg-secondary/80 backdrop-blur-sm border border-border rounded-[30px] p-2.5 flex items-center justify-between gap-2 shadow-card">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Lock className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">Secure Escrow (TradeSafe)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">Verified Users (KYC)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <Sprout className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">SA Payments</span>
          </div>
        </div>

        {/* Carousel */}
        <div className="relative flex gap-2 overflow-x-auto scrollbar-hide">
          {slides.map((slide, index) => (
            <div
              key={index}
              className="flex-shrink-0 flex items-center gap-2 bg-card/90 backdrop-blur-sm border border-border rounded-[30px] p-2.5 min-w-[72%] shadow-card"
            >
              <slide.icon className="w-[18px] h-[18px] flex-shrink-0" />
              <div className="flex flex-col gap-1">
                <div className="text-[14px] font-semibold">{slide.title}</div>
                <div className="text-[12px] text-muted-foreground">{slide.sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Dots */}
        <div className="flex gap-1.5 self-center">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentSlide(index)}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                index === currentSlide ? 'bg-foreground' : 'bg-border'
              }`}
            />
          ))}
        </div>

        {/* Skip/Next */}
        <div className="flex items-center gap-3 justify-end">
          <button type="button" className="text-[12px] text-primary font-medium">
            Skip
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
            className="text-[12px] text-primary font-medium"
          >
            Next
          </button>
        </div>

        {/* Footer */}
        <div className="flex flex-col items-center gap-1 py-2.5 px-4 mt-auto">
          <p className="text-[11px] text-muted-foreground text-center">
            © 2025 Taskigate by Bestsoft
          </p>
          <p className="text-[11px] text-muted-foreground text-center">
            Made with ❤️ in South Africa
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
