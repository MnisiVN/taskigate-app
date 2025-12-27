import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminSubcategories, useUpdateSubcategory, useAdminCategories } from '@/hooks/useAdminCatalog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, Pencil, Shield } from 'lucide-react';

const SubcategoriesManagement = () => {
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>();
  const [editingSubcategory, setEditingSubcategory] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    category_id: 0,
    is_active: true,
    regulated: false,
  });

  const { data: categories } = useAdminCategories();
  const { data: subcategories, isLoading, refetch } = useAdminSubcategories(categoryFilter);
  const updateSubcategory = useUpdateSubcategory();

  const openEditForm = (subcategory: any) => {
    setEditingSubcategory(subcategory);
    setFormData({
      name: subcategory.name,
      slug: subcategory.slug,
      description: subcategory.description || '',
      category_id: subcategory.category_id,
      is_active: subcategory.is_active,
      regulated: subcategory.regulated,
    });
  };

  const handleSubmit = () => {
    if (editingSubcategory) {
      updateSubcategory.mutate({ id: editingSubcategory.id, updates: formData }, {
        onSuccess: () => setEditingSubcategory(null),
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Subcategory',
      render: (sub: any) => (
        <div>
          <p className="font-medium">{sub.name}</p>
          <p className="text-xs text-muted-foreground">{sub.slug}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (sub: any) => (
        <Badge variant="outline">{sub.category?.name}</Badge>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (sub: any) => (
        <p className="text-sm text-muted-foreground max-w-xs truncate">
          {sub.description || '—'}
        </p>
      ),
    },
    {
      key: 'regulated',
      header: 'Regulated',
      render: (sub: any) => (
        sub.regulated ? (
          <Badge className="bg-orange-500/20 text-orange-500">
            <Shield className="h-3 w-3 mr-1" /> Yes
          </Badge>
        ) : (
          <span className="text-muted-foreground">No</span>
        )
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (sub: any) => (
        <Badge className={sub.is_active ? 'bg-green-500/20 text-green-500' : 'bg-muted text-muted-foreground'}>
          {sub.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (sub: any) => (
        <Button size="sm" variant="ghost" onClick={() => openEditForm(sub)}>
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
            <h1 className="text-3xl font-bold">Subcategories Management</h1>
            <p className="text-muted-foreground">Manage service subcategories</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="flex gap-4">
          <Select 
            value={categoryFilter?.toString() || 'all'} 
            onValueChange={(v) => setCategoryFilter(v === 'all' ? undefined : Number(v))}
          >
            <SelectTrigger className="w-[250px]">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <AdminDataTable
          columns={columns}
          data={subcategories || []}
          isLoading={isLoading}
        />

        <Dialog open={!!editingSubcategory} onOpenChange={() => setEditingSubcategory(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Subcategory</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Slug</Label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select 
                  value={formData.category_id.toString()} 
                  onValueChange={(v) => setFormData({ ...formData, category_id: Number(v) })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label>Active</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.regulated}
                    onCheckedChange={(checked) => setFormData({ ...formData, regulated: checked })}
                  />
                  <Label>Regulated</Label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingSubcategory(null)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={updateSubcategory.isPending}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default SubcategoriesManagement;
