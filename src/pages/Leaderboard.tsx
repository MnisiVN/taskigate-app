import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Trophy, Star, CheckCircle, TrendingUp, Medal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/BottomNav";
import { useLeaderboard, TimePeriod } from "@/hooks/useLeaderboard";
import { useLiveRatings } from "@/hooks/useLiveRatings";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { formatName } from "@/lib/utils";
import { LeaderboardPageSkeleton } from "@/components/skeletons/CommonSkeletons";

const timePeriods: { value: TimePeriod; label: string }[] = [
  { value: "day", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
];

const Leaderboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("week");
  const { data: leaderboard, isLoading } = useLeaderboard(selectedPeriod, 50);
  
  // Get all user IDs for live rating lookup
  const userIds = useMemo(() => {
    return leaderboard?.map(entry => entry.user_id) || [];
  }, [leaderboard]);
  
  const { data: liveRatings = {} } = useLiveRatings(userIds);

  const getRankStyle = (rank: number) => {
    if (rank === 1) return { bg: "bg-gradient-to-br from-amber-400 to-amber-600", border: "border-amber-500", text: "text-amber-600" };
    if (rank === 2) return { bg: "bg-gradient-to-br from-slate-300 to-slate-500", border: "border-slate-400", text: "text-slate-500" };
    if (rank === 3) return { bg: "bg-gradient-to-br from-amber-600 to-amber-800", border: "border-amber-700", text: "text-amber-700" };
    return { bg: "bg-muted", border: "border-border", text: "text-muted-foreground" };
  };

  const currentUserEntry = leaderboard?.find(entry => entry.user_id === user?.id);

  // Show full-page skeleton on initial load
  if (isLoading && !leaderboard) {
    return <LeaderboardPageSkeleton />;
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="min-h-screen bg-background flex flex-col w-full sm:max-w-[375px] md:max-w-3xl sm:mx-auto pb-20"
    >
      {/* Header */}
      <div className="bg-primary-solid px-3 md:px-6 py-4 rounded-b-xl border-b border-border">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-background/10 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-primary-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold text-primary-foreground">Leaderboard</h1>
          </div>
        </div>

        {/* Time Period Tabs */}
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          {timePeriods.map((period) => (
            <button
              key={period.value}
              onClick={() => setSelectedPeriod(period.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedPeriod === period.value
                  ? "bg-background text-foreground"
                  : "bg-background/20 text-primary-foreground hover:bg-background/30"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      {/* Current User Rank Card */}
      {currentUserEntry && (
        <div className="px-3 md:px-6 py-3">
          <div className="border border-primary/30 rounded-xl bg-primary/5 p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${getRankStyle(currentUserEntry.rank).bg}`}>
                #{currentUserEntry.rank}
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold text-foreground">Your Position</div>
                <div className="text-xs text-muted-foreground">
                  R{currentUserEntry.total_earned.toLocaleString()} earned • {currentUserEntry.completed_tasks} tasks
                </div>
              </div>
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
          </div>
        </div>
      )}

      {/* Top 3 Podium */}
      {!isLoading && leaderboard && leaderboard.length >= 3 && (
        <div className="px-3 md:px-6 py-4">
          <div className="flex items-end justify-center gap-3">
            {/* 2nd Place */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-slate-400 mb-2">
                <img
                  src={leaderboard[1]?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                  alt={leaderboard[1]?.first_name || ""}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-300 to-slate-500 flex items-center justify-center text-white font-bold text-sm -mt-4 mb-1 border-2 border-background">
                2
              </div>
              <div className="text-xs font-semibold text-foreground text-center truncate w-20">
                {formatName(leaderboard[1]?.first_name, leaderboard[1]?.last_name)}
              </div>
              <div className="text-[10px] text-muted-foreground">R{leaderboard[1]?.total_earned.toLocaleString()}</div>
              <div className="w-16 h-20 bg-slate-400/20 rounded-t-lg mt-2" />
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center -mb-4">
              <Medal className="w-6 h-6 text-amber-500 mb-1" />
              <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-amber-500 mb-2">
                <img
                  src={leaderboard[0]?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                  alt={leaderboard[0]?.first_name || ""}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-bold -mt-5 mb-1 border-2 border-background">
                1
              </div>
              <div className="text-sm font-bold text-foreground text-center truncate w-24">
                {formatName(leaderboard[0]?.first_name, leaderboard[0]?.last_name)}
              </div>
              <div className="text-xs text-success font-semibold">R{leaderboard[0]?.total_earned.toLocaleString()}</div>
              <div className="w-20 h-28 bg-amber-500/20 rounded-t-lg mt-2" />
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full overflow-hidden border-4 border-amber-700 mb-2">
                <img
                  src={leaderboard[2]?.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                  alt={leaderboard[2]?.first_name || ""}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center text-white font-bold text-sm -mt-4 mb-1 border-2 border-background">
                3
              </div>
              <div className="text-xs font-semibold text-foreground text-center truncate w-20">
                {formatName(leaderboard[2]?.first_name, leaderboard[2]?.last_name)}
              </div>
              <div className="text-[10px] text-muted-foreground">R{leaderboard[2]?.total_earned.toLocaleString()}</div>
              <div className="w-16 h-16 bg-amber-700/20 rounded-t-lg mt-2" />
            </div>
          </div>
        </div>
      )}

      {/* Full Rankings List */}
      <div className="px-3 md:px-6 py-3 flex-1">
        <h2 className="text-sm font-bold text-foreground mb-3">Full Rankings</h2>
        <div className="flex flex-col gap-2">
          {isLoading ? (
            Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border border-border rounded-xl bg-card">
                <Skeleton className="w-8 h-8 rounded-full" />
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-24 mb-1" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-5 w-16" />
              </div>
            ))
          ) : leaderboard && leaderboard.length > 0 ? (
            leaderboard.map((entry) => {
              const rankStyle = getRankStyle(entry.rank);
              const isCurrentUser = entry.user_id === user?.id;
              return (
                <div
                  key={entry.user_id}
                  className={`flex items-center gap-3 p-3 border rounded-xl transition-all ${
                    isCurrentUser ? "border-primary/50 bg-primary/5" : "border-border bg-card"
                  }`}
                >
                  {/* Rank */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    entry.rank <= 3 ? `${rankStyle.bg} text-white` : "bg-muted text-muted-foreground"
                  }`}>
                    {entry.rank}
                  </div>

                  {/* Avatar */}
                  <div className={`w-10 h-10 rounded-full overflow-hidden border-2 ${rankStyle.border}`}>
                    <img
                      src={entry.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"}
                      alt={entry.first_name || "Tasker"}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {formatName(entry.first_name, entry.last_name)}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded font-semibold">YOU</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5">
                        <Star className="w-3 h-3 text-amber-500" />
                        {(() => {
                          const live = liveRatings[entry.user_id];
                          return live?.rating?.toFixed(1) || entry.rating?.toFixed(1) || "5.0";
                        })()}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <CheckCircle className="w-3 h-3 text-success" />
                        {entry.completed_tasks} tasks
                      </span>
                    </div>
                  </div>

                  {/* Earnings */}
                  <div className="text-right">
                    <div className="text-sm font-bold text-success">R{entry.total_earned.toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground">earned</div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Trophy className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No earnings data for this period</p>
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </motion.div>
  );
};

export default Leaderboard;
