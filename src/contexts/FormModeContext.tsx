import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface FormModeContextType {
  isFormActive: boolean;
  setFormActive: (active: boolean) => void;
  registerForm: () => () => void;
}

const FormModeContext = createContext<FormModeContextType>({
  isFormActive: false,
  setFormActive: () => {},
  registerForm: () => () => {},
});

export const useFormMode = () => useContext(FormModeContext);

interface FormModeProviderProps {
  children: ReactNode;
}

export const FormModeProvider = ({ children }: FormModeProviderProps) => {
  const [activeFormCount, setActiveFormCount] = useState(0);

  const setFormActive = useCallback((active: boolean) => {
    setActiveFormCount(prev => active ? prev + 1 : Math.max(0, prev - 1));
  }, []);

  const registerForm = useCallback(() => {
    setActiveFormCount(prev => prev + 1);
    return () => setActiveFormCount(prev => Math.max(0, prev - 1));
  }, []);

  return (
    <FormModeContext.Provider value={{ 
      isFormActive: activeFormCount > 0, 
      setFormActive,
      registerForm 
    }}>
      {children}
    </FormModeContext.Provider>
  );
};
