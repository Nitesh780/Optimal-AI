/**
 * Admin Tools Management Page
 * CRUD operations for tools
 */

'use client';

import { useState } from 'react';
import { useTools, useCreateTool, useUpdateTool, useDeleteTool } from '@/hooks/useTools';
import Link from 'next/link';
import type { Tool } from '@/types/tool';
import { showToast } from '@/lib/toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const toolSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
  tagline: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  website_url: z.string().url('Must be a valid URL'),
  pricing: z.object({
    model: z.enum(['free', 'freemium', 'paid', 'enterprise']),
    starting_price: z.any(),
  }),
  categories: z.string().min(1, 'At least one category is required'),
  learning_curve: z.enum(['low', 'medium', 'high']),
});

type ToolFormData = z.infer<typeof toolSchema>;

export default function AdminToolsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<Tool | null>(null);

  const { data: response, isLoading, refetch } = useTools({ 
    page, 
    limit: 10,
    category: category || undefined,
  });
  
  const deleteMutation = useDeleteTool();
  const createMutation = useCreateTool();
  const updateMutation = useUpdateTool();

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ToolFormData>({
    resolver: zodResolver(toolSchema),
    defaultValues: { categories: '', pricing: { model: 'free', starting_price: '' }, learning_curve: 'medium', name: '', slug: '', tagline: '', description: '', website_url: '' }
  });

  const tools = response?.data?.tools || [];
  const pagination = response?.data?.pagination;

  const categoriesList = [
    { value: '', label: 'All Categories' },
    { value: 'productivity', label: 'Productivity' },
    { value: 'writing', label: 'Writing' },
    { value: 'development', label: 'Development' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'design', label: 'Design' },
    { value: 'video', label: 'Video' },
  ];

  const handleDelete = async (toolId: string, toolName: string) => {
    if (!confirm(`Are you sure you want to delete "${toolName}"?`)) return;
    
    try {
      showToast.loading(`Deleting ${toolName}...`);
      await deleteMutation.mutateAsync(toolId);
      showToast.dismiss();
      showToast.success(`Tool "${toolName}" deleted successfully`);
    } catch (error: any) {
      showToast.dismiss();
      showToast.error(error?.message || 'Failed to delete tool');
    }
  };

  const openEditForm = (tool: Tool) => {
    setEditingTool(tool);
    reset({
      name: tool.name,
      slug: tool.slug,
      tagline: tool.tagline || '',
      description: tool.description,
      website_url: tool.website_url,
      pricing: {
         model: tool.pricing?.model || 'free',
         starting_price: tool.pricing?.starting_price || '',
      },
      categories: tool.categories?.join(', ') || '',
      learning_curve: (tool.learning_curve as any) || 'medium',
    });
    setIsFormOpen(true);
  };

  const openCreateForm = () => {
    setEditingTool(null);
    reset({
      name: '', slug: '', tagline: '', description: '', website_url: '',
      pricing: { model: 'free', starting_price: '' }, 
      categories: '', 
      learning_curve: 'medium'
    });
    setIsFormOpen(true);
  };

  const onSubmit = async (data: ToolFormData) => {
    try {
      showToast.loading('Saving tool...');
      
      const submitData = {
          ...data,
          categories: data.categories.split(',').map((s: string) => s.trim()).filter(Boolean),
          pricing: {
              model: data.pricing.model,
              starting_price: data.pricing.starting_price ? Number(data.pricing.starting_price) : 0,
          }
      };

      if (editingTool) {
         await updateMutation.mutateAsync({ id: editingTool._id, data: submitData });
         showToast.dismiss();
         showToast.success('Tool updated successfully');
      } else {
         await createMutation.mutateAsync(submitData);
         showToast.dismiss();
         showToast.success('Tool created successfully');
      }
      setIsFormOpen(false);
    } catch (error: any) {
       showToast.dismiss();
       showToast.error(error?.message || 'Failed to save tool');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <div className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-[var(--muted)] mb-2">
                <Link href="/admin" className="hover:underline">Admin</Link>
                <span>/</span>
                <span>Tools</span>
              </div>
              <h1 className="text-3xl font-bold">Manage Tools</h1>
            </div>
            <button
              onClick={openCreateForm}
              className="px-6 py-3 bg-[var(--foreground)] text-[var(--background)] rounded-full font-semibold hover:opacity-80 transition-opacity"
            >
              + Add Tool
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-8">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools..."
            className="flex-1 min-w-[200px] px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)]"
          />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)]"
          >
            {categoriesList.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Stats */}
        {pagination && (
          <div className="mb-4 text-[var(--muted)]">
            Showing {tools.length} of {pagination.total} tools
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin text-4xl mb-4">⚡</div>
            <p className="text-[var(--muted)]">Loading tools...</p>
          </div>
        )}

        {/* Tools Table */}
        {!isLoading && tools.length > 0 && (
          <div className="border border-[var(--border)] rounded-2xl overflow-hidden mb-8 w-full overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead className="bg-[var(--surface)]">
                <tr>
                  <th className="text-left p-4 font-semibold">Name</th>
                  <th className="text-left p-4 font-semibold hidden md:table-cell">Category</th>
                  <th className="text-left p-4 font-semibold hidden lg:table-cell">Pricing</th>
                  <th className="text-left p-4 font-semibold hidden lg:table-cell">Views</th>
                  <th className="text-right p-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tools.map((tool: Tool) => (
                  <tr key={tool._id} className="border-t border-[var(--border)] hover:bg-[var(--surface)]">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{tool.name}</p>
                        <p className="text-sm text-[var(--muted)] truncate max-w-[200px]">
                          {tool.tagline}
                        </p>
                      </div>
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      <span className="px-2 py-1 bg-[var(--surface)] rounded text-sm capitalize">
                        {tool.categories?.[0] || '-'}
                      </span>
                    </td>
                    <td className="p-4 hidden lg:table-cell capitalize">
                      {tool.pricing?.model || '-'}
                    </td>
                    <td className="p-4 hidden lg:table-cell">
                      {tool.view_count || 0}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/tools/${tool.slug}`}
                          className="px-3 py-1 text-sm border border-[var(--border)] rounded hover:border-[var(--foreground)] transition-colors"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => openEditForm(tool)}
                          className="px-3 py-1 text-sm border border-[var(--border)] rounded hover:border-[var(--foreground)] transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(tool._id, tool.name)}
                          className="px-3 py-1 text-sm text-red-500 border border-red-500 rounded hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && tools.length === 0 && (
          <div className="text-center py-16 border border-[var(--border)] rounded-2xl">
            <div className="text-6xl mb-4">🛠️</div>
            <h3 className="text-2xl font-bold mb-2">No tools found</h3>
            <p className="text-[var(--muted)] mb-6">
              {category ? 'Try a different category' : 'Add your first tool to get started'}
            </p>
            <button
              onClick={openCreateForm}
              className="inline-block px-6 py-3 bg-[var(--foreground)] text-[var(--background)] rounded-full font-semibold hover:opacity-80 transition-opacity"
            >
              Add Tool
            </button>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-[var(--border)] rounded-lg disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">
              Page {page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= pagination.pages}
              className="px-4 py-2 border border-[var(--border)] rounded-lg disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[var(--background)] rounded-2xl p-6 w-full max-w-2xl my-8">
            <h2 className="text-2xl font-bold mb-6">{editingTool ? 'Edit Tool' : 'Add New Tool'}</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Name</label>
                  <input {...register('name')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                  {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Slug</label>
                  <input {...register('slug')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                  {errors.slug && <p className="text-red-500 text-sm mt-1">{errors.slug.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Tagline</label>
                <input {...register('tagline')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea {...register('description')} rows={3} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Website URL</label>
                <input {...register('website_url')} placeholder="https://..." className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                {errors.website_url && <p className="text-red-500 text-sm mt-1">{errors.website_url.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Pricing Model</label>
                  <select {...register('pricing.model')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]">
                    <option value="free">Free</option>
                    <option value="freemium">Freemium</option>
                    <option value="paid">Paid</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Starting Price ($)</label>
                  <input type="number" step="0.01" {...register('pricing.starting_price')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Categories (comma separated)</label>
                  <input {...register('categories')} placeholder="writing, design..." className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]" />
                  {errors.categories && <p className="text-red-500 text-sm mt-1">{errors.categories.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Learning Curve</label>
                  <select {...register('learning_curve')} className="w-full px-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)]">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--surface)]">Cancel</button>
                <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="px-6 py-2 bg-[var(--foreground)] text-[var(--background)] rounded-lg hover:opacity-80 disabled:opacity-50">
                  {editingTool ? 'Update Tool' : 'Create Tool'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
