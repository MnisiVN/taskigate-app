import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownLeft, ArrowUpRight, Loader2, ArrowLeft, Filter } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { useEffect, useRef, useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResponsiveShell } from "@/components/layout/ResponsiveShell";
import { TransactionsPageSkeleton } from "@/components/skeletons/CommonSkeletons";
import { CACHE_FINANCIAL } from "@/lib/cacheConfig";

const Transactions = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [filterType, setFilterType] = useState<"all" | "credit" | "debit">("all");
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Fetch token ID from profile using React Query for caching
  const { data: tokenId = "", isLoading: isTokenLoading } = useQuery({
    queryKey: ["tradesafe-token-id", user?.id],
    queryFn: async () => {
      if (!user?.id) return "";

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("tradesafe_token_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Failed to fetch TradeSafe token id:", error);
        return "";
      }

      return profileData?.tradesafe_token_id || "";
    },
    enabled: !!user?.id,
    ...CACHE_FINANCIAL,
  });

  // Infinite query for transactions
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isTransactionsLoading,
    isError,
  } = useInfiniteQuery({
    // NOTE: Versioned key to avoid mismatched cached data from older implementations
    queryKey: ["tradesafe-transactions-v2", tokenId],
    queryFn: async ({ pageParam = 1 }) => {
      if (!tokenId) return { items: [], hasMore: false };

      const transactions = await tradeSafeClient.getStatement(tokenId, 10, pageParam);
      const items = Array.isArray(transactions) ? transactions : [];
      return { items, hasMore: items.length >= 10 };
    },
    getNextPageParam: (lastPage, allPages) => {
      // Return undefined if no more pages
      if (!lastPage?.hasMore) return undefined;
      return allPages.length + 1;
    },
    enabled: !!tokenId,
    initialPageParam: 1,
    ...CACHE_FINANCIAL,
  });

  // Combined loading state
  const isLoading = isTokenLoading || (!!tokenId && isTransactionsLoading);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Flatten all pages into single array
  const transactions = data?.pages.flatMap(page => page.items) || [];

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      // Filter out ACSP transactions
      if (transaction.description?.toLowerCase().includes('acsp')) return false;
      
      // Filter by type
      if (filterType === "credit" && transaction.type !== "CREDIT") return false;
      if (filterType === "debit" && transaction.type !== "DEBIT") return false;
      
      return true;
    });
  }, [transactions, filterType]);

  const getTransactionIcon = (type: string) => {
    if (type === 'CREDIT') {
      return <ArrowDownLeft className="h-5 w-5 text-green-500" />;
    }
    return <ArrowUpRight className="h-5 w-5 text-red-500" />;
  };

  const getTransactionLabel = (type: string, reference?: string) => {
    if (type === 'CREDIT') {
      return reference || 'Payment Received';
    }
    return reference || 'Payment Sent';
  };

  // Show skeleton while loading token or transactions
  if (isTokenLoading || (!!tokenId && isTransactionsLoading && !data)) {
    return (
      <ResponsiveShell hideBottomNav>
        <TransactionsPageSkeleton />
      </ResponsiveShell>
    );
  }

  return (
    <ResponsiveShell hideBottomNav>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="min-h-screen bg-background"
      >
        {/* Mobile Header */}
        <div className="bg-primary text-primary-foreground sticky top-0 z-10 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => navigate(-1)}
                className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
              >
                <ArrowLeft className="h-6 w-6" />
              </Button>
              <span className="text-base font-semibold">Transactions</span>
            </div>
            
            {/* Filter Dropdown */}
            <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | "credit" | "debit")}>
              <SelectTrigger className="w-32 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="credit">Credits</SelectItem>
                <SelectItem value="debit">Debits</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
            <p className="text-sm text-muted-foreground mt-1">View your transaction history</p>
          </div>
          <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | "credit" | "debit")}>
            <SelectTrigger className="w-40">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Transactions</SelectItem>
              <SelectItem value="credit">Credits Only</SelectItem>
              <SelectItem value="debit">Debits Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <main className="px-4 py-4 lg:px-6 lg:py-6">
          <div className="max-w-4xl mx-auto">
            {isLoading ? (
              <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="p-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-36" />
                      </div>
                      <Skeleton className="h-4 w-20" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : isError ? (
              <Card className="p-12 text-center">
                <p className="text-destructive">Failed to load transactions</p>
              </Card>
            ) : filteredTransactions && filteredTransactions.length > 0 ? (
              <>
                <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
                  {filteredTransactions.map((transaction) => (
                    <Card key={transaction.id} className="p-3 hover:bg-accent/5 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                          {getTransactionIcon(transaction.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {getTransactionLabel(transaction.type, transaction.description)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(transaction.date), 'MMM d, yyyy • h:mm a')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-semibold ${
                            transaction.type === 'CREDIT'
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}>
                            {transaction.type === 'CREDIT' ? '+' : '-'}R{Math.abs(transaction.amount).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
                
                {/* Load more trigger */}
                <div ref={loadMoreRef} className="py-3 text-center">
                  {isFetchingNextPage ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
                  ) : hasNextPage ? (
                    <p className="text-xs text-muted-foreground">Scroll for more</p>
                  ) : filteredTransactions.length > 0 && (
                    <p className="text-xs text-muted-foreground">No more transactions</p>
                  )}
                </div>
              </>
            ) : (
              <Card className="p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {filterType !== "all" 
                    ? "No transactions found"
                    : "No transactions yet"
                  }
                </p>
              </Card>
            )}
          </div>
        </main>
      </motion.div>
    </ResponsiveShell>
  );
};

export default Transactions;