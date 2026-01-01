import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable, Column } from '@/components/admin/AdminDataTable';
import { useAdminUsers, AdminUser, useSuspendUser, useUnsuspendUser } from '@/hooks/useAdminUsers';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import { MoreHorizontal, Ban, CheckCircle, User, Shield, Briefcase, Eye, RefreshCw, MapPin, Phone, Star, Calendar, AlertTriangle } from 'lucide-react';

const UsersManagement = () => {
  const [roleFilter, setRoleFilter] = useState<'all' | 'client' | 'tasker' | 'admin'>('all');
  const [kycFilter, setKycFilter] = useState<'all' | 'unverified' | 'pending' | 'verified'>('all');
  const [suspendedFilter, setSuspendedFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [suspendDialog, setSuspendDialog] = useState<{ open: boolean; user: AdminUser | null }>({
    open: false,
    user: null,
  });
  const [profileDialog, setProfileDialog] = useState<{ open: boolean; user: AdminUser | null }>({
    open: false,
    user: null,
  });
  const [suspendDays, setSuspendDays] = useState('30');

  const { data: users, isLoading, refetch } = useAdminUsers({
    role: roleFilter === 'all' ? undefined : roleFilter,
    kycStatus: kycFilter === 'all' ? undefined : kycFilter,
    suspended: suspendedFilter === 'all' ? 'all' : suspendedFilter === 'yes',
  });

  const suspendUser = useSuspendUser();
  const unsuspendUser = useUnsuspendUser();

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-purple-500/10 text-purple-500 border-purple-500/20"><Shield className="w-3 h-3 mr-1" />Admin</Badge>;
      case 'tasker':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20"><Briefcase className="w-3 h-3 mr-1" />Tasker</Badge>;
      default:
        return <Badge variant="secondary"><User className="w-3 h-3 mr-1" />Client</Badge>;
    }
  };

  const getKycBadge = (status: string | null) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">Pending</Badge>;
      default:
        return <Badge variant="outline">Unverified</Badge>;
    }
  };

  const columns: Column<AdminUser>[] = [
    {
      key: 'user',
      header: 'User',
      render: (user) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={user.avatar_url || undefined} />
            <AvatarFallback>
              {user.first_name?.[0]}{user.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">
              {user.first_name} {user.last_name}
            </p>
            <p className="text-xs text-muted-foreground">{user.location || 'No location'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (user) => getRoleBadge(user.role),
      sortable: true,
    },
    {
      key: 'kyc_status',
      header: 'KYC',
      render: (user) => getKycBadge(user.kyc_status),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (user) => (
        <span>{user.rating ? `${user.rating.toFixed(1)} ⭐` : '-'}</span>
      ),
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status',
      render: (user) => {
        if (user.suspended_until && new Date(user.suspended_until) > new Date()) {
          return (
            <Badge variant="destructive">
              Suspended until {format(new Date(user.suspended_until), 'PP')}
            </Badge>
          );
        }
        return <Badge className="bg-green-500/10 text-green-500">Active</Badge>;
      },
    },
    {
      key: 'created_at',
      header: 'Joined',
      render: (user) => format(new Date(user.created_at), 'PP'),
      sortable: true,
    },
    {
      key: 'actions',
      header: '',
      render: (user) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setProfileDialog({ open: true, user })}>
              <Eye className="h-4 w-4 mr-2" />
              View Profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {user.suspended_until && new Date(user.suspended_until) > new Date() ? (
              <DropdownMenuItem onClick={() => unsuspendUser.mutate(user.user_id)}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Unsuspend User
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={() => setSuspendDialog({ open: true, user })}
                className="text-destructive"
              >
                <Ban className="h-4 w-4 mr-2" />
                Suspend User
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const handleSuspend = () => {
    if (suspendDialog.user) {
      suspendUser.mutate({
        userId: suspendDialog.user.user_id,
        days: parseInt(suspendDays),
      });
      setSuspendDialog({ open: false, user: null });
    }
  };

  const selectedUser = profileDialog.user;
  const isSuspended = selectedUser?.suspended_until && new Date(selectedUser.suspended_until) > new Date();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Users Management</h1>
            <p className="text-muted-foreground">
              View and manage all platform users
            </p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Select value={roleFilter} onValueChange={(v: any) => setRoleFilter(v)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="client">Clients</SelectItem>
              <SelectItem value="tasker">Taskers</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
            </SelectContent>
          </Select>

          <Select value={kycFilter} onValueChange={(v: any) => setKycFilter(v)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="KYC Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All KYC</SelectItem>
              <SelectItem value="unverified">Unverified</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
            </SelectContent>
          </Select>

          <Select value={suspendedFilter} onValueChange={(v: any) => setSuspendedFilter(v)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="no">Active</SelectItem>
              <SelectItem value="yes">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Data Table */}
        <AdminDataTable
          data={users || []}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search users..."
          searchKeys={['first_name', 'last_name', 'location'] as any}
          showExport
        />

        {/* Profile View Dialog */}
        <Dialog open={profileDialog.open} onOpenChange={(open) => setProfileDialog({ open, user: open ? profileDialog.user : null })}>
          <DialogContent className="max-w-2xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>User Profile</DialogTitle>
              <DialogDescription>
                Detailed profile information
              </DialogDescription>
            </DialogHeader>
            {selectedUser && (
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="space-y-6">
                  {/* Header with Avatar */}
                  <div className="flex items-start gap-4">
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={selectedUser.avatar_url || undefined} />
                      <AvatarFallback className="text-2xl">
                        {selectedUser.first_name?.[0]}{selectedUser.last_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-2">
                      <h3 className="text-xl font-semibold">
                        {selectedUser.first_name} {selectedUser.last_name}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {getRoleBadge(selectedUser.role)}
                        {getKycBadge(selectedUser.kyc_status)}
                        {isSuspended ? (
                          <Badge variant="destructive">Suspended</Badge>
                        ) : (
                          <Badge className="bg-green-500/10 text-green-500">Active</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* User Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <User className="h-4 w-4" />
                          User ID
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs font-mono text-muted-foreground break-all">{selectedUser.user_id}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Location
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">{selectedUser.location || 'Not specified'}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          Phone
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">{selectedUser.phone || 'Not specified'}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Star className="h-4 w-4" />
                          Rating
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">
                          {selectedUser.rating ? `${selectedUser.rating.toFixed(1)} ⭐` : 'No rating'}
                          {selectedUser.total_reviews ? ` (${selectedUser.total_reviews} reviews)` : ''}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Joined
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">{format(new Date(selectedUser.created_at), 'PPP')}</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Bio Section */}
                  {selectedUser.bio && (
                    <>
                      <Separator />
                      <div>
                        <h4 className="text-sm font-medium mb-2">Bio</h4>
                        <p className="text-sm text-muted-foreground">{selectedUser.bio}</p>
                      </div>
                    </>
                  )}

                  {/* Suspension Info */}
                  {isSuspended && (
                    <>
                      <Separator />
                      <Card className="border-destructive/50 bg-destructive/5">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-medium flex items-center gap-2 text-destructive">
                            <AlertTriangle className="h-4 w-4" />
                            Suspension Details
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm">
                            Suspended until: {format(new Date(selectedUser.suspended_until!), 'PPP')}
                          </p>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </div>
              </ScrollArea>
            )}
            <DialogFooter className="flex gap-2">
              {selectedUser && (
                <>
                  {isSuspended ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        unsuspendUser.mutate(selectedUser.user_id);
                        setProfileDialog({ open: false, user: null });
                      }}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Unsuspend
                    </Button>
                  ) : (
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setProfileDialog({ open: false, user: null });
                        setSuspendDialog({ open: true, user: selectedUser });
                      }}
                    >
                      <Ban className="h-4 w-4 mr-2" />
                      Suspend
                    </Button>
                  )}
                </>
              )}
              <Button variant="outline" onClick={() => setProfileDialog({ open: false, user: null })}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Suspend Dialog */}
        <Dialog open={suspendDialog.open} onOpenChange={(open) => setSuspendDialog({ open, user: suspendDialog.user })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Suspend User</DialogTitle>
              <DialogDescription>
                Suspend {suspendDialog.user?.first_name} {suspendDialog.user?.last_name} from the platform.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Suspension Duration (days)</Label>
                <Input
                  type="number"
                  value={suspendDays}
                  onChange={(e) => setSuspendDays(e.target.value)}
                  min="1"
                  max="365"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSuspendDialog({ open: false, user: null })}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleSuspend}>
                Suspend User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default UsersManagement;
