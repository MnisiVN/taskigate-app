import { useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck, Pencil, Paperclip, Settings, Wallet, LineChart,
  Briefcase, MessageSquare, Banknote, Megaphone, Gift, HelpCircle,
  Shield, LogOut, ClipboardList, UserCheck
} from "lucide-react";

type UserRole = "tasker" | "client";

export default function Profile() {
  const [role, setRole] = useState<UserRole>("tasker");

  return (
    <div className="min-h-screen pb-20 relative bg-background">
      {/* Top Header */}
      <div className={`px-3 py-4 pb-3 ${
        role === "tasker" 
          ? "bg-gradient-to-br from-secondary via-success to-accent" 
          : "bg-gradient-to-br from-secondary via-accent to-success"
      } border-b border-border flex flex-col gap-3 relative`}>
        {/* Role Switcher */}
        <div className="absolute top-3 right-3 border border-border bg-card rounded-full flex gap-1.5 p-1">
          <button
            onClick={() => setRole("tasker")}
            className={`text-[11px] px-2 py-1 rounded-full transition-colors ${
              role === "tasker" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground"
            }`}
          >
            Tasker
          </button>
          <button
            onClick={() => setRole("client")}
            className={`text-[11px] px-2 py-1 rounded-full transition-colors ${
              role === "client" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground"
            }`}
          >
            Client
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div className={`w-[84px] h-[84px] rounded-full p-0.5 border-2 ${
            role === "tasker" ? "border-success" : "border-accent"
          } bg-card`}>
            <Avatar className="w-full h-full">
              <AvatarImage src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop" />
            </Avatar>
          </div>

          <div className="text-base font-semibold text-primary-foreground">Ntsako M.</div>
          <div className="text-xs text-primary-foreground opacity-95">
            {role === "tasker" ? "Verified Tasker • Lion Tier 🦁" : "Client • Member since 2024"}
          </div>

          <div className="flex gap-2">
            <Badge className="bg-success text-success-foreground border-transparent flex items-center gap-1.5 text-[11px] px-2 py-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified</span>
            </Badge>
          </div>

          <div className="flex gap-2 flex-wrap justify-center mt-1">
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Pencil className="w-[18px] h-[18px]" />
              <span>Edit Profile</span>
            </button>
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Paperclip className="w-[18px] h-[18px]" />
              <span>KYC Docs</span>
            </button>
            <button className="px-2.5 py-2 rounded-lg border border-border bg-card text-xs font-medium flex items-center gap-1.5 active:scale-95 transition-transform">
              <Settings className="w-[18px] h-[18px]" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="p-3 pt-3">
        <div className="grid grid-cols-2 gap-2">
          {role === "tasker" ? (
            <>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Earnings (MTD)</div>
                <div className="text-base font-bold">R4,320</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Rating</div>
                <div className="text-base font-bold">4.8 ★</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Tier Progress</div>
                <div className="text-base font-bold">Meerkat → 85%</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Tasks Completed</div>
                <div className="text-base font-bold">26</div>
              </div>
            </>
          ) : (
            <>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Total Spent</div>
                <div className="text-base font-bold">R5,200</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Reviews Given</div>
                <div className="text-base font-bold">18</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Tasks Posted</div>
                <div className="text-base font-bold">34</div>
              </div>
              <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex flex-col gap-1.5">
                <div className="text-xs text-muted-foreground">Active Escrows</div>
                <div className="text-base font-bold">2</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Wallet Card */}
      <div className="mx-3 mb-2 border border-border rounded-2xl bg-gradient-to-br from-accent to-secondary p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold text-primary-foreground">Wallet Balance</div>
          <div className="text-xl font-bold text-primary-foreground">R1,250</div>
        </div>
        <div className="text-xs text-primary-foreground opacity-90">
          {role === "tasker" ? "Withdraw anytime via TradeSafe." : "Fund and release via TradeSafe Escrow."}
        </div>
        <div className="flex gap-2 mt-1">
          <button className="flex-1 px-3 py-2.5 rounded-lg border border-primary bg-primary text-primary-foreground text-[13px] font-medium flex items-center justify-center gap-2 active:scale-95 transition-transform">
            <Wallet className="w-[18px] h-[18px]" />
            <span>{role === "tasker" ? "Withdraw Funds" : "Add Funds"}</span>
          </button>
          <button className="flex-1 px-3 py-2.5 rounded-lg border border-border bg-transparent text-foreground text-[13px] font-medium flex items-center justify-center gap-2 active:scale-95 transition-transform">
            <LineChart className="w-[18px] h-[18px]" />
            <span>View Ledger</span>
          </button>
        </div>
        <div className="flex gap-2 items-center mt-1">
          <Badge variant="outline" className="text-[11px] px-2 py-1 bg-card">Visa</Badge>
          <Badge variant="outline" className="text-[11px] px-2 py-1 bg-card">EFT</Badge>
          <Badge variant="outline" className="text-[11px] px-2 py-1 bg-card">Instant EFT</Badge>
        </div>
      </div>

      {/* Tier Progress Banner (Tasker only) */}
      {role === "tasker" && (
        <div className="mx-3 mb-2 border border-border rounded-2xl bg-gradient-to-br from-secondary to-success p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-primary-foreground">
              You're 85% toward Leopard Tier 🐆
            </div>
            <button className="text-xs font-semibold text-primary-foreground border border-primary-foreground/50 px-2 py-1.5 rounded-full active:scale-95 transition-transform">
              View Tier Benefits →
            </button>
          </div>
          <div className="h-2 bg-card border border-border rounded-full overflow-hidden flex items-center">
            <div className="h-full w-[85%] bg-gradient-to-r from-success to-accent" />
          </div>
          <div className="flex justify-between mt-1.5">
            <div className="text-[10px] text-primary-foreground">Warthog</div>
            <div className="text-[10px] text-primary-foreground">Meerkat</div>
            <div className="text-[10px] text-primary-foreground">Leopard</div>
            <div className="text-[10px] text-primary-foreground">Elephant</div>
            <div className="text-[10px] text-primary-foreground">Lion</div>
          </div>
        </div>
      )}

      {/* Performance/Engagement Overview */}
      <div className="mx-3 mb-2 border border-border rounded-2xl bg-card p-3 flex flex-col gap-2.5">
        <div className="text-sm font-semibold">
          {role === "tasker" ? "Performance Overview" : "Engagement Overview"}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {role === "tasker" ? (
            <>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Response Rate</div>
                <div className="text-base font-bold">95%</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Win Rate</div>
                <div className="text-base font-bold">72%</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Avg. Completion</div>
                <div className="text-base font-bold">2.1 days</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Repeat Clients</div>
                <div className="text-base font-bold">9%</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
            </>
          ) : (
            <>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Tasks Reviewed</div>
                <div className="text-base font-bold">18</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Escrows Opened</div>
                <div className="text-base font-bold">12</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Rehired Taskers</div>
                <div className="text-base font-bold">6</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
              <div className="border border-border rounded-lg bg-input p-2.5 flex flex-col gap-1">
                <div className="text-xs text-muted-foreground">Avg. Rating Given</div>
                <div className="text-base font-bold">4.9</div>
                <div className="h-6 rounded-md bg-gradient-to-r from-secondary to-muted" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Action Tiles */}
      <div className="p-1 px-3 pb-2 grid grid-cols-2 gap-2">
        {role === "tasker" ? (
          <>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Briefcase className="w-5 h-5" />
              <div className="text-[13px] font-semibold">My Bids / My Tasks</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <MessageSquare className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Messages</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Banknote className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Escrows & Payments</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Paperclip className="w-5 h-5" />
              <div className="text-[13px] font-semibold">KYC Documents</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Megaphone className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Reviews & Feedback</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Settings className="w-5 h-5" />
              <div className="text-[13px] font-semibold">App Settings</div>
            </button>
          </>
        ) : (
          <>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <ClipboardList className="w-5 h-5" />
              <div className="text-[13px] font-semibold">My Tasks</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <MessageSquare className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Messages</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Banknote className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Escrows & Payments</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <UserCheck className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Preferred Taskers</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Megaphone className="w-5 h-5" />
              <div className="text-[13px] font-semibold">Reviews & Feedback</div>
            </button>
            <button className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-3 flex items-center gap-2.5 active:scale-95 transition-transform">
              <Settings className="w-5 h-5" />
              <div className="text-[13px] font-semibold">App Settings</div>
            </button>
          </>
        )}
      </div>

      {/* Reviews / Recently Hired */}
      <div className="px-3 py-2 flex items-center justify-between">
        <div className="text-[15px] font-semibold">
          {role === "tasker" ? "Recent Reviews 🌟" : "Recently Hired"}
        </div>
        <button className="text-[13px] text-muted-foreground">See all</button>
      </div>

      <div className="px-3 pb-2 flex gap-2.5 overflow-x-auto scrollbar-hide">
        {role === "tasker" ? (
          <>
            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Lerato P.</div>
                  <div className="text-xs text-primary-foreground">★★★★★</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Reliable and professional!</div>
              <div className="text-[11px] text-primary-foreground opacity-90">2 days ago</div>
            </div>

            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Zinhle D.</div>
                  <div className="text-xs text-primary-foreground">★★★★★</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Great communication and quality work.</div>
              <div className="text-[11px] text-primary-foreground opacity-90">5 days ago</div>
            </div>

            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Thandi P.</div>
                  <div className="text-xs text-primary-foreground">★★★★☆</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Job done well and on time.</div>
              <div className="text-[11px] text-primary-foreground opacity-90">1 week ago</div>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Lerato P. • Electrician</div>
                  <div className="text-xs text-primary-foreground">★★★★★</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Fixed DB board neatly.</div>
              <div className="text-[11px] text-primary-foreground opacity-90">2 days ago</div>
            </div>

            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Zinhle D. • Cleaner</div>
                  <div className="text-xs text-primary-foreground">★★★★★</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Sparkling results, on time.</div>
              <div className="text-[11px] text-primary-foreground opacity-90">5 days ago</div>
            </div>

            <div className="min-w-[220px] border border-border rounded-2xl bg-gradient-to-br from-success to-secondary p-2.5 flex flex-col gap-2 active:scale-95 transition-transform cursor-pointer">
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8 border border-border">
                  <AvatarImage src="https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=100&h=100&fit=crop" />
                </Avatar>
                <div className="flex flex-col gap-0.5">
                  <div className="text-xs font-semibold text-primary-foreground">Thandi P. • Painter</div>
                  <div className="text-xs text-primary-foreground">★★★★☆</div>
                </div>
              </div>
              <div className="text-xs text-primary-foreground">Great prep and finish.</div>
              <div className="text-[11px] text-primary-foreground opacity-90">1 week ago</div>
            </div>
          </>
        )}
      </div>

      {/* Promos & Support */}
      <div className="px-3 pb-2 flex flex-col gap-2">
        <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-2.5 flex items-center justify-between gap-2.5 active:scale-95 transition-transform cursor-pointer">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            <div className="flex flex-col gap-0.5">
              <div className="text-[13px] font-semibold">Secure payments via TradeSafe Escrow</div>
              <div className="text-xs text-muted-foreground">
                {role === "tasker" ? "Protected until task completion" : "Fund upfront, release on completion"}
              </div>
            </div>
          </div>
          <div className="text-xs font-semibold border border-border px-2 py-1.5 rounded-full bg-card whitespace-nowrap">
            Learn More →
          </div>
        </div>

        <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-2.5 flex items-center justify-between gap-2.5 active:scale-95 transition-transform cursor-pointer">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5" />
            <div className="flex flex-col gap-0.5">
              <div className="text-[13px] font-semibold">Refer a friend — Earn R50</div>
              <div className="text-xs text-muted-foreground">Share your code and get rewards</div>
            </div>
          </div>
          <div className="text-xs font-semibold border border-border px-2 py-1.5 rounded-full bg-card whitespace-nowrap">
            Invite →
          </div>
        </div>

        <div className="border border-border rounded-2xl bg-gradient-to-br from-secondary to-muted p-2.5 flex items-center justify-between gap-2.5 active:scale-95 transition-transform cursor-pointer">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            <div className="flex flex-col gap-0.5">
              <div className="text-[13px] font-semibold">Need help? Visit Support Center</div>
              <div className="text-xs text-muted-foreground">FAQs, tickets, and guides</div>
            </div>
          </div>
          <div className="text-xs font-semibold border border-border px-2 py-1.5 rounded-full bg-card whitespace-nowrap">
            Open →
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mx-3 mb-3 border-t border-border pt-2 flex flex-col gap-2">
        <button className="text-[13px] text-muted-foreground text-left">Privacy Policy</button>
        <button className="text-[13px] text-muted-foreground text-left">Terms & Conditions</button>
        <button className="mt-1 px-3 py-2.5 rounded-lg border border-destructive text-destructive-foreground bg-transparent text-[13px] font-semibold flex items-center justify-center gap-2 active:scale-95 transition-transform">
          <LogOut className="w-[18px] h-[18px]" />
          <span>Logout</span>
        </button>
      </div>

      <BottomNav />
    </div>
  );
}
