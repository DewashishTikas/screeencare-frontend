'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { adminFetch } from '../_lib/adminApi';

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        active
          ? 'bg-green-50 text-green-700 border border-green-200'
          : 'bg-gray-100 text-gray-500 border border-gray-200'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function StockBadge({ stock }) {
  if (!stock) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500">
        No stock record
      </span>
    );
  }
  const statusStyles = {
    in_stock: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    low_stock: 'bg-amber-50 text-amber-700 border border-amber-200',
    out_of_stock: 'bg-red-50 text-red-700 border border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        statusStyles[stock.status] || 'bg-gray-100 text-gray-600'
      }`}
    >
      <span>{stock.quantity} pcs</span>
      <span>·</span>
      <span className="capitalize">{(stock.status || 'in_stock').replace(/_/g, ' ')}</span>
    </span>
  );
}

export default function CatalogPage() {
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [phones, setPhones] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Accordion / Dropdown state: expanded brand IDs & expanded phone model IDs
  const [expandedBrands, setExpandedBrands] = useState({});
  const [expandedModels, setExpandedModels] = useState({});
  const [brandSearch, setBrandSearch] = useState('');

  // Modals
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    categoryId: '',
    phoneModelId: '',
    name: '',
    sku: '',
    price: '',
    description: '',
    image: '',
    featuresText: '',
    specificationsText: '',
    finish: '',
    theme: '',
    kitItemsText: '',
    initialQuantity: 15,
    lowStockThreshold: 10,
  });

  const [showAddModel, setShowAddModel] = useState(false);
  const [newModel, setNewModel] = useState({ brandId: '', name: '', image: '' });

  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCatalog = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [sumRes, prodRes, phoneRes, brandRes, catRes] = await Promise.all([
        adminFetch('/admin/catalog/summary'),
        adminFetch('/admin/catalog/products?limit=2000'),
        adminFetch('/admin/catalog/models'),
        adminFetch('/phones/brands'),
        adminFetch('/admin/catalog/categories'),
      ]);
      setSummary(sumRes.data);
      setProducts(prodRes.data || []);
      setPhones(phoneRes.data || []);
      setBrands(brandRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(loadCatalog, 0);
    return () => clearTimeout(t);
  }, [loadCatalog]);

  // Group Phone Models by Brand, and Products (Tempered Glass vs Flip Cover) by Phone Model
  const { brandTree, unmatchedProducts } = useMemo(() => {
    const productsByModel = new Map();
    const unmatched = [];

    // Sort models by name length descending for accurate name/compatibility fallback matching
    const sortedModelsByLen = [...phones].sort(
      (a, b) => (b.name?.length || 0) - (a.name?.length || 0)
    );
    const modelIdSet = new Set(phones.map((m) => String(m._id)));

    products.forEach((p) => {
      let mId = p.phoneModelId?._id || p.phoneModelId;
      mId = mId ? String(mId) : '';

      // Fallback: if phoneModelId is null or doesn't match any loaded PhoneModel, match via compatibility/name
      if (!mId || !modelIdSet.has(mId)) {
        const compat = (p.specifications?.compatibility || '').toLowerCase().trim();
        const prodName = (p.name || '').toLowerCase();
        const matchedModel = sortedModelsByLen.find((m) => {
          const mName = (m.name || '').toLowerCase().trim();
          const bName = (m.brandId?.name || '').toLowerCase().trim();
          const fullName = `${bName} ${mName}`.trim();
          if (!mName) return false;
          return (
            compat === mName ||
            compat === fullName ||
            (compat && compat.includes(mName)) ||
            prodName.includes(mName)
          );
        });
        if (matchedModel) {
          mId = String(matchedModel._id);
        }
      }

      if (!mId || !modelIdSet.has(mId)) {
        unmatched.push(p);
        return;
      }

      if (!productsByModel.has(mId)) {
        productsByModel.set(mId, { temperedGlass: [], flipCover: [], decorateKit: [] });
      }
      const catName = (p.categoryId?.name || p.name || '').toLowerCase();
      if (catName.includes('decorate') || catName.includes('kit')) {
        productsByModel.get(mId).decorateKit.push(p);
      } else if (catName.includes('flip') || catName.includes('cover')) {
        productsByModel.get(mId).flipCover.push(p);
      } else {
        productsByModel.get(mId).temperedGlass.push(p);
      }
    });

    const modelsByBrand = new Map();
    phones.forEach((m) => {
      const bId = String(m.brandId?._id || m.brandId || '');
      if (!bId) return;
      if (!modelsByBrand.has(bId)) modelsByBrand.set(bId, []);
      const grouped = productsByModel.get(String(m._id)) || { temperedGlass: [], flipCover: [] };
      modelsByBrand.get(bId).push({
        ...m,
        temperedGlass: grouped.temperedGlass,
        flipCover: grouped.flipCover,
        totalProducts: grouped.temperedGlass.length + grouped.flipCover.length,
      });
    });

    const tree = brands
      .map((b) => {
        const models = modelsByBrand.get(String(b._id)) || [];
        return {
          ...b,
          models,
          totalProducts: models.reduce((s, m) => s + m.totalProducts, 0),
        };
      })
      .filter((b) => {
        if (!brandSearch.trim()) return true;
        const q = brandSearch.toLowerCase();
        return (
          b.name?.toLowerCase().includes(q) ||
          b.models.some((m) => m.name?.toLowerCase().includes(q))
        );
      });

    return { brandTree: tree, unmatchedProducts: unmatched };
  }, [brands, phones, products, brandSearch]);

  const toggleBrand = (brandId) => {
    setExpandedBrands((prev) => ({ ...prev, [brandId]: !prev[brandId] }));
  };

  const toggleModel = (modelId) => {
    setExpandedModels((prev) => ({ ...prev, [modelId]: !prev[modelId] }));
  };

  const parseListInput = (text) =>
    String(text || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const parseSpecsInput = (text) => {
    const raw = String(text || '').trim();
    if (!raw) return {};
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback to key: value parsing
      }
    }
    const obj = {};
    raw.split('\n').forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key) obj[key] = val;
      }
    });
    return obj;
  };

  const formatSpecsInput = (specs) => {
    if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return '';
    return Object.entries(specs)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
  };

  const openAddProductForModel = (model, typeHint) => {
    const matchingCat = categories.find((c) => {
      const n = (c.name || '').toLowerCase();
      if (typeHint === 'decorate') {
        return n.includes('decorate') || n.includes('kit') || c._id === '6b10f01d44e87755d2245207';
      }
      if (typeHint === 'flip') return n.includes('flip');
      return n.includes('glass') || n.includes('tempered');
    });
    const cleanModelSlug = (model.name || 'MODEL').replace(/[^A-Za-z0-9]/g, '-').toUpperCase();
    const prefix = typeHint === 'decorate' ? 'DMK' : typeHint === 'flip' ? 'FC' : 'TG';
    const defaultName =
      typeHint === 'decorate'
        ? `Decorate Me Kit for ${model.name}`
        : typeHint === 'flip'
          ? `Flip Cover Case for ${model.name}`
          : `Tempered Glass Screen Protector for ${model.name}`;
    const defaultPrice = typeHint === 'decorate' ? '399' : typeHint === 'flip' ? '199' : '99';
    const defaultDesc =
      typeHint === 'decorate'
        ? `Custom style & protection kit for ${model.name}.`
        : `Device-specific ${typeHint === 'flip' ? 'flip cover' : 'tempered glass'} for ${model.name}.`;

    setNewProduct({
      categoryId: matchingCat?._id || (typeHint === 'decorate' ? '6b10f01d44e87755d2245207' : ''),
      phoneModelId: model._id,
      name: defaultName,
      sku: `${prefix}-${cleanModelSlug}`,
      price: defaultPrice,
      description: defaultDesc,
      image: '',
      featuresText: typeHint === 'decorate' ? 'Precision Cut, Bubble-Free Adhesive, Scratch Resistant' : '',
      specificationsText: '',
      finish: typeHint === 'decorate' ? 'matte' : '',
      theme: '',
      kitItemsText: typeHint === 'decorate' ? 'Back Skin, Camera Ring Guard, Cleaning Kit' : '',
      initialQuantity: 15,
      lowStockThreshold: 10,
    });
    setShowAddProduct(true);
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const prevProducts = products;
    const tempId = `temp-prod-${Date.now()}`;
    const matchedCat = categories.find((c) => c._id === newProduct.categoryId);
    const matchedPhone = phones.find((p) => p._id === newProduct.phoneModelId);
    const parsedFeatures = parseListInput(newProduct.featuresText);
    const parsedSpecs = parseSpecsInput(newProduct.specificationsText);
    const parsedKitItems = parseListInput(newProduct.kitItemsText);

    const optimisticProduct = {
      _id: tempId,
      categoryId: matchedCat || newProduct.categoryId,
      phoneModelId: matchedPhone || newProduct.phoneModelId,
      name: newProduct.name,
      sku: newProduct.sku,
      price: Number(newProduct.price),
      description: newProduct.description,
      image: newProduct.image,
      features: parsedFeatures,
      specifications: parsedSpecs,
      finish: newProduct.finish || null,
      theme: newProduct.theme?.trim() || null,
      kitItems: parsedKitItems,
      isActive: true,
      stock: {
        quantity: Number(newProduct.initialQuantity),
        availableQuantity: Number(newProduct.initialQuantity),
        lowStockThreshold: Number(newProduct.lowStockThreshold),
      },
    };

    // Optimistic update
    setProducts((prev) => [optimisticProduct, ...prev]);
    setShowAddProduct(false);

    try {
      setSaving(true);
      const res = await adminFetch('/admin/catalog/products', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: newProduct.categoryId,
          phoneModelId: newProduct.phoneModelId,
          name: newProduct.name,
          sku: newProduct.sku,
          price: Number(newProduct.price),
          description: newProduct.description,
          image: newProduct.image,
          features: parsedFeatures,
          specifications: parsedSpecs,
          finish: newProduct.finish || null,
          theme: newProduct.theme?.trim() || null,
          kitItems: parsedKitItems,
          initialQuantity: Number(newProduct.initialQuantity),
          lowStockThreshold: Number(newProduct.lowStockThreshold),
        }),
      });
      if (res?.data?._id) {
        setProducts((prev) =>
          prev.map((p) =>
            p._id === tempId
              ? {
                  ...res.data,
                  categoryId: res.data.categoryId?.name ? res.data.categoryId : matchedCat || res.data.categoryId,
                  phoneModelId: res.data.phoneModelId?.name ? res.data.phoneModelId : matchedPhone || res.data.phoneModelId,
                  stock: res.data.stock || optimisticProduct.stock,
                }
              : p
          )
        );
      }
      setActionMsg('Product and Stock record created');
    } catch (err) {
      setProducts(prevProducts);
      alert(err.message || 'Failed to create product');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateModel = async (e) => {
    e.preventDefault();
    const prevPhones = phones;
    const tempId = `temp-model-${Date.now()}`;
    const matchedBrand = brands.find((b) => b._id === newModel.brandId);
    const optimisticPhone = {
      _id: tempId,
      name: newModel.name,
      brandId: matchedBrand || newModel.brandId,
    };

    // Optimistic update
    setPhones((prev) => [...prev, optimisticPhone]);
    setShowAddModel(false);
    const payload = { ...newModel };
    setNewModel({ brandId: '', name: '' });

    try {
      setSaving(true);
      const res = await adminFetch('/admin/catalog/models', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res?.data?._id) {
        setPhones((prev) =>
          prev.map((ph) =>
            ph._id === tempId
              ? {
                  ...res.data,
                  brandId: res.data.brandId?.name ? res.data.brandId : matchedBrand || res.data.brandId,
                }
              : ph
          )
        );
      }
      setActionMsg('Phone model added to catalog');
    } catch (err) {
      setPhones(prevPhones);
      alert(err.message || 'Failed to create phone model');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleProductActive = async (product) => {
    const prevProducts = products;
    const nextActive = !product.isActive;

    // Optimistic update
    setProducts((prev) =>
      prev.map((p) => (p._id === product._id ? { ...p, isActive: nextActive } : p))
    );

    try {
      await adminFetch(`/admin/catalog/products/${product._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      setActionMsg(`Product ${product.sku} marked ${nextActive ? 'active' : 'inactive'}`);
    } catch (err) {
      setProducts(prevProducts);
      alert(err.message || 'Failed to update product status');
    }
  };

  const handleSaveEditProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    const prevProducts = products;
    const target = editingProduct;
    const parsedFeatures = parseListInput(target.featuresText);
    const parsedSpecs = parseSpecsInput(target.specificationsText);
    const parsedKitItems = parseListInput(target.kitItemsText);

    // Optimistic update
    setProducts((prev) =>
      prev.map((p) =>
        p._id === target._id
          ? {
              ...p,
              name: target.name,
              price: Number(target.price),
              description: target.description || '',
              image: target.image || '',
              features: parsedFeatures,
              specifications: parsedSpecs,
              finish: target.finish || null,
              theme: target.theme?.trim() || null,
              kitItems: parsedKitItems,
            }
          : p
      )
    );
    setEditingProduct(null);

    try {
      setSaving(true);
      await adminFetch(`/admin/catalog/products/${target._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: target.name,
          price: Number(target.price),
          description: target.description || '',
          image: target.image || '',
          features: parsedFeatures,
          specifications: parsedSpecs,
          finish: target.finish || null,
          theme: target.theme?.trim() || null,
          kitItems: parsedKitItems,
        }),
      });
      setActionMsg('Product updated');
    } catch (err) {
      setProducts(prevProducts);
      alert(err.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const renderProductCard = (prod) => (
    <div
      key={prod._id}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-gray-200 hover:border-blue-200 transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
          {prod.image ? (
            <Image
              src={prod.image}
              alt={prod.name}
              width={48}
              height={48}
              className="w-full h-full object-contain"
              unoptimized
            />
          ) : (
            <span className="text-lg">🛡️</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{prod.name}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
              {prod.sku}
            </span>
            <span className="text-xs font-bold text-[#4361EE]">₹{prod.price}</span>
            <StockBadge stock={prod.stock} />
            <StatusBadge active={prod.isActive} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() =>
            setEditingProduct({
              ...prod,
              featuresText: Array.isArray(prod.features) ? prod.features.join(', ') : '',
              specificationsText: formatSpecsInput(prod.specifications),
              finish: prod.finish || '',
              theme: prod.theme || '',
              kitItemsText: Array.isArray(prod.kitItems) ? prod.kitItems.join(', ') : '',
            })
          }
          className="px-2.5 py-1.5 rounded-lg bg-gray-50 text-gray-700 hover:bg-gray-100 text-xs font-semibold border border-gray-200 cursor-pointer"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => handleToggleProductActive(prod)}
          className="px-2.5 py-1.5 rounded-lg bg-white text-gray-600 hover:bg-gray-50 text-xs font-semibold border border-gray-200 cursor-pointer"
        >
          {prod.isActive ? 'Disable' : 'Enable'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Phone &amp; protector catalog</h1>
          <p className="mt-1 text-sm text-gray-500">
            Browse by Phone Brand → Phone Model → Tempered Glass, Flip Cover &amp; Decorate Me Kit with live Stock levels.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModel(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 cursor-pointer"
          >
            + Add model
          </button>
          <button
            type="button"
            onClick={() => setShowAddProduct(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-[#4361EE] hover:bg-[#3a54d4] border-none cursor-pointer shadow-sm"
          >
            + Add product
          </button>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg('')}
            className="text-xs font-bold text-emerald-700 bg-transparent border-none cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadCatalog}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-100 text-red-800 border-none cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Phone Brands</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{summary?.totalBrands ?? brands.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Phone Models</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{summary?.totalModels ?? phones.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Active Products</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{summary?.activeProducts ?? '—'}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs text-gray-500">Total SKUs</p>
          <p className="text-2xl font-bold text-[#4361EE] mt-1">{summary?.totalProducts ?? products.length}</p>
        </div>
      </div>

      {/* Brand -> Model Dropdowns -> Tempered Glass & Flip Cover */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Phone Brands &amp; Models ({brandTree.length} brands)
            </h2>
            <p className="text-xs text-gray-500">
              Click a brand to open its phone models dropdown, then expand a model to manage Tempered Glass &amp; Flip Cover products.
            </p>
          </div>
          <input
            type="text"
            value={brandSearch}
            onChange={(e) => setBrandSearch(e.target.value)}
            placeholder="Search brand or phone model..."
            className="px-3.5 py-2 text-sm border border-gray-300 rounded-lg w-full sm:w-72"
          />
        </div>

        {loading ? (
          <p className="text-sm text-gray-400 py-8 text-center">Loading brands and models...</p>
        ) : brandTree.length === 0 ? (
          <p className="text-sm text-gray-400 py-8 text-center">No brands match your search.</p>
        ) : (
          <div className="space-y-3">
            {brandTree.map((brand) => {
              const isBrandOpen = Boolean(expandedBrands[brand._id] || brandSearch.trim());
              return (
                <div key={brand._id} className="border border-gray-200 rounded-xl overflow-hidden">
                  {/* Brand Header (Dropdown Trigger) */}
                  <button
                    type="button"
                    onClick={() => toggleBrand(brand._id)}
                    className="w-full flex items-center justify-between px-5 py-3.5 bg-gray-50/80 hover:bg-gray-100/70 transition-colors text-left border-none cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-lg bg-[#4361EE]/10 text-[#4361EE] font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
                        {brand.logo ? (
                          <Image
                            src={brand.logo}
                            alt={brand.name}
                            width={36}
                            height={36}
                            className="w-full h-full object-contain p-1"
                            unoptimized
                          />
                        ) : (
                          brand.name?.slice(0, 2).toUpperCase()
                        )}
                      </span>
                      <div>
                        <span className="text-sm font-bold text-gray-900">{brand.name}</span>
                        <span className="block text-xs text-gray-500">
                          {brand.models.length} phone models · {brand.totalProducts} products
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#4361EE]">
                        {isBrandOpen ? 'Hide models ▲' : 'View models ▼'}
                      </span>
                    </div>
                  </button>

                  {/* Phone Models Dropdown inside Brand */}
                  {isBrandOpen && (
                    <div className="p-4 bg-white border-t border-gray-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                          {brand.name} Models
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setNewModel({ brandId: brand._id, name: '' });
                            setShowAddModel(true);
                          }}
                          className="text-xs font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                        >
                          + Add {brand.name} model
                        </button>
                      </div>

                      {brand.models.length === 0 ? (
                        <p className="text-xs text-gray-400 py-3">No phone models under {brand.name} yet.</p>
                      ) : (
                        brand.models.map((model) => {
                          const isModelOpen = Boolean(expandedModels[model._id]);
                          return (
                            <div key={model._id} className="border border-gray-200/90 rounded-xl overflow-hidden">
                              {/* Model Row */}
                              <button
                                type="button"
                                onClick={() => toggleModel(model._id)}
                                className="w-full flex items-center justify-between px-4 py-3 bg-slate-50/70 hover:bg-blue-50/40 transition-colors text-left border-none cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-11 h-11 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
                                    {model.image ? (
                                      <Image
                                        src={model.image}
                                        alt={model.name}
                                        width={44}
                                        height={44}
                                        className="w-full h-full object-contain p-0.5"
                                        unoptimized
                                      />
                                    ) : (
                                      <span className="text-base">📱</span>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                      {model.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      Tempered Glass: <strong>{model.temperedGlass.length}</strong> · Flip Cover:{' '}
                                      <strong>{model.flipCover.length}</strong>
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <StatusBadge active={model.status !== 'inactive'} />
                                  <span className="text-xs font-semibold text-[#4361EE]">
                                    {isModelOpen ? 'Collapse ▲' : 'Products ▼'}
                                  </span>
                                </div>
                              </button>

                              {/* Distinguished Tempered Glass & Flip Cover inside Model */}
                              {isModelOpen && (
                                <div className="p-4 bg-gray-50/50 border-t border-gray-200 grid grid-cols-1 lg:grid-cols-2 gap-4">
                                  {/* Tempered Glass Section */}
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold uppercase tracking-wider text-[#4361EE]">
                                        🛡️ Tempered Glass ({model.temperedGlass.length})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => openAddProductForModel(model, 'glass')}
                                        className="text-xs font-semibold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                                      >
                                        + Add Tempered Glass
                                      </button>
                                    </div>
                                    {model.temperedGlass.length === 0 ? (
                                      <div className="p-4 rounded-xl border border-dashed border-gray-300 text-xs text-gray-400 text-center bg-white">
                                        No Tempered Glass product added for {model.name}.
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {model.temperedGlass.map(renderProductCard)}
                                      </div>
                                    )}
                                  </div>

                                  {/* Flip Cover Section */}
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                        📱 Flip Cover ({model.flipCover.length})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => openAddProductForModel(model, 'flip')}
                                        className="text-xs font-semibold text-indigo-600 hover:underline bg-transparent border-none cursor-pointer"
                                      >
                                        + Add Flip Cover
                                      </button>
                                    </div>
                                    {model.flipCover.length === 0 ? (
                                      <div className="p-4 rounded-xl border border-dashed border-gray-300 text-xs text-gray-400 text-center bg-white">
                                        No Flip Cover product added for {model.name}.
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {model.flipCover.map(renderProductCard)}
                                      </div>
                                    )}
                                  </div>

                                  {/* Decorate Me Kit Section */}
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
                                        ✨ Decorate Me Kit ({model.decorateKit.length})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => openAddProductForModel(model, 'decorate')}
                                        className="text-xs font-semibold text-purple-600 hover:underline bg-transparent border-none cursor-pointer"
                                      >
                                        + Add Decorate Me Kit
                                      </button>
                                    </div>
                                    {model.decorateKit.length === 0 ? (
                                      <div className="p-4 rounded-xl border border-dashed border-gray-300 text-xs text-gray-400 text-center bg-white">
                                        No Decorate Me Kit product added for {model.name}.
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {model.decorateKit.map(renderProductCard)}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unmatched / General Products fallback (ensures all 48+ SKUs are always accessible) */}
      {unmatchedProducts.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Other / Unlinked Products ({unmatchedProducts.length})
              </h2>
              <p className="text-xs text-gray-500">
                Products whose phoneModelId is not linked to one of the active phone models above.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {unmatchedProducts.map(renderProductCard)}
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add new product SKU</h3>
            <form onSubmit={handleCreateProduct} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Category *</label>
                  <select
                    required
                    value={newProduct.categoryId}
                    onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Model *</label>
                  <select
                    required
                    value={newProduct.phoneModelId}
                    onChange={(e) => setNewProduct({ ...newProduct, phoneModelId: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  >
                    <option value="">Select model</option>
                    {phones.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.brandId?.name ? `${p.brandId.name} ` : ''}{p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Product Name *</label>
                  <input
                    required
                    type="text"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">SKU *</label>
                  <input
                    required
                    type="text"
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={newProduct.initialQuantity}
                    onChange={(e) => setNewProduct({ ...newProduct, initialQuantity: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Low Threshold</label>
                  <input
                    type="number"
                    min="0"
                    value={newProduct.lowStockThreshold}
                    onChange={(e) => setNewProduct({ ...newProduct, lowStockThreshold: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Image URL (optional)</label>
                <input
                  type="url"
                  value={newProduct.image}
                  onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Short product description..."
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Features (comma or newline separated)
                </label>
                <textarea
                  rows={2}
                  value={newProduct.featuresText}
                  onChange={(e) => setNewProduct({ ...newProduct, featuresText: e.target.value })}
                  placeholder="e.g. 9H Hardness, Anti-Fingerprint, Precision Cut"
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Specifications (key: value per line, or JSON)
                </label>
                <textarea
                  rows={2}
                  value={newProduct.specificationsText}
                  onChange={(e) => setNewProduct({ ...newProduct, specificationsText: e.target.value })}
                  placeholder={'thickness: 0.33mm\nmaterial: Tempered Glass'}
                  className="w-full rounded-lg border border-gray-300 p-2 text-sm font-mono"
                />
              </div>

              <div className="rounded-xl border border-purple-100 bg-purple-50/40 p-3 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                  Decorate Me Kit / Style Attributes (optional)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Finish</label>
                    <select
                      value={newProduct.finish}
                      onChange={(e) => setNewProduct({ ...newProduct, finish: e.target.value })}
                      className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                    >
                      <option value="">None</option>
                      <option value="matte">Matte</option>
                      <option value="glossy">Glossy</option>
                      <option value="carbon">Carbon</option>
                      <option value="metallic">Metallic</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Theme</label>
                    <input
                      type="text"
                      value={newProduct.theme}
                      onChange={(e) => setNewProduct({ ...newProduct, theme: e.target.value })}
                      placeholder="e.g. Cyberpunk, Minimalist"
                      className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Kit Items (comma or newline separated)
                  </label>
                  <input
                    type="text"
                    value={newProduct.kitItemsText}
                    onChange={(e) => setNewProduct({ ...newProduct, kitItemsText: e.target.value })}
                    placeholder="e.g. Back Skin, Camera Ring Guard, Cleaning Kit"
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProduct(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Creating...' : 'Create product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Phone Model Modal */}
      {showAddModel && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add phone model</h3>
            <form onSubmit={handleCreateModel} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Brand *</label>
                <select
                  required
                  value={newModel.brandId}
                  onChange={(e) => setNewModel({ ...newModel, brandId: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                >
                  <option value="">Select brand</option>
                  {brands.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Model Name *</label>
                <input
                  required
                  type="text"
                  value={newModel.name}
                  onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
                  placeholder="e.g. Galaxy S25 Ultra"
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Model Image URL (optional)</label>
                <input
                  type="url"
                  value={newModel.image || ''}
                  onChange={(e) => setNewModel({ ...newModel, image: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModel(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Adding...' : 'Add model'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Edit product</h3>
            <p className="text-xs text-gray-500 font-mono mb-4">{editingProduct.sku}</p>
            <form onSubmit={handleSaveEditProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Product Name</label>
                <input
                  required
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Price (₹)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={editingProduct.price}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Image URL</label>
                <input
                  type="text"
                  value={editingProduct.image || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Features (comma or newline separated)
                </label>
                <textarea
                  rows={2}
                  value={editingProduct.featuresText || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, featuresText: e.target.value })}
                  placeholder="e.g. 9H Hardness, Anti-Fingerprint, Precision Cut"
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Specifications (key: value per line, or JSON)
                </label>
                <textarea
                  rows={2}
                  value={editingProduct.specificationsText || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, specificationsText: e.target.value })}
                  placeholder={'thickness: 0.33mm\nmaterial: Tempered Glass'}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm font-mono"
                />
              </div>
              <div className="rounded-xl border border-purple-100 bg-purple-50/40 p-3 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                  Decorate Me Kit / Style Attributes (optional)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Finish</label>
                    <select
                      value={editingProduct.finish || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, finish: e.target.value })}
                      className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                    >
                      <option value="">None</option>
                      <option value="matte">Matte</option>
                      <option value="glossy">Glossy</option>
                      <option value="carbon">Carbon</option>
                      <option value="metallic">Metallic</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Theme</label>
                    <input
                      type="text"
                      value={editingProduct.theme || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, theme: e.target.value })}
                      placeholder="e.g. Cyberpunk, Minimalist"
                      className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Kit Items (comma or newline separated)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.kitItemsText || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, kitItemsText: e.target.value })}
                    placeholder="e.g. Back Skin, Camera Ring Guard, Cleaning Kit"
                    className="w-full rounded-lg border border-gray-300 p-2 text-sm bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#4361EE] text-white text-sm font-medium border-none cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
