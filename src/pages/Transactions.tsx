import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownLeft, ArrowUpRight, Loader2, ArrowLeft, Filter } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { useEffect, useRef, useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Transactions = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [tokenId, setTokenId] = useState<string>("");
  const [filterType, setFilterType] = useState<"all" | "credit" | "debit">("all");
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Fetch token ID from profile
  useEffect(() => {
    const fetchTokenId = async () => {
      if (!user?.id) return;
      
      const { data: profileData } = await supabase
        .from('profiles')
        .select('tradesafe_token_id')
        .eq('user_id', user.id)
        .single();
      
      if (profileData?.tradesafe_token_id) {
        setTokenId(profileData.tradesafe_token_id);
      }
    };
    
    fetchTokenId();
  }, [user?.id]);

  // Infinite query for transactions
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery({
    queryKey: ['tradesafe-transactions', tokenId],
    queryFn: async ({ pageParam = 1 }) => {
      if (!tokenId) return [];
      
      const transactions = await tradeSafeClient.getStatement(tokenId, 10, pageParam);
      return transactions;
    },
    getNextPageParam: (lastPage, allPages) => {
      // If we got a full page (10 items), there might be more
      if (lastPage.length === 10) {
        return allPages.length + 1;
      }
      return undefined;
    },
    enabled: !!tokenId,
    initialPageParam: 1,
  });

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
  const transactions = data?.pages.flat() || [];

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

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/profile')}
              className="shrink-0 h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <span className="text-base font-semibold text-foreground">Transactions</span>
          </div>
          
          {/* Filter Dropdown */}
          <Select value={filterType} onValueChange={(v) => setFilterType(v as "all" | "credit" | "debit")}>
            <SelectTrigger className="w-32">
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
      
      <main className="container mx-auto px-4 py-4 max-w-2xl">

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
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
            <div className="space-y-2">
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
                        {transaction.type === 'CREDIT' ? '+' : '-'}R{Math.abs(transaction.amount / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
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
      </main>
    </div>
  );
};

export default Transactions;
