import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import { 
  useAdminTaskTemplates, 
  useCreateTaskTemplate, 
  useUpdateTaskTemplate, 
  useDeleteTaskTemplate 
} from '@/hooks/useAdminTasks';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const TaskTemplatesManagement = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    slug: '',
    subcategory_slug: '',
    icon_name: 'Wrench',
    min_budget: 0,
    max_budget: 0,
    is_active: true,
    sort_order: 0,
  });

  const { data: templates, isLoading, refetch } = useAdminTaskTemplates();
  const createTemplate = useCreateTaskTemplate();
  const updateTemplate = useUpdateTaskTemplate();
  const deleteTemplate = useDeleteTaskTemplate();

  const openCreateForm = () => {
    setEditingTemplate(null);
    setFormData({
      title: '',
      description: '',
      slug: '',
      subcategory_slug: '',
      icon_name: 'Wrench',
      min_budget: 0,
      max_budget: 0,
      is_active: true,
      sort_order: 0,
    });
    setShowForm(true);
  };

  const openEditForm = (template: any) => {
    setEditingTemplate(template);
    setFormData({
      title: template.title,
      description: template.description,
      slug: template.slug,
      subcategory_slug: template.subcategory_slug,
      icon_name: template.icon_name,
      min_budget: template.min_budget,
      max_budget: template.max_budget,
      is_active: template.is_active,
      sort_order: template.sort_order,
    });
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (editingTemplate) {
      updateTemplate.mutate({ id: editingTemplate.id, updates: formData }, {
        onSuccess: () => setShowForm(false),
      });
    } else {
      createTemplate.mutate(formData, {
        onSuccess: () => setShowForm(false),
      });
    }
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteTemplate.mutate(deleteId, {
        onSuccess: () => setDeleteId(null),
      });
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Template',
      render: (template: any) => (
        <div>
          <p className="font-medium">{template.title}</p>
          <p className="text-xs text-muted-foreground">{template.slug}</p>
        </div>
      ),
    },
    {
      key: 'subcategory_slug',
      header: 'Subcategory',
      render: (template: any) => (
        <Badge variant="outline">{template.subcategory_slug}</Badge>
      ),
    },
    {
      key: 'budget',
      header: 'Budget Range',
      render: (template: any) => (
        <span className="text-sm">
          R{template.min_budget} - R{template.max_budget}
        </span>
      ),
    },
    {
      key: 'sort_order',
      header: 'Order',
      render: (template: any) => (
        <span className="text-sm">{template.sort_order}</span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (template: any) => (
        <Badge className={template.is_active ? 'bg-green-500/20 text-green-500' : 'bg-muted text-muted-foreground'}>
          {template.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (template: any) => (
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => openEditForm(template)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleteId(template.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Task Templates</h1>
            <p className="text-muted-foreground">Manage quick-post templates</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={openCreateForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Template
            </Button>
          </div>
        </div>

        <AdminDataTable
          columns={columns}
          data={templates || []}
          isLoading={isLoading}
        />

        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create Template'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
              <div>
                <Label>Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Slug</Label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="mt-1"
                  placeholder="e.g., geyser-repair"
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
                <Label>Subcategory Slug</Label>
                <Input
                  value={formData.subcategory_slug}
                  onChange={(e) => setFormData({ ...formData, subcategory_slug: e.target.value })}
                  className="mt-1"
                  placeholder="e.g., plumbing-water"
                />
              </div>
              <div>
                <Label>Icon Name</Label>
                <Input
                  value={formData.icon_name}
                  onChange={(e) => setFormData({ ...formData, icon_name: e.target.value })}
                  className="mt-1"
                  placeholder="Lucide icon name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Min Budget (R)</Label>
                  <Input
                    type="number"
                    value={formData.min_budget}
                    onChange={(e) => setFormData({ ...formData, min_budget: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Max Budget (R)</Label>
                  <Input
                    type="number"
                    value={formData.max_budget}
                    onChange={(e) => setFormData({ ...formData, max_budget: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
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
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button 
                onClick={handleSubmit} 
                disabled={createTemplate.isPending || updateTemplate.isPending}
              >
                {editingTemplate ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Template?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the template.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default TaskTemplatesManagement;
