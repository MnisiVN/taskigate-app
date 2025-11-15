import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Eye, EyeOff, Globe, Shield, CheckCircle, MapPin } from 'lucide-react';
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
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const signupForm = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      phone: '',
      location: '',
      userType: 'individual',
      role: 'client',
    },
  });

  const onLogin = async (data: LoginFormData) => {
    setIsLoading(true);
    const { error } = await signIn(data.email, data.password);
    setIsLoading(false);

    if (!error) {
      navigate('/');
    }
  };

  const onSignup = async (data: SignupFormData) => {
    setIsLoading(true);
    const { error } = await signUp({
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      location: data.location,
      userType: data.userType,
      role: data.role,
    });
    setIsLoading(false);

    if (!error) {
      toast.success('Account created! Please check your email to verify your account.');
      signupForm.reset();
      setIsSignup(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Gradient Background */}
      <div 
        className="absolute inset-0 animate-fade-in"
        style={{
          background: 'linear-gradient(180deg, hsl(270 60% 85%) 0%, hsl(160 60% 80%) 50%, hsl(200 60% 85%) 100%)',
        }}
      />

      {/* Wave Background Decoration */}
      <svg 
        className="absolute bottom-0 left-0 w-full opacity-20" 
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <path 
          fill="white" 
          fillOpacity="0.5"
          d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,144C672,139,768,181,864,186.7C960,192,1056,160,1152,154.7C1248,149,1344,171,1392,181.3L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
        />
      </svg>

      {/* Language Switch */}
      <div className="absolute top-4 right-4 z-20 animate-fade-in">
        <button className="flex items-center gap-2 bg-white/30 backdrop-blur-sm px-3 py-2 rounded-full text-sm font-medium text-foreground hover:bg-white/40 transition-all">
          <Globe className="w-4 h-4" />
          <span>EN</span>
        </button>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-start px-4 py-8 pb-32">
        
        {/* Brand Greeting */}
        <div className="text-center mb-8 animate-scale-in">
          <h1 className="text-4xl font-bold text-primary mb-2">
            Taskigate
          </h1>
          <p className="text-sm text-muted-foreground">
            Tasks made simple, secure, and local 🇿🇦
          </p>
        </div>

        {/* Role Toggle */}
        <div className="mb-6 animate-slide-up">
          <div className="flex gap-2 bg-white/40 backdrop-blur-sm p-1.5 rounded-full shadow-lg">
            <button
              onClick={() => setSelectedRole('client')}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                selectedRole === 'client'
                  ? 'bg-white text-primary shadow-md scale-105'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              👩‍💼 Client
            </button>
            <button
              onClick={() => setSelectedRole('tasker')}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                selectedRole === 'tasker'
                  ? 'bg-white text-primary shadow-md scale-105'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              🧰 Tasker
            </button>
          </div>
        </div>

        {/* Floating Login Card */}
        <div className="w-full max-w-md animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="frosted-glass rounded-[30px] p-6 shadow-2xl">
            {!isSignup ? (
              <>
                {/* Login Form */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-foreground mb-1">Welcome back 👋</h2>
                  <p className="text-sm text-muted-foreground">
                    {selectedRole === 'client' 
                      ? 'Login to manage your tasks' 
                      : 'Login to find your next opportunity'}
                  </p>
                </div>

                <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email" className="text-sm font-medium">
                      📧 Email / Phone
                    </Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      className="h-12 rounded-xl border-2 focus:border-primary transition-all"
                      {...loginForm.register('email')}
                    />
                    {loginForm.formState.errors.email && (
                      <p className="text-sm text-destructive">
                        {loginForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password" className="text-sm font-medium">
                      🔒 Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="h-12 rounded-xl border-2 focus:border-primary transition-all pr-10"
                        {...loginForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {loginForm.formState.errors.password && (
                      <p className="text-sm text-destructive">
                        {loginForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="remember" 
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                      />
                      <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                        Remember Me
                      </label>
                    </div>
                    <button type="button" className="text-sm text-primary hover:underline font-medium">
                      Forgot Password?
                    </button>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full h-12 text-base font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all"
                    style={{
                      background: 'linear-gradient(90deg, hsl(160 60% 70%) 0%, hsl(200 60% 75%) 100%)',
                    }}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      'Login Securely →'
                    )}
                  </Button>
                </form>

                <div className="my-6 flex items-center gap-3">
                  <div className="flex-1 h-px bg-border"></div>
                  <span className="text-xs text-muted-foreground">or continue with</span>
                  <div className="flex-1 h-px bg-border"></div>
                </div>

                <div className="space-y-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full h-11 rounded-xl border-2 hover:scale-105 transition-transform"
                  >
                    <span className="mr-2">🔵</span> Continue with Google
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-full h-11 rounded-xl border-2 hover:scale-105 transition-transform"
                  >
                    <span className="mr-2">⬛</span> Continue with Apple
                  </Button>
                </div>

                <p className="text-xs text-center text-muted-foreground mt-6">
                  By logging in, you agree to our{' '}
                  <button className="text-primary hover:underline">Terms</button> and{' '}
                  <button className="text-primary hover:underline">Privacy Policy</button>.
                </p>
              </>
            ) : (
              <>
                {/* Signup Form */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-foreground mb-1">Create Account ✨</h2>
                  <p className="text-sm text-muted-foreground">
                    Join Taskigate and start today
                  </p>
                </div>

                <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-sm">First Name</Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        className="h-11 rounded-xl border-2"
                        {...signupForm.register('firstName')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-sm">Last Name</Label>
                      <Input
                        id="lastName"
                        placeholder="Doe"
                        className="h-11 rounded-xl border-2"
                        {...signupForm.register('lastName')}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-sm">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      className="h-11 rounded-xl border-2"
                      {...signupForm.register('email')}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-sm">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      className="h-11 rounded-xl border-2"
                      {...signupForm.register('password')}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+27 12 345 6789"
                      className="h-11 rounded-xl border-2"
                      {...signupForm.register('phone')}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location" className="text-sm">Location</Label>
                    <Input
                      id="location"
                      placeholder="Cape Town, ZA"
                      className="h-11 rounded-xl border-2"
                      {...signupForm.register('location')}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full h-12 text-base font-semibold rounded-xl shadow-lg"
                    style={{
                      background: 'linear-gradient(90deg, hsl(160 60% 70%) 0%, hsl(200 60% 75%) 100%)',
                    }}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      'Create Account →'
                    )}
                  </Button>
                </form>
              </>
            )}
          </div>

          {/* Signup Prompt */}
          <div className="text-center mt-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            {!isSignup ? (
              <p className="text-sm text-foreground">
                New to Taskigate?{' '}
                <button 
                  onClick={() => setIsSignup(true)}
                  className="font-semibold bg-gradient-to-r from-primary to-accent-foreground bg-clip-text text-transparent hover:underline"
                >
                  Create an account →
                </button>
              </p>
            ) : (
              <p className="text-sm text-foreground">
                Already have an account?{' '}
                <button 
                  onClick={() => setIsSignup(false)}
                  className="font-semibold bg-gradient-to-r from-primary to-accent-foreground bg-clip-text text-transparent hover:underline"
                >
                  Login →
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Trust & Compliance Section */}
        <div className="w-full max-w-md mt-12 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="bg-white/30 backdrop-blur-sm rounded-2xl p-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="flex flex-col items-center gap-2">
                <Shield className="w-8 h-8 text-primary" />
                <p className="text-xs text-foreground font-medium">Secure Escrow via TradeSafe</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <CheckCircle className="w-8 h-8 text-success" />
                <p className="text-xs text-foreground font-medium">Verified Users (KYC)</p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <MapPin className="w-8 h-8 text-accent-foreground" />
                <p className="text-xs text-foreground font-medium">Powered by SA Payments</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <p className="text-xs text-muted-foreground mb-1">
            © 2025 Taskigate by Bestsoft.
          </p>
          <p className="text-xs text-muted-foreground">
            Made with ❤️ in South Africa.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
