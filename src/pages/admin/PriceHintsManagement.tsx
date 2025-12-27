import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminPriceHints, useUpdatePriceHint } from '@/hooks/useAdminCatalog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RefreshCw, Pencil } from 'lucide-react';

const PriceHintsManagement = () => {
  const [editingHint, setEditingHint] = useState<any>(null);
  const [formData, setFormData] = useState({
    basis: '',
    hourly_min: 0,
    hourly_max: 0,
    fixed_min: 0,
    fixed_max: 0,
    callout_min: 0,
    callout_max: 0,
    notes: '',
  });

  const { data: priceHints, isLoading, refetch } = useAdminPriceHints();
  const updatePriceHint = useUpdatePriceHint();

  const openEditForm = (hint: any) => {
    setEditingHint(hint);
    setFormData({
      basis: hint.basis,
      hourly_min: hint.hourly_min || 0,
      hourly_max: hint.hourly_max || 0,
      fixed_min: hint.fixed_min || 0,
      fixed_max: hint.fixed_max || 0,
      callout_min: hint.callout_min || 0,
      callout_max: hint.callout_max || 0,
      notes: hint.notes || '',
    });
  };

  const handleSubmit = () => {
    if (editingHint) {
      updatePriceHint.mutate({ id: editingHint.id, updates: formData }, {
        onSuccess: () => setEditingHint(null),
      });
    }
  };

  const columns = [
    {
      key: 'subcategory',
      header: 'Subcategory',
      render: (hint: any) => (
        <div>
          <p className="font-medium">{hint.subcategory?.name}</p>
          <p className="text-xs text-muted-foreground">{hint.subcategory_slug}</p>
        </div>
      ),
    },
    {
      key: 'basis',
      header: 'Basis',
      render: (hint: any) => (
        <Badge variant="outline">{hint.basis}</Badge>
      ),
    },
    {
      key: 'hourly',
      header: 'Hourly Range',
      render: (hint: any) => (
        hint.hourly_min || hint.hourly_max ? (
          <span className="text-sm">R{hint.hourly_min} - R{hint.hourly_max}</span>
        ) : <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'fixed',
      header: 'Fixed Range',
      render: (hint: any) => (
        hint.fixed_min || hint.fixed_max ? (
          <span className="text-sm">R{hint.fixed_min} - R{hint.fixed_max}</span>
        ) : <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'callout',
      header: 'Callout Range',
      render: (hint: any) => (
        hint.callout_min || hint.callout_max ? (
          <span className="text-sm">R{hint.callout_min} - R{hint.callout_max}</span>
        ) : <span className="text-muted-foreground">—</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (hint: any) => (
        <Button size="sm" variant="ghost" onClick={() => openEditForm(hint)}>
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Price Hints</h1>
            <p className="text-muted-foreground">Configure pricing guidance for services</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <AdminDataTable
          columns={columns}
          data={priceHints || []}
          isLoading={isLoading}
        />

        <Dialog open={!!editingHint} onOpenChange={() => setEditingHint(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Price Hint</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
              <div>
                <Label>Subcategory</Label>
                <p className="text-sm font-medium">{editingHint?.subcategory?.name}</p>
              </div>
              <div>
                <Label>Basis</Label>
                <Input
                  value={formData.basis}
                  onChange={(e) => setFormData({ ...formData, basis: e.target.value })}
                  className="mt-1"
                  placeholder="hourly, fixed, per_unit"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Hourly Min (R)</Label>
                  <Input
                    type="number"
                    value={formData.hourly_min}
                    onChange={(e) => setFormData({ ...formData, hourly_min: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Hourly Max (R)</Label>
                  <Input
                    type="number"
                    value={formData.hourly_max}
                    onChange={(e) => setFormData({ ...formData, hourly_max: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Fixed Min (R)</Label>
                  <Input
                    type="number"
                    value={formData.fixed_min}
                    onChange={(e) => setFormData({ ...formData, fixed_min: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Fixed Max (R)</Label>
                  <Input
                    type="number"
                    value={formData.fixed_max}
                    onChange={(e) => setFormData({ ...formData, fixed_max: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Callout Min (R)</Label>
                  <Input
                    type="number"
                    value={formData.callout_min}
                    onChange={(e) => setFormData({ ...formData, callout_min: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Callout Max (R)</Label>
                  <Input
                    type="number"
                    value={formData.callout_max}
                    onChange={(e) => setFormData({ ...formData, callout_max: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingHint(null)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={updatePriceHint.isPending}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default PriceHintsManagement;
