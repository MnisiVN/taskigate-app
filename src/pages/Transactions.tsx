import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownLeft, ArrowUpRight, Loader2, ArrowLeft, Search } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { tradeSafeClient } from "@/lib/tradeSafeClient";
import { useEffect, useRef, useState, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

const Transactions = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [tokenId, setTokenId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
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
      
      const transactions = await tradeSafeClient.getStatement(tokenId, 20, pageParam);
      return transactions;
    },
    getNextPageParam: (lastPage, allPages) => {
      // If we got a full page (20 items), there might be more
      if (lastPage.length === 20) {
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

  // Filter and search transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      // Filter by type
      if (filterType === "credit" && transaction.type !== "CREDIT") return false;
      if (filterType === "debit" && transaction.type !== "DEBIT") return false;
      
      // Filter by search term
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const descriptionMatch = transaction.description?.toLowerCase().includes(searchLower);
        const referenceMatch = transaction.reference?.toLowerCase().includes(searchLower);
        const amountMatch = (transaction.amount / 100).toString().includes(searchLower);
        
        return descriptionMatch || referenceMatch || amountMatch;
      }
      
      return true;
    });
  }, [transactions, filterType, searchTerm]);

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
        <div className="flex items-center gap-2 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/profile')}
            className="shrink-0 h-9 w-9"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="text-base font-normal text-foreground">Transactions</span>
        </div>
      </div>
      
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Search and Filters */}
        <div className="space-y-4 mb-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {/* Filter Tabs */}
          <Tabs value={filterType} onValueChange={(v) => setFilterType(v as "all" | "credit" | "debit")}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="credit">Credits</TabsTrigger>
              <TabsTrigger value="debit">Debits</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {isLoading ? (
          <Card className="divide-y">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p-4 flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-12" />
                </div>
              </div>
            ))}
          </Card>
        ) : isError ? (
          <Card className="p-12 text-center">
            <p className="text-destructive">Failed to load transactions</p>
          </Card>
        ) : filteredTransactions && filteredTransactions.length > 0 ? (
          <>
            <Card className="divide-y">
              {filteredTransactions.map((transaction) => (
                <div key={transaction.id} className="p-4 flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-accent/50 flex items-center justify-center shrink-0">
                    {getTransactionIcon(transaction.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-foreground">
                        {getTransactionLabel(transaction.type, transaction.description)}
                      </p>
                      <Badge 
                        variant={transaction.type === 'CREDIT' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {transaction.type === 'CREDIT' ? 'Credit' : 'Debit'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(transaction.date), 'MMM d, yyyy • h:mm a')}
                    </p>
                    {transaction.status && (
                      <p className="text-xs text-muted-foreground capitalize">
                        {transaction.status.toLowerCase()}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${
                      transaction.type === 'CREDIT'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      {transaction.type === 'CREDIT' ? '+' : '-'}
                      R {Math.abs(transaction.amount / 100).toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ))}
            </Card>
            
            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-4 text-center">
              {isFetchingNextPage ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
              ) : hasNextPage ? (
                <p className="text-sm text-muted-foreground">Scroll for more</p>
              ) : (
                <p className="text-sm text-muted-foreground">No more transactions</p>
              )}
            </div>
          </>
        ) : (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">
              {searchTerm || filterType !== "all" 
                ? "No transactions found matching your filters"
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
