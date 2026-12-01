import React, { useState } from 'react';
import { FolderTree, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import './AdminCategoriesPage.css';

export default function AdminCategoriesPage() {
  const { categories, categoriesLoading, products, addCategory, deleteCategory } = useStore();
  const [nameEn, setNameEn] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameTa.trim()) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      await addCategory({
        nameEn: nameEn.trim(),
        nameTa: nameTa.trim(),
        description: description.trim(),
      });
      setNameEn('');
      setNameTa('');
      setDescription('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    setErrorMsg('');
    try {
      await deleteCategory(cat.id);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete category');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h2 className="h4 fw-bold text-maroon mb-1">Categories Management</h2>
        <p className="small text-muted mb-0">
          Organize storefront grocery categories ({categories.length} active)
        </p>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-0">{errorMsg}</div>
      )}

      <form onSubmit={handleAdd} className="mullai-card p-4">
        <h3 className="h6 fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          <Plus size={16} className="text-maroon" /> Add New Category
        </h3>
        <div className="row g-2 align-items-end">
          <div className="col-12 col-sm-4">
            <label className="form-label small fw-bold mb-1">English Name *</label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g., Millets & Flours"
              className="form-control form-control-sm rounded-3"
            />
          </div>
          <div className="col-12 col-sm-3">
            <label className="form-label small fw-bold mb-1">Tamil Name *</label>
            <input
              type="text"
              required
              value={nameTa}
              onChange={(e) => setNameTa(e.target.value)}
              placeholder="e.g., சிறுதானியங்கள்"
              className="form-control form-control-sm rounded-3 font-tamil"
            />
          </div>
          <div className="col-12 col-sm-3">
            <label className="form-label small fw-bold mb-1">Short Note</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
              className="form-control form-control-sm rounded-3"
            />
          </div>
          <div className="col-12 col-sm-2">
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-maroon btn-sm w-100 rounded-3 py-2"
            >
              {submitting ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>
      </form>

      {categoriesLoading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading categories from MongoDB...
        </div>
      ) : categories.length === 0 ? (
        <div className="mullai-card p-5 text-center">
          <FolderTree size={32} className="text-maroon mb-2" />
          <h3 className="h6 fw-bold text-dark">No categories added yet</h3>
          <p className="small text-muted mb-0">
            Use the form above to add your first grocery category.
          </p>
        </div>
      ) : (
        <div className="row g-3">
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.category === cat.id || p.category === cat.slug
            ).length;
            return (
              <div key={cat.id} className="col-12 col-sm-6 col-lg-4">
                <div className="mullai-card p-3 d-flex align-items-center justify-content-between gap-3 h-100">
                  <div className="min-w-0">
                    <div className="small fw-bold text-dark text-truncate">{cat.nameEn}</div>
                    <div className="font-tamil text-muted admin-cat-ta text-truncate">
                      {cat.nameTa}
                    </div>
                    <span className="badge bg-light text-dark border mt-1">{count} products</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="btn btn-link btn-sm text-danger p-1 flex-shrink-0"
                    title="Delete category"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
