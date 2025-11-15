import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Mail, Lock, User, MapPin, Phone, FileText, Briefcase, ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

// Step 1: Personal Info Schema
const personalInfoSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  location: z.string().min(3, 'Location is required'),
  phone: z.string().regex(/^(\+27|0)[0-9]{9}$/, 'Enter valid SA phone number'),
  idNumber: z.string().min(6, 'ID or passport number is required')
});

// Step 2: Account & Preferences Schema
const accountPreferencesSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['client', 'tasker']),
  userType: z.enum(['individual', 'business']),
  abn: z.string().optional(),
  termsAccepted: z.boolean().refine(val => val === true, 'You must accept the terms'),
  marketingConsent: z.boolean().optional()
}).refine(data => {
  if (data.userType === 'business' && !data.abn) {
    return false;
  }
  return true;
}, { message: 'ABN is required for businesses', path: ['abn'] });

// Login Schema
const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional()
});

type PersonalInfoData = z.infer<typeof personalInfoSchema>;
type AccountPreferencesData = z.infer<typeof accountPreferencesSchema>;
type LoginFormData = z.infer<typeof loginSchema>;

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [step1Data, setStep1Data] = useState<PersonalInfoData | null>(null);
  
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  // Form for Step 1
  const step1Form = useForm<PersonalInfoData>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: step1Data || undefined
  });

  // Form for Step 2
  const step2Form = useForm<AccountPreferencesData>({
    resolver: zodResolver(accountPreferencesSchema),
    defaultValues: {
      role: 'client',
      userType: 'individual',
      termsAccepted: false,
      marketingConsent: false
    }
  });

  // Form for Login
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema)
  });

  // Handle Step 1 submission
  const onStep1Submit = (data: PersonalInfoData) => {
    setStep1Data(data);
    setCurrentStep(2);
  };

  // Handle Step 2 submission (final signup)
  const onStep2Submit = async (data: AccountPreferencesData) => {
    if (!step1Data) return;
    
    setIsLoading(true);
    try {
      const signUpData = {
        firstName: step1Data.firstName,
        lastName: step1Data.lastName,
        location: step1Data.location,
        phone: step1Data.phone,
        idNumber: step1Data.idNumber,
        email: data.email,
        password: data.password,
        role: data.role,
        userType: data.userType,
        abn: data.abn,
        termsAccepted: data.termsAccepted,
        marketingConsent: data.marketingConsent
      };
      
      const { error } = await signUp(signUpData);
      
      if (error) throw new Error(error);
      toast.success('Account created successfully!');
      navigate(data.role === 'client' ? '/client-home' : '/tasker-home');
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Login submission
  const onLoginSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      const { error } = await signIn(data.email, data.password);
      if (error) throw new Error(error);
      toast.success('Welcome back!');
    } catch (error: any) {
      toast.error(error.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const goBackToStep1 = () => {
    setCurrentStep(1);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0" style={{
        background: 'linear-gradient(160deg, hsl(var(--secondary)) 0%, hsl(var(--card)) 45%, hsl(var(--input)) 100%)'
      }} />
      
      {/* Decorative Blobs */}
      <div className="absolute rounded-full opacity-70" style={{
        width: '360px',
        height: '360px',
        top: '-120px',
        left: '-80px',
        background: 'hsl(var(--secondary))',
        filter: 'blur(40px)'
      }} />
      <div className="absolute rounded-full opacity-70" style={{
        width: '300px',
        height: '300px',
        bottom: '120px',
        right: '-60px',
        background: 'hsl(var(--card))',
        filter: 'blur(40px)'
      }} />
      <div className="absolute rounded-full opacity-70" style={{
        width: '260px',
        height: '260px',
        top: '180px',
        left: '160px',
        background: 'hsl(var(--input))',
        filter: 'blur(40px)'
      }} />
      
      {/* Content */}
      <div className="relative flex-1 flex flex-col p-4 gap-4 overflow-y-auto scrollbar-hide mt-8">
        {/* Hero */}
        <div className="relative flex flex-col items-center text-center gap-2 pt-2">
          <p className="text-[13px] text-muted-foreground">
            Tasks made simple, secure, and local 🇿🇦
          </p>
        </div>

        {/* Form Card */}
        <div className="relative w-full max-w-md mx-auto">
          <div className="backdrop-blur-xl bg-card/50 border border-border/50 rounded-2xl shadow-xl p-6">
            
            {/* Login Form */}
            {isLogin ? (
              <>
                <div className="text-center mb-6">
                  <h2 className="text-2xl font-bold mb-2">Welcome back</h2>
                  <p className="text-sm text-muted-foreground">Sign in to your account</p>
                </div>

                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="you@example.com"
                        className="pl-10"
                        {...loginForm.register('email')}
                      />
                    </div>
                    {loginForm.formState.errors.email && (
                      <p className="text-xs text-destructive">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="pl-10 pr-10"
                        {...loginForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {loginForm.formState.errors.password && (
                      <p className="text-xs text-destructive">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox id="remember" {...loginForm.register('rememberMe')} />
                    <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                      Remember me
                    </label>
                  </div>

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <button
                    onClick={() => setIsLogin(false)}
                    className="text-sm text-primary hover:underline"
                  >
                    Don't have an account? <span className="font-semibold">Sign Up</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep === 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    {currentStep > 1 ? <Check className="h-4 w-4" /> : '1'}
                  </div>
                  <div className={`h-1 w-12 rounded ${currentStep === 2 ? 'bg-primary' : 'bg-muted'}`} />
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    currentStep === 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    2
                  </div>
                </div>

                {/* Step 1: Personal Info */}
                {currentStep === 1 && (
                  <>
                    <div className="text-center mb-6">
                      <h2 className="text-2xl font-bold mb-2">Let's get to know you 👤</h2>
                      <p className="text-sm text-muted-foreground">We need some basic information to get started</p>
                    </div>

                    <form onSubmit={step1Form.handleSubmit(onStep1Submit)} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="firstName"
                            placeholder="John"
                            className="pl-10"
                            {...step1Form.register('firstName')}
                          />
                        </div>
                        {step1Form.formState.errors.firstName && (
                          <p className="text-xs text-destructive">{step1Form.formState.errors.firstName.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name / Surname</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="lastName"
                            placeholder="Doe"
                            className="pl-10"
                            {...step1Form.register('lastName')}
                          />
                        </div>
                        {step1Form.formState.errors.lastName && (
                          <p className="text-xs text-destructive">{step1Form.formState.errors.lastName.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="location">Location / City</Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="location"
                            placeholder="Cape Town"
                            className="pl-10"
                            {...step1Form.register('location')}
                          />
                        </div>
                        {step1Form.formState.errors.location && (
                          <p className="text-xs text-destructive">{step1Form.formState.errors.location.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="phone"
                            placeholder="0812345678 or +27812345678"
                            className="pl-10"
                            {...step1Form.register('phone')}
                          />
                        </div>
                        {step1Form.formState.errors.phone && (
                          <p className="text-xs text-destructive">{step1Form.formState.errors.phone.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="idNumber">ID or Passport Number</Label>
                        <div className="relative">
                          <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="idNumber"
                            placeholder="ID or Passport"
                            className="pl-10"
                            {...step1Form.register('idNumber')}
                          />
                        </div>
                        {step1Form.formState.errors.idNumber && (
                          <p className="text-xs text-destructive">{step1Form.formState.errors.idNumber.message}</p>
                        )}
                      </div>

                      <Button type="submit" className="w-full">
                        Continue
                      </Button>
                    </form>

                    <div className="mt-6 text-center">
                      <button
                        onClick={() => setIsLogin(true)}
                        className="text-sm text-primary hover:underline"
                      >
                        Already have an account? <span className="font-semibold">Sign In</span>
                      </button>
                    </div>
                  </>
                )}

                {/* Step 2: Account & Preferences */}
                {currentStep === 2 && (
                  <>
                    <div className="text-center mb-6">
                      <h2 className="text-2xl font-bold mb-2">Create your account 🎯</h2>
                      <p className="text-sm text-muted-foreground">Set up your credentials and preferences</p>
                    </div>

                    <form onSubmit={step2Form.handleSubmit(onStep2Submit)} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            className="pl-10"
                            {...step2Form.register('email')}
                          />
                        </div>
                        {step2Form.formState.errors.email && (
                          <p className="text-xs text-destructive">{step2Form.formState.errors.email.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            className="pl-10 pr-10"
                            {...step2Form.register('password')}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {step2Form.formState.errors.password && (
                          <p className="text-xs text-destructive">{step2Form.formState.errors.password.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label>What's your main goal?</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => step2Form.setValue('role', 'client')}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              step2Form.watch('role') === 'client'
                                ? 'border-primary bg-primary/10'
                                : 'border-border bg-background hover:border-primary/50'
                            }`}
                          >
                            <div className="text-center">
                              <div className="text-2xl mb-1">✅</div>
                              <div className="text-sm font-medium">Get things done</div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => step2Form.setValue('role', 'tasker')}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              step2Form.watch('role') === 'tasker'
                                ? 'border-primary bg-primary/10'
                                : 'border-border bg-background hover:border-primary/50'
                            }`}
                          >
                            <div className="text-center">
                              <div className="text-2xl mb-1">💰</div>
                              <div className="text-sm font-medium">Earn money</div>
                            </div>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Tell us about yourself</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => step2Form.setValue('userType', 'individual')}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              step2Form.watch('userType') === 'individual'
                                ? 'border-primary bg-primary/10'
                                : 'border-border bg-background hover:border-primary/50'
                            }`}
                          >
                            <div className="text-center">
                              <User className="h-6 w-6 mx-auto mb-1" />
                              <div className="text-sm font-medium">Individual</div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => step2Form.setValue('userType', 'business')}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              step2Form.watch('userType') === 'business'
                                ? 'border-primary bg-primary/10'
                                : 'border-border bg-background hover:border-primary/50'
                            }`}
                          >
                            <div className="text-center">
                              <Briefcase className="h-6 w-6 mx-auto mb-1" />
                              <div className="text-sm font-medium">Business</div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {step2Form.watch('userType') === 'business' && (
                        <div className="space-y-2">
                          <Label htmlFor="abn">ABN (Australian Business Number)</Label>
                          <Input
                            id="abn"
                            placeholder="Enter your ABN"
                            {...step2Form.register('abn')}
                          />
                          {step2Form.formState.errors.abn && (
                            <p className="text-xs text-destructive">{step2Form.formState.errors.abn.message}</p>
                          )}
                        </div>
                      )}

                      <div className="space-y-3">
                        <div className="flex items-start space-x-2">
                          <Checkbox
                            id="marketing"
                            checked={step2Form.watch('marketingConsent')}
                            onCheckedChange={(checked) => step2Form.setValue('marketingConsent', checked as boolean)}
                          />
                          <label htmlFor="marketing" className="text-sm text-muted-foreground cursor-pointer">
                            I agree to receive updates and special offers
                          </label>
                        </div>

                        <div className="flex items-start space-x-2">
                          <Checkbox
                            id="terms"
                            checked={step2Form.watch('termsAccepted')}
                            onCheckedChange={(checked) => step2Form.setValue('termsAccepted', checked as boolean)}
                          />
                          <label htmlFor="terms" className="text-sm text-muted-foreground cursor-pointer">
                            I accept the <span className="text-primary">Terms & Conditions</span> and <span className="text-primary">Privacy Policy</span>
                          </label>
                        </div>
                        {step2Form.formState.errors.termsAccepted && (
                          <p className="text-xs text-destructive">{step2Form.formState.errors.termsAccepted.message}</p>
                        )}
                      </div>

                      <div className="flex gap-3">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={goBackToStep1}
                          className="flex-1"
                        >
                          <ArrowLeft className="h-4 w-4 mr-2" />
                          Back
                        </Button>
                        <Button type="submit" className="flex-1" disabled={isLoading}>
                          {isLoading ? 'Creating...' : 'Create Account'}
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
