import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { useAdminCategories, useUpdateCategory } from '@/hooks/useAdminCatalog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { RefreshCw, Pencil, Image } from 'lucide-react';
import { LazyImage } from '@/components/ui/lazy-image';

const CategoriesManagement = () => {
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    icon: '',
    image_url: '',
    is_active: true,
    sort_order: 0,
  });

  const { data: categories, isLoading, refetch } = useAdminCategories();
  const updateCategory = useUpdateCategory();

  const openEditForm = (category: any) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      icon: category.icon,
      image_url: category.image_url || '',
      is_active: category.is_active,
      sort_order: category.sort_order,
    });
  };

  const handleSubmit = () => {
    if (editingCategory) {
      updateCategory.mutate({ id: editingCategory.id, updates: formData }, {
        onSuccess: () => setEditingCategory(null),
      });
    }
  };

  const columns = [
    {
      key: 'image',
      header: 'Image',
      render: (category: any) => (
        category.image_url ? (
          <LazyImage 
            src={category.image_url} 
            alt={category.name} 
            className="h-10 w-10 rounded-lg object-cover"
          />
        ) : (
          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
            <Image className="h-5 w-5 text-muted-foreground" />
          </div>
        )
      ),
    },
    {
      key: 'name',
      header: 'Category',
      render: (category: any) => (
        <div>
          <p className="font-medium">{category.name}</p>
          <p className="text-xs text-muted-foreground">{category.slug}</p>
        </div>
      ),
    },
    {
      key: 'icon',
      header: 'Icon',
      render: (category: any) => (
        <code className="bg-muted px-2 py-1 rounded text-sm">{category.icon}</code>
      ),
    },
    {
      key: 'sort_order',
      header: 'Order',
      render: (category: any) => (
        <span className="text-sm">{category.sort_order}</span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (category: any) => (
        <Badge className={category.is_active ? 'bg-green-500/20 text-green-500' : 'bg-muted text-muted-foreground'}>
          {category.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (category: any) => (
        <Button size="sm" variant="ghost" onClick={() => openEditForm(category)}>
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
            <h1 className="text-3xl font-bold">Categories Management</h1>
            <p className="text-muted-foreground">Manage service categories</p>
          </div>
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <AdminDataTable
          columns={columns}
          data={categories || []}
          isLoading={isLoading}
        />

        <Dialog open={!!editingCategory} onOpenChange={() => setEditingCategory(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Category</DialogTitle>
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
                <Label>Icon (Lucide name)</Label>
                <Input
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Image URL</Label>
                <Input
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="mt-1"
                  placeholder="https://..."
                />
              </div>
              <div>
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
                  className="mt-1"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label>Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingCategory(null)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={updateCategory.isPending}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default CategoriesManagement;
