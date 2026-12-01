import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, SlidersHorizontal, X } from 'lucide-react';
import { normalizeProduct, useStore } from '../../context/StoreContext';
import { apiRequest } from '../../utils/api';
import ProductCard from '../components/ProductCard';
import './ProductsPage.css';

const PAGE_SIZE = 20;

export default function ProductsPage() {
  const { products: allStoreProducts, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('q') || '';
  const filterParam = searchParams.get('filter') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Paginated catalog state
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  const brands = useMemo(
    () => ['all', ...Array.from(new Set(allStoreProducts.map((p) => p.brand).filter(Boolean)))],
    [allStoreProducts]
  );

  const normalizeKey = (val) => String(val || '').trim().toLowerCase();

  const fetchProductsPage = useCallback(
    async (pageToFetch, append = false) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        setErrorMsg('');

        const params = new URLSearchParams();
        params.set('page', String(pageToFetch));
        params.set('limit', String(PAGE_SIZE));
        if (selectedCategory && selectedCategory !== 'all') {
          params.set('category', selectedCategory);
        }
        if (selectedBrand && selectedBrand !== 'all') {
          params.set('brand', selectedBrand);
        }
        if (searchQuery.trim()) {
          params.set('q', searchQuery.trim());
        }
        if (filterParam === 'deals') {
          params.set('deals', 'true');
        }
        if (sortBy && sortBy !== 'relevance') {
          params.set('sort', sortBy);
        }

        const data = await apiRequest(`/products?${params.toString()}`);
        const rawList = Array.isArray(data) ? data : data.products || [];
        let normalized = rawList.map(normalizeProduct);

        if (sortBy === 'savings') {
          normalized = [...normalized].sort((a, b) => {
            const savA = (a.variants[0].mrp - a.variants[0].wholesalePrice) / a.variants[0].mrp;
            const savB = (b.variants[0].mrp - b.variants[0].wholesalePrice) / b.variants[0].mrp;
            return savB - savA;
          });
        }

        setCatalogProducts((prev) => {
          if (!append) return normalized;
          const existingIds = new Set(prev.map((item) => item.id));
          const uniqueNext = normalized.filter((item) => !existingIds.has(item.id));
          return [...prev, ...uniqueNext];
        });

        setCurrentPage(data.currentPage || pageToFetch);
        setTotalProducts(
          typeof data.totalProducts === 'number' ? data.totalProducts : normalized.length
        );
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        setErrorMsg(err.message || 'Failed to load products');
        if (!append) {
          setCatalogProducts([]);
          setTotalProducts(0);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedCategory, selectedBrand, searchQuery, filterParam, sortBy]
  );

  // Reset to page 1 whenever any filter, search, or sort changes
  useEffect(() => {
    fetchProductsPage(1, false);
  }, [fetchProductsPage]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    fetchProductsPage(currentPage + 1, true);
  };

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
            {loading
              ? 'Loading Thanjavur wholesale items...'
              : `Showing ${catalogProducts.length} of ${totalProducts} items at Thanjavur wholesale prices`}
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

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="form-select form-select-sm fw-bold rounded-3 products-sort-select"
          >
            <option value="relevance">Sort: Recommended</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="savings">Highest % Savings</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 small fw-semibold mb-3">{errorMsg}</div>
      )}

      <div className="row g-4 align-items-start">
        <aside className="d-none d-lg-block col-lg-3">
          <div className="mullai-card p-4 sticky-top products-sidebar">
            <FilterPanel />
          </div>
        </aside>

        <div className="col-12 col-lg-9">
          {loading ? (
            <div className="mullai-card p-5 text-center small text-muted">
              <div className="spinner-border spinner-border-sm text-maroon me-2" role="status" />
              Loading wholesale catalog...
            </div>
          ) : catalogProducts.length === 0 && allStoreProducts.length === 0 ? (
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
          ) : catalogProducts.length === 0 ? (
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
            <div className="d-flex flex-column gap-4">
              <div className="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-2 g-md-3">
                {catalogProducts.map((product) => (
                  <div key={product.id} className="col">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="text-center pt-2">
                  <p className="small text-muted mb-2">
                    Showing {catalogProducts.length} of {totalProducts} items
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="btn btn-outline-maroon rounded-3 px-5 py-2"
                  >
                    {loadingMore ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                        Loading more...
                      </>
                    ) : (
                      'Load More Products'
                    )}
                  </button>
                </div>
              )}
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
