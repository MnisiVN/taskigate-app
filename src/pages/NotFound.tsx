import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";
import tasktigerSorry from "@/assets/mascot/tasktiger-sorry.png";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="text-center max-w-md">
        {/* TaskTiger Sorry Mascot */}
        <div className="mb-6">
          <img 
            src={tasktigerSorry} 
            alt="TaskTiger is sorry" 
            className="w-40 h-40 mx-auto object-contain drop-shadow-lg"
          />
        </div>
        
        <h1 className="mb-2 text-6xl font-bold text-primary">404</h1>
        <h2 className="mb-2 text-xl font-semibold text-foreground">Page Not Found</h2>
        <p className="mb-6 text-muted-foreground">
          Oops! TaskTiger couldn't find what you're looking for. The page may have been moved or doesn't exist.
        </p>
        
        <Button asChild className="rounded-full">
          <Link to="/">
            <Home className="w-4 h-4 mr-2" />
            Return to Home
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
