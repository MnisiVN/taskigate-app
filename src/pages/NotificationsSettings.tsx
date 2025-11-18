import { BottomNav } from "@/components/BottomNav";
import { NotificationsSettingsTab } from "@/components/profile/NotificationsSettingsTab";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const NotificationsSettings = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/profile")}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Profile
          </Button>
        </div>
        <NotificationsSettingsTab />
      </div>
      <BottomNav />
    </div>
  );
};

export default NotificationsSettings;
