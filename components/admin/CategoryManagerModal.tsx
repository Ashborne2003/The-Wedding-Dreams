'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CatalogCategory,
  CatalogCategoryType,
  slugifyCategoryName,
} from '@/lib/twd-types';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: CatalogCategoryType;
}

export function CategoryManagerModal({
  isOpen,
  onClose,
  type,
}: CategoryManagerModalProps) {
  const {
    data,
    catalogCategories,
    addCatalogCategory,
    updateCatalogCategory,
    deleteCatalogCategory,
  } = useTWDData();

  const [newName, setNewName] = useState('');
  const [newOrder, setNewOrder] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingOrder, setEditingOrder] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const items = useMemo(
    () =>
      catalogCategories
        .filter((c) => c.type === type)
        .sort(
          (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
        ),
    [catalogCategories, type]
  );

  const usageCounts = useMemo(() => {
    const map = new Map<string, number>();
    const list = type === 'venue' ? data.venues : data.vendors;
    for (const entry of list) {
      const key = (entry.category || '').trim().toLowerCase();
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [data.venues, data.vendors, type]);

  if (!isOpen) return null;

  const typeLabel = type === 'venue' ? 'Venue' : 'Vendor';
  const generatedSlug = slugifyCategoryName(newName);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const parsedOrder = newOrder.trim() ? Number(newOrder) : undefined;
    const created = addCatalogCategory({
      type,
      name: newName.trim(),
      displayOrder:
        parsedOrder !== undefined && Number.isFinite(parsedOrder)
          ? parsedOrder
          : undefined,
    });
    if (created) {
      setNewName('');
      setNewOrder('');
    }
  };

  const startEdit = (cat: CatalogCategory) => {
    setEditingId(cat.id);
    setEditingName(cat.name);
    setEditingOrder(String(cat.displayOrder));
    setConfirmDeleteId(null);
  };

  const saveEdit = (cat: CatalogCategory) => {
    const clean = editingName.trim();
    if (!clean) return;
    const parsedOrder = Number(editingOrder);
    updateCatalogCategory(cat.id, {
      name: clean,
      slug: slugifyCategoryName(clean) || cat.slug,
      displayOrder: Number.isFinite(parsedOrder)
        ? parsedOrder
        : cat.displayOrder,
    });
    setEditingId(null);
  };

  const confirmDelete = (id: string) => {
    deleteCatalogCategory(id);
    setConfirmDeleteId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1614]/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Manage ${typeLabel} Categories`}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#C59B27]/45 bg-[#FBF7F0] text-[#1E1614] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#F3EBE0] border-b border-[#C59B27]/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#7A1620] text-[#FBF7F0] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-xl text-[#1E1614]">
                Manage {typeLabel} Categories
              </h3>
              <p className="text-xs text-[#5C4F47]">
                Changes sync live to Admin dropdowns and public {typeLabel.toLowerCase()} filters.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category manager"
            className="p-2 rounded-lg text-[#5C4F47] hover:text-[#1E1614] hover:bg-[#E6D9C7]/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Add New Category Form */}
        <form
          onSubmit={handleAdd}
          className="px-6 py-4 bg-[#FFFDF9] border-b border-[#C59B27]/20 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1">
              <label className="sr-only" htmlFor="new-category-name">
                Category Name
              </label>
              <input
                id="new-category-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={`New ${typeLabel.toLowerCase()} category name...`}
                className="w-full rounded-xl border border-[#C59B27]/40 bg-[#FBF7F0] px-3.5 py-2.5 text-sm text-[#1E1614] placeholder:text-[#8B7E74] focus:outline-none focus:border-[#7A1620]"
              />
            </div>
            <div className="w-full sm:w-28">
              <label className="sr-only" htmlFor="new-category-order">
                Display Order
              </label>
              <input
                id="new-category-order"
                type="number"
                value={newOrder}
                onChange={(e) => setNewOrder(e.target.value)}
                placeholder="Order"
                className="w-full rounded-xl border border-[#C59B27]/40 bg-[#FBF7F0] px-3 py-2.5 text-sm text-[#1E1614] placeholder:text-[#8B7E74] focus:outline-none focus:border-[#7A1620]"
              />
            </div>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7A1620] px-4 py-2.5 text-xs uppercase tracking-[0.14em] font-medium text-[#FBF7F0] hover:bg-[#5F1018] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
          {generatedSlug ? (
            <p className="text-[11px] text-[#6E6057]">
              Slug preview:{' '}
              <span className="font-mono text-[#7A1620]">{generatedSlug}</span>
            </p>
          ) : null}
        </form>

        {/* Category List */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-2.5"
        >
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5C4F47]">
              No categories found. Add your first {typeLabel.toLowerCase()} category above.
            </div>
          ) : (
            items.map((cat) => {
              const count = usageCounts.get(cat.name.trim().toLowerCase()) ?? 0;
              const isEditing = editingId === cat.id;
              const isConfirmingDelete = confirmDeleteId === cat.id;

              return (
                <div
                  key={cat.id}
                  className={`rounded-xl border px-4 py-3 transition-colors ${
                    cat.isActive
                      ? 'border-[#C59B27]/35 bg-[#FFFDF9]'
                      : 'border-[#C59B27]/20 bg-[#F3EBE0]/65 opacity-80'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 rounded-lg border border-[#C59B27]/50 bg-[#FBF7F0] px-3 py-1.5 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                      <input
                        type="number"
                        value={editingOrder}
                        onChange={(e) => setEditingOrder(e.target.value)}
                        className="w-full sm:w-20 rounded-lg border border-[#C59B27]/50 bg-[#FBF7F0] px-2.5 py-1.5 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        aria-label="Display order"
                      />
                      <div className="flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => saveEdit(cat)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#7A1620] px-3 py-1.5 text-xs font-medium text-[#FBF7F0] hover:bg-[#5F1018] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#C59B27]/40 px-2.5 py-1.5 text-xs text-[#5C4F47] hover:bg-[#F3EBE0] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-sm text-[#1E1614] truncate">
                            {cat.name}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/30 text-[#5C4F47]">
                            #{cat.displayOrder}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F3EBE0] text-[#5C4F47]">
                            {count} {count === 1 ? 'listing' : 'listings'}
                          </span>
                          {!cat.isActive ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#7A1620]/10 text-[#7A1620] font-medium">
                              Hidden
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] font-mono text-[#7A6B60] truncate mt-0.5">
                          {cat.slug}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateCatalogCategory(cat.id, {
                              isActive: !cat.isActive,
                            })
                          }
                          title={
                            cat.isActive
                              ? 'Hide from public filters'
                              : 'Show in public filters'
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                            cat.isActive
                              ? 'border-[#C59B27]/45 text-[#1E1614] hover:bg-[#F3EBE0]'
                              : 'border-[#7A1620]/35 bg-[#7A1620]/10 text-[#7A1620] hover:bg-[#7A1620]/20'
                          }`}
                        >
                          {cat.isActive ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-[#C59B27]" />
                              Active
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Inactive
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          aria-label={`Rename ${cat.name}`}
                          className="p-1.5 rounded-lg border border-[#C59B27]/35 text-[#5C4F47] hover:text-[#1E1614] hover:bg-[#F3EBE0] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(
                              isConfirmingDelete ? null : cat.id
                            )
                          }
                          aria-label={`Delete ${cat.name}`}
                          className="p-1.5 rounded-lg border border-[#7A1620]/25 text-[#7A1620] hover:bg-[#7A1620]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {isConfirmingDelete ? (
                    <div className="mt-3 pt-2.5 border-t border-[#7A1620]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#7A1620]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {count > 0
                          ? `Warning: ${count} ${typeLabel.toLowerCase()}${count === 1 ? '' : 's'} currently use "${cat.name}". Delete anyway?`
                          : `Delete "${cat.name}" permanently?`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => confirmDelete(cat.id)}
                          className="rounded-lg bg-[#7A1620] px-3 py-1 text-xs font-medium text-[#FBF7F0] hover:bg-[#5F1018] cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#C59B27]/40 px-2.5 py-1 text-xs text-[#5C4F47] hover:bg-[#F3EBE0] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
