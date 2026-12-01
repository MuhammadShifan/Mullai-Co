import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import ProductCard from '../components/ProductCard';
import './ProductsPage.css';

export default function ProductsPage() {
  const { products, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('q') || '';
  const filterParam = searchParams.get('filter') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  React.useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  const brands = useMemo(
    () => ['all', ...Array.from(new Set(products.map((p) => p.brand).filter(Boolean)))],
    [products]
  );

  const normalizeKey = (val) => String(val || '').trim().toLowerCase();

  const matchesSelectedCategory = (productCat, selectedKey) => {
    const target = normalizeKey(selectedKey);
    if (!target || target === 'all') return true;

    const prodCatStr =
      typeof productCat === 'object' && productCat !== null
        ? normalizeKey(productCat.slug || productCat._id || productCat.id || productCat.nameEn || productCat.name)
        : normalizeKey(productCat);

    if (!prodCatStr) return false;
    if (prodCatStr === target) return true;

    const matchedCatObj = categories.find(
      (c) =>
        normalizeKey(c.slug) === target ||
        normalizeKey(c.id) === target ||
        normalizeKey(c.nameEn) === target
    );

    if (!matchedCatObj) return false;

    return (
      prodCatStr === normalizeKey(matchedCatObj.slug) ||
      prodCatStr === normalizeKey(matchedCatObj.id) ||
      prodCatStr === normalizeKey(matchedCatObj.nameEn)
    );
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = products.filter((p) => {
      if (!matchesSelectedCategory(p.category, selectedCategory)) return false;
      if (filterParam === 'deals' && !p.isFeaturedDeal) return false;
      if (selectedBrand !== 'all' && normalizeKey(p.brand) !== normalizeKey(selectedBrand)) {
        return false;
      }

      if (q) {
        const haystack = `${p.nameEn} ${p.nameTa} ${p.searchKeywords || ''} ${p.brand}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort(
        (a, b) => a.variants[0].wholesalePrice - b.variants[0].wholesalePrice
      );
    } else if (sortBy === 'price-desc') {
      list = [...list].sort(
        (a, b) => b.variants[0].wholesalePrice - a.variants[0].wholesalePrice
      );
    } else if (sortBy === 'savings') {
      list = [...list].sort((a, b) => {
        const savA = (a.variants[0].mrp - a.variants[0].wholesalePrice) / a.variants[0].mrp;
        const savB = (b.variants[0].mrp - b.variants[0].wholesalePrice) / b.variants[0].mrp;
        return savB - savA;
      });
    }

    return list;
  }, [products, categories, selectedCategory, selectedBrand, sortBy, searchQuery, filterParam]);

  const handleCategorySelect = (catValue) => {
    setSelectedCategory(catValue);
    const nextParams = new URLSearchParams(searchParams);
    if (catValue === 'all') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', catValue);
    }
    setSearchParams(nextParams);
    setMobileFilterOpen(false);
  };

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedBrand('all');
    setSortBy('relevance');
    setSearchParams({});
    setMobileFilterOpen(false);
  };

  const FilterPanel = () => (
    <div className="d-flex flex-column gap-4">
      <div>
        <h3 className="small fw-bold text-uppercase text-maroon mb-2">Category</h3>
        <div className="d-flex flex-column gap-1">
          <button
            type="button"
            onClick={() => handleCategorySelect('all')}
            className={`btn btn-sm text-start rounded-3 filter-cat-btn ${
              normalizeKey(selectedCategory) === 'all' ? 'btn-maroon' : 'btn-light text-dark'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const catKey = cat.slug || cat.id;
            const isSelected =
              normalizeKey(selectedCategory) === normalizeKey(catKey) ||
              normalizeKey(selectedCategory) === normalizeKey(cat.id) ||
              normalizeKey(selectedCategory) === normalizeKey(cat.nameEn);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(catKey)}
                className={`btn btn-sm text-start rounded-3 filter-cat-btn ${
                  isSelected ? 'btn-maroon' : 'btn-light text-dark'
                }`}
              >
                {cat.nameEn}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="small fw-bold text-uppercase text-maroon mb-2">Brand</h3>
        <select
          value={selectedBrand}
          onChange={(e) => {
            setSelectedBrand(e.target.value);
            setMobileFilterOpen(false);
          }}
          className="form-select form-select-sm fw-semibold rounded-3"
        >
          {brands.map((b) => (
            <option key={b} value={b}>
              {b === 'all' ? 'All Brands' : b}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="btn btn-outline-maroon btn-sm w-100 rounded-3 py-2"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="container-xl py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h4 fw-bold text-maroon mb-1">
            {searchQuery
              ? `Search Results for "${searchQuery}"`
              : filterParam === 'deals'
                ? "Today's Wholesale Deals"
                : 'Wholesale Grocery Catalog'}
          </h1>
          <p className="small text-muted mb-0">
            Showing {filteredProducts.length} items at Thanjavur wholesale prices
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="btn btn-light border btn-sm d-lg-none d-inline-flex align-items-center gap-1 fw-bold rounded-3 px-3 py-2"
          >
            <SlidersHorizontal size={15} className="text-maroon" />
            Filters
          </button>
        </div>
      </div>

      <div className="row g-4 align-items-start">
        <aside className="d-none d-lg-block col-lg-3">
          <div className="mullai-card p-4 sticky-top products-sidebar">
            <FilterPanel />
          </div>
        </aside>

        <div className="col-12 col-lg-9">
          {products.length === 0 ? (
            <div className="mullai-card p-5 text-center">
              <Package size={36} className="text-maroon mb-2" />
              <h3 className="h5 fw-bold text-dark">No products added yet</h3>
              <p className="small text-muted mt-1 mb-3">
                The catalog is currently empty. Add products from the Admin Panel or upload your
                handwritten Maligai list.
              </p>
              <Link to="/upload-list" className="btn btn-maroon rounded-3 px-4 py-2">
                Upload Handwritten List
              </Link>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mullai-card p-5 text-center">
              <h3 className="h5 fw-bold text-dark">No matching groceries found</h3>
              <p className="small text-muted mt-1">
                Try clearing your filters or searching with Tamil/Tanglish terms like &quot;arisi&quot; or &quot;paruppu&quot;.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-maroon rounded-3 px-4 py-2 mt-2"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-2 g-md-3">
              {filteredProducts.map((product) => (
                <div key={product.id} className="col">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="products-mobile-drawer d-lg-none">
          <div
            className="products-drawer-backdrop"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="products-drawer-panel bg-white p-4 overflow-y-auto">
            <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
              <h2 className="h6 fw-bold text-maroon mb-0">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="btn btn-link text-dark p-1"
              >
                <X size={20} />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </div>
  );
}
