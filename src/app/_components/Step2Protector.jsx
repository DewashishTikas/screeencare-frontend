'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCart } from '../_context/CartContext'

// Helper to extract or synthesize modern consumer-ready features from MongoDB product document
export function extractProductFeatures(item) {
  if (!item) return []

  // 1. If explicit features array is present in MongoDB and has items, use them
  if (Array.isArray(item.features) && item.features.length > 0) {
    return item.features.filter(Boolean)
  }

  const specs = item.specifications || {}
  const name = (item.name || '').toLowerCase()
  const categoryName = (item.categoryName || item.categoryId?.name || item.category || '').toLowerCase()
  const isFlip = /flip/i.test(name) || /flip/i.test(categoryName)
  const features = []

  // 2. Synthesize rich features from specifications
  if (specs.hardness) {
    features.push(`${specs.hardness} Hardness Surface Scratch Protection`)
  }
  if (specs.coverage) {
    features.push(`${specs.coverage} Full Screen Edge Coverage`)
  }
  if (specs.installation) {
    features.push(`${specs.installation} Certified Doorstep Fitting`)
  }
  if (specs.thickness) {
    features.push(`${specs.thickness} Ultra-Thin Touch Sensitivity`)
  }
  if (specs.material) {
    features.push(`High Grade ${specs.material} Construction`)
  }
  if (specs.fit) {
    features.push(`Laser Precision ${specs.fit} Alignment`)
  }

  // 3. Fallbacks if specifications didn't fill at least 4 features
  const isDecorate =
    String(item.categoryId?._id || item.categoryId || '') === '6b10f01d44e87755d2245207' ||
    /decorate|kit/i.test(categoryName)
  if (isDecorate) {
    if (features.length < 4) {
      features.push('Precision 3M Back Skin & Camera Lens Ring')
      features.push('Residue-Free Easy Removal & Scratch Shield')
      features.push('Custom Designer Finish & Frame Trim')
      features.push('Certified Doorstep Alignment & Application')
    }
  } else if (isFlip) {
    if (features.length < 4) {
      features.push('360° Shockproof Impact & Edge Shield')
      features.push('Built-in Storage Slot for Cards & Cash')
      features.push('Hands-Free Horizontal Media Kickstand')
      features.push('Doorstep Fitting & Screen Inspection Included')
    }
  } else {
    if (features.length < 4) {
      features.push('Oleophobic Anti-Fingerprint & Smudge-Free Coating')
      features.push('99.9% HD Optical Clarity with Zero Glare')
      features.push('Bubble-Free Doorstep Precision Installation')
      features.push('Shatter-Proof Multi-Layer Safety Glass')
    }
  }

  return Array.from(new Set(features)).slice(0, 4)
}

export const PROTECTORS = [
  {
    id: 'tempered-glass',
    name: 'Tempered Glass Protector',
    category: 'tempered-glass',
    inStock: true,
    features: [
      '9H Hardness Surface Scratch Protection',
      'Edge-to-Edge Full Screen Coverage',
      '0.3 mm Ultra-Thin Touch Sensitivity',
      'Bubble-Free Certified Doorstep Fitting',
    ],
    productPrice: 449,
    installPrice: 0,
    totalPrice: 449,
    icon: 'shield',
    image: 'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/6af9e6d09e7685f5efad4a40',
    stock: { quantity: 8, isLowStock: true, inStock: true },
  },
  {
    id: 'flip-cover',
    name: 'Flip Covers & Wallet Case',
    category: 'flip-cover',
    inStock: true,
    features: [
      '360° Shockproof Impact & Edge Shield',
      'Built-in Storage Slot for Cards & Cash',
      'Hands-Free Horizontal Media Kickstand',
      'Doorstep Fitting & Inspection Included',
    ],
    productPrice: 749,
    installPrice: 0,
    totalPrice: 749,
    icon: 'cover',
    image: 'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/flip_cover_default',
    stock: { quantity: 5, isLowStock: true, inStock: true },
  },
]

export default function Step2Protector({
  selectedPhone,
  selectedCategory,
  onSelectCategory,
  selectedProtector,
  onSelectProtector,
  onNext,
  checkoutHref = '/cart?type=consumer',
}) {
  const searchParams = useSearchParams()
  const urlPhoneId = searchParams?.get('phoneId')
  const urlCategory = searchParams?.get('category')
  const targetCategory = urlCategory
    ? urlCategory.toLowerCase() === '6b10f01d44e87755d2245207' ||
      urlCategory.toLowerCase().includes('decorate') ||
      urlCategory.toLowerCase().includes('kit')
      ? '6b10f01d44e87755d2245207'
      : urlCategory.toLowerCase().includes('flip')
      ? 'flip-cover'
      : 'tempered-glass'
    : selectedCategory === 'decorate-me-kit'
    ? '6b10f01d44e87755d2245207'
    : selectedCategory || 'tempered-glass'
  const activePhoneId = urlPhoneId || selectedPhone?._id || selectedPhone?.id
  const { addToCart, updateQuantity, removeItem, itemCount, items: cartItems, subtotal: cartSubtotal } = useCart()
  const [addingId, setAddingId] = useState(null)
  const [updatingCartId, setUpdatingCartId] = useState(null)
  const [addedFeedback, setAddedFeedback] = useState({})
  const [cartError, setCartError] = useState('')
  const [toast, setToast] = useState(null)
  const [quantities, setQuantities] = useState({})
  const [cartQtyDrafts, setCartQtyDrafts] = useState({})
  const [expandedSpecsIds, setExpandedSpecsIds] = useState({})
  const [productSearch, setProductSearch] = useState('')
  const [productSort, setProductSort] = useState('featured')
  const [inStockOnly, setInStockOnly] = useState(false)

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    const list = products.filter((item) => {
      if (inStockOnly && !item.inStock) return false
      if (!q) return true
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.sku || '').toLowerCase().includes(q)
      )
    })
    if (productSort === 'price_asc') {
      return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0))
    }
    if (productSort === 'price_desc') {
      return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0))
    }
    return list
  }, [products, productSearch, productSort, inStockOnly])

  const showToast = useCallback((message, type = 'error') => {
    setToast({ message, type })
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const handleCartQtyChange = async (productId, nextQty) => {
    try {
      setCartError('')
      setUpdatingCartId(productId)
      if (nextQty <= 0) {
        await removeItem(productId)
        setAddedFeedback((prev) => {
          const copy = { ...prev }
          delete copy[productId]
          return copy
        })
      } else {
        await updateQuantity(productId, nextQty)
      }
      setCartQtyDrafts((prev) => {
        const copy = { ...prev }
        delete copy[productId]
        return copy
      })
    } catch (err) {
      const msg = err.message || 'Could not update cart quantity'
      setCartError(msg)
      showToast(msg, 'error')
    } finally {
      setUpdatingCartId(null)
    }
  }

  const getProductQty = (productId) => quantities[productId] ?? 0
  const setProductQty = (productId, rawValue, maxStock) => {
    if (rawValue === '') {
      setQuantities((prev) => ({ ...prev, [productId]: '' }))
      return
    }
    const parsed = parseInt(rawValue, 10)
    if (isNaN(parsed)) return
    const minClamped = Math.max(0, parsed)
    if (typeof maxStock === 'number' && maxStock > 0 && minClamped > maxStock) {
      showToast(`Only ${maxStock} unit(s) available in stock`, 'error')
    }
    const capped = typeof maxStock === 'number' && maxStock > 0 ? Math.min(minClamped, maxStock) : minClamped
    setQuantities((prev) => ({ ...prev, [productId]: capped }))
  }
  const adjustProductQty = (productId, delta, maxStock) => {
    const current = parseInt(quantities[productId], 10) || 0
    const nextVal = Math.max(0, current + delta)
    if (typeof maxStock === 'number' && maxStock > 0 && nextVal > maxStock) {
      showToast(`Only ${maxStock} unit(s) available in stock`, 'error')
    }
    const capped = typeof maxStock === 'number' && maxStock > 0 ? Math.min(nextVal, maxStock) : nextVal
    setQuantities((prev) => ({ ...prev, [productId]: capped }))
  }

  // Initialize products from cached localStorage if it matches current phone and category
  const [products, setProducts] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const cachedCat = localStorage.getItem('screencare_protector_category')
        const cachedPhone = localStorage.getItem('screencare_protector_phone_id')
        const cached = localStorage.getItem('screencare_protector_products')
        if (
          cached &&
          (!cachedCat || cachedCat === targetCategory) &&
          (!cachedPhone || !activePhoneId || cachedPhone === activePhoneId)
        ) {
          const list = JSON.parse(cached)
          if (Array.isArray(list) && list.length > 0) return list
        }
      } catch (e) {}
    }
    return []
  })

  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const cachedCat = localStorage.getItem('screencare_protector_category')
        const cachedPhone = localStorage.getItem('screencare_protector_phone_id')
        const cached = localStorage.getItem('screencare_protector_products')
        if (
          cached &&
          (!cachedCat || cachedCat === targetCategory) &&
          (!cachedPhone || !activePhoneId || cachedPhone === activePhoneId)
        ) {
          const list = JSON.parse(cached)
          if (Array.isArray(list) && list.length > 0) return false
        }
      } catch (e) {}
    }
    return true
  })
  const [error, setError] = useState(null)

  // Image preview & interactive zoom modal state
  const [previewProduct, setPreviewProduct] = useState(null)
  const [previewImageIndex, setPreviewImageIndex] = useState(0)
  const [zoomScale, setZoomScale] = useState(1)

  const handleOpenPreview = (product, imgIndex = 0) => {
    setPreviewProduct(product)
    setPreviewImageIndex(imgIndex)
    setZoomScale(1)
  }

  const handleClosePreview = () => {
    setPreviewProduct(null)
    setZoomScale(1)
  }

  const handleToggleZoom = () => {
    setZoomScale((prev) => (prev > 1.2 ? 1 : 2))
  }

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(prev + 0.5, 3))
  }

  const handleZoomOut = () => {
    setZoomScale((prev) => Math.max(prev - 0.5, 1))
  }

  // Keyboard accessibility: Close preview on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && previewProduct) {
        handleClosePreview()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [previewProduct])

  // Resolve phone from props or localStorage
  const activePhone = selectedPhone || (() => {
    if (typeof window !== 'undefined') {
      try {
        const s = localStorage.getItem('screencare_selected_phone')
        if (s) return JSON.parse(s)
      } catch (e) {}
    }
    return null
  })()

  const currentPhoneName = activePhone
    ? `${activePhone.brand || ''} ${activePhone.model || ''}`.trim()
    : 'Selected Device'

  // Fetch products from backend for this phone and category (URL params take priority)
  const fetchProducts = useCallback(async () => {
    let phoneId = urlPhoneId || selectedPhone?._id || selectedPhone?.id
    if (!phoneId && typeof window !== 'undefined') {
      try {
        const savedPhone = localStorage.getItem('screencare_selected_phone')
        if (savedPhone) {
          const parsed = JSON.parse(savedPhone)
          phoneId = parsed._id || parsed.id
        }
      } catch (e) {}
    }

    if (!phoneId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const backendUrl = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'
      const currentCat = targetCategory || 'tempered-glass'
      const catParam = `?category=${encodeURIComponent(currentCat)}`

      const res = await fetch(`${backendUrl}/phone/${phoneId}/accessories${catParam}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok) {
        throw new Error(`Failed to load products (${res.status})`)
      }

      const json = await res.json()
      const list = Array.isArray(json) ? json : json.data || []

      // Normalize products with images, specifications, pricing and stock info
      const normalized = list.map((item) => {
        const isFlip = /flip/i.test(item.name || item.categoryId?.name)
        const defaultImg = isFlip
          ? 'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/flip_cover_default'
          : 'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/6af9e6d09e7685f5efad4a40'

        // Prioritize actual image sent by backend in the tempered glass and flip cover
        const primaryImage =
          (item.image && typeof item.image === 'string' && !item.image.includes('unsplash.com') ? item.image.trim() : null) ||
          (Array.isArray(item.images) && item.images.length > 0 && !item.images[0].includes('unsplash.com') ? item.images[0].trim() : null) ||
          item.image ||
          defaultImg

        const price = typeof item.price === 'number' ? item.price : 449

        const rawStock = item.stock || {}
        const quantity =
          typeof rawStock.quantity === 'number'
            ? rawStock.quantity
            : typeof rawStock.availableQuantity === 'number'
            ? rawStock.availableQuantity
            : 8

        const isLowStock = quantity < 10

        const itemFeatures = extractProductFeatures(item)

        return {
          id: item._id || item.id,
          _id: item._id || item.id,
          name: item.name || (isFlip ? 'Premium Wallet Flip Cover' : '9H HD Tempered Glass Protector'),
          sku: item.sku || (isFlip ? 'FC-PRO-CASE' : 'TG-PRO-GLASS'),
          description:
            item.description ||
            (isFlip
              ? 'Durable 360° drop protection with built-in card slots and kickstand.'
              : 'Ultra-tough 9H scratch-resistant glass with crystal-clear high definition display.'),
          price,
          productPrice: price,
          installPrice: 0,
          totalPrice: price,
          images: Array.isArray(item.images) && item.images.length > 0 ? item.images : [primaryImage],
          image: primaryImage,
          categoryName:
            item.categoryId?.name ||
            (targetCategory === '6b10f01d44e87755d2245207'
              ? 'Decorate Me Kit'
              : isFlip
                ? 'Flip Cover'
                : 'Tempered Glass'),
          vendorName: item.vendorId?.businessName || item.vendorName || null,
          vendorLocation:
            [item.vendorId?.city, item.vendorId?.state].filter(Boolean).join(', ') || null,
          specifications: item.specifications || {},
          features: itemFeatures,
          rating: item.rating || { average: 4.8, count: 0 },
          stock: {
            ...rawStock,
            quantity,
            availableQuantity: quantity,
            isLowStock,
            inStock: quantity > 0,
          },
          inStock: quantity > 0,
        }
      })

      setProducts(normalized)

      // Save normalized product list in localStorage
      if (typeof window !== 'undefined' && normalized.length > 0) {
        localStorage.setItem('screencare_protector_products', JSON.stringify(normalized))
        localStorage.setItem('screencare_protector_category', currentCat)
        localStorage.setItem('screencare_protector_phone_id', phoneId)
      }

      // Preserve existing selectedProtector if it matches the new category & phone, or select first
      let currentProtector = selectedProtector
      if (!currentProtector && typeof window !== 'undefined') {
        try {
          const s = localStorage.getItem('screencare_selected_protector')
          if (s) currentProtector = JSON.parse(s)
        } catch (e) {}
      }

      if (normalized.length > 0) {
        const targetId = currentProtector?._id || currentProtector?.id
        const found = targetId
          ? normalized.find((p) => (p._id || p.id) === targetId)
          : null

        if (found) {
          onSelectProtector(found)
          if (typeof window !== 'undefined') {
            localStorage.setItem('screencare_selected_protector', JSON.stringify(found))
          }
        } else {
          // Changed product/phone from previous page -> automatically select the first matching accessory
          onSelectProtector(normalized[0])
          if (typeof window !== 'undefined') {
            localStorage.setItem('screencare_selected_protector', JSON.stringify(normalized[0]))
          }
        }
      } else {
        onSelectProtector?.(null)
        if (typeof window !== 'undefined') {
          localStorage.removeItem('screencare_protector_products')
          localStorage.removeItem('screencare_selected_protector')
        }
      }
    } catch (err) {
      console.error('Error fetching accessories for phone:', err)
      if (products.length === 0) {
        setError('Failed to fetch accessories from server. Please retry.')
      }
    } finally {
      setLoading(false)
    }
  }, [urlPhoneId, targetCategory, selectedPhone, selectedCategory, onSelectProtector])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleSelectProduct = (item) => {
    onSelectProtector(item)
    if (typeof window !== 'undefined') {
      localStorage.setItem('screencare_selected_protector', JSON.stringify(item))
    }
  }

  const handleAddToCart = async (e, item) => {
    e.stopPropagation()
    const productId = item._id || item.id
    if (!productId) return
    const isAlreadyInCart = addedFeedback[productId] || cartItems.some((ci) => ci.productId === productId)
    if (isAlreadyInCart || addingId === productId) return
    const qty = parseInt(getProductQty(productId), 10) || 0
    if (qty <= 0) return
    if (typeof item.availableQuantity === 'number' && item.availableQuantity >= 0 && qty > item.availableQuantity) {
      const msg =
        item.availableQuantity === 0
          ? `${item.name} is currently out of stock`
          : `Only ${item.availableQuantity} unit(s) available in stock for ${item.name}`
      setCartError(msg)
      showToast(msg, 'error')
      return
    }
    try {
      setCartError('')
      setAddingId(productId)
      await addToCart(productId, qty)
      setAddedFeedback((prev) => ({ ...prev, [productId]: true }))
    } catch (err) {
      if (err?.requiresAuth) return
      const msg = err.message || 'Could not add item to cart'
      setCartError(msg)
      showToast(msg, 'error')
    } finally {
      setAddingId(null)
    }
  }

  const handleContinue = async () => {
    if (selectedProtector && typeof window !== 'undefined') {
      localStorage.setItem('screencare_selected_protector', JSON.stringify(selectedProtector))
      if (itemCount === 0) {
        const productId = selectedProtector._id || selectedProtector.id
        if (productId) {
          try {
            await addToCart(productId, 1)
          } catch {}
        }
      }
    }
    onNext()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.4 }}
      className="max-w-[1050px] mx-auto pt-10 pb-28 px-6 font-sans text-gray-800"
    >
      {/* ── Stock / Error Toast Notification ── */}
      {toast && (
        <div
          role="alert"
          className={`fixed top-20 right-4 z-50 max-w-sm text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 text-xs sm:text-sm font-bold ${
            toast.type === 'info' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          <span className="shrink-0">{toast.type === 'info' ? '✓' : '⚠️'}</span>
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-white/80 hover:text-white bg-transparent border-none cursor-pointer font-bold text-base leading-none p-0"
            aria-label="Close notification"
          >
            ×
          </button>
        </div>
      )}
      {/* ── Section Header (Enlarged fonts) ── */}
      <div className="mb-7">
        <span className="block text-xs sm:text-sm font-extrabold tracking-wider text-[#4361EE] uppercase mb-2">
          FOR {currentPhoneName.toUpperCase()}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight mb-2.5 font-heading">
          Choose your protection
        </h1>
        <p className="text-base sm:text-lg text-gray-600 font-normal">
          Showing verified compatible accessories fetched directly for your {currentPhoneName}.
        </p>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm sm:text-base flex items-center justify-between mb-6 shadow-xs">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchProducts}
            className="text-xs sm:text-sm font-semibold px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg transition-colors cursor-pointer border-none"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── 2-Column Content ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 mb-8">
        {/* Left Column: Product Options (2 cols wide) */}
        <div className="lg:col-span-2 space-y-5">
          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl p-6 border border-gray-200 animate-pulse flex items-center gap-5"
                >
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-gray-200 shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-gray-200 rounded w-1/3" />
                    <div className="h-6 bg-gray-200 rounded w-2/3" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && products.length === 0 && (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3 text-gray-400">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">No items available</h3>
              <p className="text-sm text-gray-500 mb-4">
                No items are currently available for this phone model and category.
              </p>
              <button
                type="button"
                onClick={fetchProducts}
                className="text-sm font-semibold px-5 py-2.5 bg-[#4361EE] text-white rounded-xl hover:bg-[#3451de] border-none cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Product Cards List */}
          {!loading && products.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 bg-white rounded-2xl border border-gray-200 p-3 shadow-2xs">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter accessories by name or SKU..."
                className="flex-1 min-w-[180px] rounded-xl border border-gray-200 px-3 py-1.5 text-xs sm:text-sm outline-none focus:border-[#4361EE]"
              />
              <select
                value={productSort}
                onChange={(e) => setProductSort(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                In Stock Only
              </label>
            </div>
          )}

          {!loading &&
            filteredProducts.map((item) => {
              const isBusinessOrder = checkoutHref.includes('type=business')
              const stockQty = item.stock?.quantity ?? item.stock?.availableQuantity ?? 50
              const isLowStock = isBusinessOrder
                ? stockQty < 10 && stockQty > 0
                : stockQty <= 5 && stockQty > 0
              const featuresList =
                Array.isArray(item.features) && item.features.length > 0
                  ? item.features
                  : extractProductFeatures(item)

              // Filter specifications to customer-relevant specs
              const filteredSpecs = Object.entries(item.specifications || {}).filter(
                ([k]) => !/^(pricingBasis|compatibility)$/i.test(k)
              )

              return (
                <div
                  key={item.id}
                  className="relative rounded-3xl p-6 sm:p-7 md:p-8 border transition-all duration-200 select-none group bg-white border-gray-200/90 hover:border-gray-300 hover:shadow-[0_8px_25px_rgba(0,0,0,0.05)]"
                >
                  {/* Top Bar: Badges, SKU, Stock, and Select State */}
                  <div className="flex items-center justify-between gap-3 flex-wrap mb-4 pb-3 border-b border-gray-150/70">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Category Pill */}
                      <span className="text-xs font-bold tracking-wider uppercase bg-[#4361EE]/10 text-[#4361EE] px-3 py-1 rounded-full border border-[#4361EE]/20">
                        {item.categoryName}
                      </span>

                      {/* SKU Monospace Tag */}
                      {item.sku && (
                        <span className="text-[11px] font-mono font-semibold text-gray-500 bg-gray-100/90 px-2.5 py-1 rounded-md border border-gray-200/70">
                          SKU: {item.sku}
                        </span>
                      )}

                      {/* Stock Status Badge */}
                      {isLowStock ? (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          ⚡ Only {stockQty} left in stock!
                        </span>
                      ) : item.inStock ? (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          {isBusinessOrder ? `In Stock (${stockQty} units)` : 'In Stock'}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          Out of stock
                        </span>
                      )}
                    </div>

                    {/* Active Selected Pill */}
                   </div>

                  {/* Middle Content: Image + Details */}
                  <div className="flex flex-col sm:flex-row items-start gap-6 mb-5">
                    {/* Left Column: Product Image + Star Rating Below Image */}
                    <div className="flex flex-col items-center shrink-0 gap-2 w-36 sm:w-44">
                      {/* Modern Product Image Container with Zoom Preview Trigger */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenPreview(item)
                        }}
                        className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl bg-white border border-gray-200/80 p-3 flex items-center justify-center relative overflow-hidden shadow-2xs group/img cursor-zoom-in hover:border-[#4361EE] hover:shadow-md transition-all"
                        title="Click to preview & zoom"
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={170}
                          height={170}
                          className="w-full h-full object-contain group-hover/img:scale-105 transition-transform duration-300"
                          unoptimized
                        />
                        {/* Hover Zoom Overlay Pill */}
                        <div className="absolute inset-0 bg-black/35 backdrop-blur-[1.5px] opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-gray-900 text-xs font-bold shadow-lg">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="11" cy="11" r="8" />
                              <line x1="21" y1="21" x2="16.65" y2="16.65" />
                              <line x1="11" y1="8" x2="11" y2="14" />
                              <line x1="8" y1="11" x2="14" y2="11" />
                            </svg>
                            <span>Preview & Zoom</span>
                          </span>
                        </div>
                        <span className="absolute bottom-2 left-2 text-[10px] font-bold text-gray-500 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded border border-gray-200/60 shadow-2xs">
                          100% Genuine
                        </span>
                        {Array.isArray(item.images) && item.images.length > 1 && (
                          <span className="absolute top-2 right-2 text-[10px] font-bold text-[#102A56] bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
                            {item.images.length} photos
                          </span>
                        )}
                      </div>

                      {/* Vendor Detail Above Rating */}
                      {item.vendorName && (
                        <div className="w-full rounded-xl bg-blue-50/80 border border-blue-200/80 px-2.5 py-1.5 text-center mt-0.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                            Verified Seller
                          </div>
                          <div className="text-xs font-extrabold text-[#102A56] truncate" title={item.vendorName}>
                            {item.vendorName}
                          </div>
                          {item.vendorLocation && (
                            <div className="text-[10px] font-medium text-slate-500 truncate">
                              {item.vendorLocation}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Star Rating & Reviews Link Below Image */}
                      <Link
                        href={`/products/${item._id}/reviews`}
                        onClick={(e) => e.stopPropagation()}
                        className="group flex flex-col items-center gap-1 text-center mt-1 no-underline rounded-lg px-2 py-1 hover:bg-blue-50/70 transition-colors"
                        title="View and write product reviews"
                      >
                        <div className="inline-flex items-center gap-1" aria-label={`Rated ${Number(item.rating?.average ?? 4.8).toFixed(1)} out of 5`}>
                          {[1, 2, 3, 4, 5].map((star) => {
                            const avg = Number(item.rating?.average ?? 4.8)
                            const filled = star <= Math.round(avg)
                            return (
                              <span
                                key={star}
                                aria-hidden="true"
                                className={`text-2xl leading-none ${
                                  filled ? 'text-amber-400' : 'text-gray-300'
                                }`}
                              >
                                ★
                              </span>
                            )
                          })}
                        </div>
                        <div className="text-sm font-bold text-gray-800 group-hover:text-[#4361EE] transition-colors">
                          {Number(item.rating?.average ?? 4.8).toFixed(1)}{' '}
                          <span className="text-xs text-gray-400 group-hover:text-[#4361EE] font-medium">
                            ({item.rating?.count ?? 0}) · Reviews
                          </span>
                        </div>
                      </Link>
                    </div>

                    {/* Product Heading & Description */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                        <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-snug font-heading group-hover:text-[#4361EE] transition-colors">
                          {item.name}
                        </h3>
                        {item.vendorName && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#2563EB] border border-blue-200">
                            Sold by {item.vendorName}
                          </span>
                        )}
                      </div>

                      <p className="text-sm sm:text-base text-gray-600 mb-3 leading-relaxed">
                        {item.description}
                      </p>

                      {/* ── Key Features with Modern Check Marks (4 visible initially, View More for rest + specs) ── */}
                      {(() => {
                        const productKey = item._id || item.id
                        const isExpanded = Boolean(expandedSpecsIds[productKey])
                        const visibleFeatures = isExpanded ? featuresList : featuresList.slice(0, 4)
                        const hasMoreContent = featuresList.length > 4 || filteredSpecs.length > 0

                        return (
                          <>
                            <div className="mt-3.5 mb-3">
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 block mb-2">
                                Key Features &amp; Highlights
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {visibleFeatures.map((feat, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center gap-2.5 bg-gray-50/80 hover:bg-gray-100/70 p-2.5 rounded-xl border border-gray-150 transition-colors"
                                  >
                                    <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                                        <path
                                          d="M3.5 8.5L6.5 11.5L12.5 5.5"
                                          stroke="currentColor"
                                          strokeWidth="2.5"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </div>
                                    <span className="text-xs sm:text-sm font-semibold text-gray-800 leading-tight">
                                      {feat}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {isExpanded && filteredSpecs.length > 0 && (
                              <div className="mb-3 pt-1">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 block mb-2">
                                  Specifications
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {filteredSpecs.map(([key, val]) => (
                                    <span
                                      key={key}
                                      className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gray-100/90 text-gray-700 px-2.5 py-1 rounded-lg border border-gray-200/60"
                                    >
                                      <span className="text-gray-400 capitalize">{key}:</span>
                                      <span className="text-gray-900">{String(val)}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {hasMoreContent && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setExpandedSpecsIds((prev) => ({
                                    ...prev,
                                    [productKey]: !prev[productKey],
                                  }))
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-[#1d4ed8] bg-blue-50/70 hover:bg-blue-100/70 px-3 py-1.5 rounded-lg border border-blue-200/70 cursor-pointer transition-colors"
                              >
                                <span>
                                  {isExpanded
                                    ? 'View less'
                                    : `View more${
                                        featuresList.length > 4 || filteredSpecs.length > 0
                                          ? ' (features & specifications)'
                                          : ''
                                      }`}
                                </span>
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                >
                                  <polyline points="6 9 12 15 18 9" />
                                </svg>
                              </button>
                            )}
                          </>
                        )
                      })()}
                    </div>
                  </div>

                  {/* Pricing & Selection Footer */}
                  <div className="border-t border-gray-150/70 pt-4 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-heading">
                          ₹{item.price}
                        </span>

                      </div>
                      <span className="text-xs text-gray-500 font-medium block mt-0.5">
                        Doorstep installation & screen inspection included • 0 hidden fees
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {(() => {
                        const productId = item._id || item.id
                        const currentQty = parseInt(getProductQty(productId), 10) || 0
                        const isAdded = Boolean(
                          addedFeedback[productId] || cartItems.some((ci) => ci.productId === productId)
                        )
                        const isAdding = addingId === productId
                        return (
                          <>
                            {item.inStock && (
                              <div
                                className="inline-flex items-center border border-gray-200 rounded-xl bg-gray-50 overflow-hidden"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    adjustProductQty(productId, -1, item.availableQuantity)
                                  }}
                                  disabled={currentQty <= 0}
                                  className="w-8 h-9 flex items-center justify-center text-sm font-bold text-gray-700 hover:bg-gray-200/70 bg-transparent border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  aria-label="Decrease quantity"
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.availableQuantity > 0 ? item.availableQuantity : undefined}
                                  value={quantities[productId] ?? 0}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    setProductQty(productId, e.target.value, item.availableQuantity)
                                  }
                                  onBlur={(e) => {
                                    if (!e.target.value || parseInt(e.target.value, 10) < 0) {
                                      setProductQty(productId, '0', item.availableQuantity)
                                    }
                                  }}
                                  aria-label="Stock quantity"
                                  className="w-12 h-9 text-center text-sm font-extrabold text-gray-900 bg-transparent border-x border-gray-200 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    adjustProductQty(productId, 1, item.availableQuantity)
                                  }}
                                  disabled={
                                    typeof item.availableQuantity === 'number' &&
                                    item.availableQuantity > 0 &&
                                    currentQty >= item.availableQuantity
                                  }
                                  className="w-8 h-9 flex items-center justify-center text-sm font-bold text-gray-700 hover:bg-gray-200/70 bg-transparent border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            )}
                            <button
                              type="button"
                              disabled={!item.inStock || isAdding || isAdded || currentQty <= 0}
                              onClick={isAdded ? undefined : (e) => handleAddToCart(e, item)}
                              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-none text-white shadow-sm ${
                                isAdded
                                  ? 'bg-emerald-600 cursor-default'
                                  : 'bg-[#4361EE] hover:bg-[#3451de] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                              }`}
                            >
                              {isAdding ? (
                                <span>Adding...</span>
                              ) : isAdded ? (
                                <span>✓ Added to Cart</span>
                              ) : (
                                <span>+ Add to Cart</span>
                              )}
                            </button>
                          </>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              )
            })}

          {cartError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between">
              <span>{cartError}</span>
              <button
                type="button"
                onClick={() => setCartError('')}
                className="text-red-500 font-bold bg-transparent border-none cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {itemCount > 0 && (
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex items-center justify-between gap-3 flex-wrap">
              <span className="text-sm font-semibold text-gray-800">
                You have <strong className="text-[#4361EE]">{itemCount}</strong> item{itemCount > 1 ? 's' : ''} in your cart.
              </span>
            </div>
          )}
        </div>

        {/* Right Column: Your Cart Summary Box with Scrollbar & Full Details */}
        <div>
          <div className="bg-white border border-gray-200/90 rounded-3xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-4 sticky top-24 max-h-[calc(100vh-7rem)] flex flex-col">
            <div className="flex items-center justify-between pb-1 shrink-0">
              <h4 className="text-base sm:text-lg font-bold text-gray-900 m-0">
                Your Cart ({itemCount})
              </h4>
              {itemCount > 0 && (
                <span className="text-sm font-extrabold text-[#4361EE]">
                  ₹{cartSubtotal.toLocaleString('en-IN')}
                </span>
              )}
            </div>

            {/* Scrollable Cart Items List with Full Details */}
            <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-150 space-y-3 overflow-y-auto max-h-[420px] pr-2 flex-1">
              <div className="text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                Added to Cart
              </div>
              {cartItems.length === 0 ? (
                <p className="text-xs text-gray-500 m-0">
                  No accessories in cart yet. Click <strong>+ Add to Cart</strong> on any product.
                </p>
              ) : (
                <div className="space-y-3">
                  {cartItems.map((ci) => {
                    const imgSrc =
                      ci.image ||
                      (Array.isArray(ci.images) && ci.images[0]) ||
                      'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/6af9e6d09e7685f5efad4a40'
                    return (
                      <div
                        key={ci.productId}
                        className="bg-white rounded-xl p-3 border border-gray-200/80 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200/70 p-1 shrink-0 flex items-center justify-center">
                            <Image
                              src={imgSrc}
                              alt={ci.name}
                              width={44}
                              height={44}
                              className="w-full h-full object-contain"
                              unoptimized
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-gray-900 leading-snug m-0">
                              {ci.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {ci.category?.name && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-[#4361EE]">
                                  {ci.category.name}
                                </span>
                              )}
                              {ci.sku && (
                                <span className="text-[10px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                                  {ci.sku}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {ci.description && (
                          <p className="text-[11px] text-gray-500 leading-relaxed m-0">
                            {ci.description}
                          </p>
                        )}

                        {ci.phoneModel?.name && (
                          <p className="text-[11px] font-medium text-gray-600 m-0">
                            📱 {ci.phoneModel.brandId?.name ? `${ci.phoneModel.brandId.name} ` : ''}
                            {ci.phoneModel.name}
                          </p>
                        )}

                        <div className="pt-1.5 border-t border-gray-100 flex items-center justify-between text-xs gap-2">
                          <div className="inline-flex items-center border border-gray-200 rounded-lg bg-gray-50 overflow-hidden">
                            <button
                              type="button"
                              disabled={updatingCartId === ci.productId}
                              onClick={() => handleCartQtyChange(ci.productId, ci.quantity - 1)}
                              className="w-6 h-6 flex items-center justify-center font-bold text-gray-700 hover:bg-gray-200/70 bg-transparent border-none cursor-pointer disabled:opacity-40"
                              aria-label="Decrease cart quantity"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={1}
                              disabled={updatingCartId === ci.productId}
                              value={cartQtyDrafts[ci.productId] ?? ci.quantity}
                              onChange={(e) =>
                                setCartQtyDrafts((prev) => ({ ...prev, [ci.productId]: e.target.value }))
                              }
                              onBlur={(e) => {
                                const val = parseInt(e.target.value, 10)
                                if (!isNaN(val) && val !== ci.quantity) {
                                  handleCartQtyChange(ci.productId, val)
                                } else {
                                  setCartQtyDrafts((prev) => {
                                    const copy = { ...prev }
                                    delete copy[ci.productId]
                                    return copy
                                  })
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.currentTarget.blur()
                                }
                              }}
                              aria-label="Cart item quantity"
                              className="w-10 h-6 text-center text-xs font-bold text-gray-900 bg-transparent border-x border-gray-200 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              disabled={updatingCartId === ci.productId}
                              onClick={() => handleCartQtyChange(ci.productId, ci.quantity + 1)}
                              className="w-6 h-6 flex items-center justify-center font-bold text-gray-700 hover:bg-gray-200/70 bg-transparent border-none cursor-pointer disabled:opacity-40"
                              aria-label="Increase cart quantity"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-extrabold text-[#4361EE]">
                            ₹{ci.lineTotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {itemCount > 0 && (
              <div className="pt-2 border-t border-gray-100 shrink-0">
                <div className="flex justify-between text-sm font-extrabold text-gray-900">
                  <span>Subtotal</span>
                  <span className="text-[#4361EE]">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Floating Sticky Bottom Cart Bar ── */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-[0_-4px_24px_rgba(0,0,0,0.09)] py-3 px-4 sm:px-6">
          <div className="max-w-[1050px] mx-auto flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider">
                  Cart Ready
                </span>
              </div>
              <div className="text-sm sm:text-base font-extrabold text-gray-900 truncate">
                {itemCount} item{itemCount > 1 ? 's' : ''} in cart
                <span className="ml-2 text-[#4361EE]">
                  ₹{cartSubtotal}
                </span>
              </div>
            </div>

            <Link
              href={checkoutHref}
              className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 bg-[#4361EE] hover:bg-[#3451de] text-white rounded-xl font-bold text-sm sm:text-base shadow-[0_2px_12px_rgba(67,97,238,0.35)] hover:-translate-y-0.5 transition-all no-underline shrink-0"
            >
              <span>Go to Cart &amp; Checkout</span>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8H13M13 8L9 4M13 8L9 12"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      )}
      {/* ── Image Preview & Interactive Zoom Lightbox with Mini Animation ── */}
      <AnimatePresence>
        {previewProduct && (
          <motion.div
            key="preview-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            onClick={handleClosePreview}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            {/* Modal Dialog with Mini Pop/Spring Opening Animation */}
            <motion.div
              key="preview-modal"
              initial={{ opacity: 0, scale: 0.86, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.86, y: 18 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-[660px] w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100 relative"
            >
              {/* Modal Top Header */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/70">
                <div className="flex items-center gap-2.5 min-w-0 pr-4">
                  <span className="text-xs font-bold tracking-wider uppercase bg-[#4361EE]/10 text-[#4361EE] px-2.5 py-0.5 rounded-md shrink-0">
                    {previewProduct.categoryName || 'Accessory'}
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-gray-900 truncate m-0 font-heading">
                    {previewProduct.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="w-8 h-8 rounded-full bg-gray-200/80 hover:bg-gray-300 text-gray-700 flex items-center justify-center transition-colors cursor-pointer border-none shrink-0"
                  title="Close preview (Esc)"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M3 3L13 13M13 3L3 13"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Main Zoom Canvas Area */}
              <div className="relative flex-1 min-h-[320px] sm:min-h-[420px] max-h-[480px] bg-gradient-to-b from-gray-50/60 to-gray-100/40 flex items-center justify-center overflow-hidden p-6 select-none">
                {Array.isArray(previewProduct.images) && previewProduct.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setPreviewImageIndex((prev) =>
                          prev === 0 ? previewProduct.images.length - 1 : prev - 1
                        )
                        setZoomScale(1)
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 border border-gray-200 shadow-md flex items-center justify-center text-gray-700 hover:bg-gray-100 cursor-pointer"
                      aria-label="Previous photo"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setPreviewImageIndex((prev) =>
                          prev === previewProduct.images.length - 1 ? 0 : prev + 1
                        )
                        setZoomScale(1)
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 border border-gray-200 shadow-md flex items-center justify-center text-gray-700 hover:bg-gray-100 cursor-pointer"
                      aria-label="Next photo"
                    >
                      ›
                    </button>
                    <span className="absolute top-3 right-4 z-10 rounded-full bg-white/90 border border-gray-200 px-2.5 py-0.5 text-[11px] font-bold text-gray-700 shadow-2xs">
                      {previewImageIndex + 1} / {previewProduct.images.length}
                    </span>
                  </>
                )}
                <div
                  onClick={handleToggleZoom}
                  className={`relative w-full h-full max-w-[380px] max-h-[380px] flex items-center justify-center transition-transform duration-200 ease-out ${
                    zoomScale > 1.2 ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                  style={{
                    transform: `scale(${zoomScale})`,
                  }}
                  title={zoomScale > 1.2 ? 'Click to zoom out' : 'Click to zoom in'}
                >
                  <Image
                    src={
                      (Array.isArray(previewProduct.images) && previewProduct.images.length > 0
                        ? previewProduct.images[previewImageIndex] || previewProduct.images[0]
                        : previewProduct.image) || previewProduct.image
                    }
                    alt={previewProduct.name}
                    width={380}
                    height={380}
                    className="max-w-full max-h-full object-contain pointer-events-none drop-shadow-md"
                    unoptimized
                  />
                </div>

                {/* Floating Interactive Zoom Controls Bar */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md border border-gray-200/90 rounded-full px-3.5 py-1.5 shadow-lg flex items-center gap-2 text-xs font-bold text-gray-700">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleZoomOut()
                    }}
                    disabled={zoomScale <= 1}
                    className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed border-none bg-transparent cursor-pointer"
                    title="Zoom Out (-)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setZoomScale(1)
                    }}
                    className="px-2 py-0.5 rounded-md hover:bg-gray-100 font-mono transition-colors border-none bg-transparent cursor-pointer text-xs font-bold text-gray-800"
                    title="Reset Zoom"
                  >
                    {Math.round(zoomScale * 100)}%
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleZoomIn()
                    }}
                    disabled={zoomScale >= 3}
                    className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed border-none bg-transparent cursor-pointer"
                    title="Zoom In (+)"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </button>

                  <span className="text-[11px] text-gray-400 font-normal border-l border-gray-200 pl-2 hidden sm:inline">
                    Click image to toggle 2x
                  </span>
                </div>
              </div>

              {/* Multiple Thumbnails Strip (if product has multiple images) */}
              {Array.isArray(previewProduct.images) && previewProduct.images.length > 1 && (
                <div className="flex items-center justify-center gap-2.5 px-6 py-2.5 bg-gray-50/60 border-t border-gray-100 overflow-x-auto">
                  {previewProduct.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPreviewImageIndex(idx)
                        setZoomScale(1)
                      }}
                      className={`w-12 h-12 rounded-xl p-1 bg-white border transition-all cursor-pointer overflow-hidden ${
                        previewImageIndex === idx
                          ? 'border-[#4361EE] ring-2 ring-[#4361EE]/20 shadow-xs'
                          : 'border-gray-200 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <Image
                        src={img}
                        alt=""
                        width={40}
                        height={40}
                        className="w-full h-full object-contain"
                        unoptimized
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Modal Bottom Footer: Pricing & Select CTA */}
              <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-gray-100 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-gray-900 font-heading">
                    ₹{previewProduct.totalPrice || previewProduct.price}
                  </div>
                  <div className="text-xs text-gray-500 font-medium">
                    Doorstep installation included
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectProduct(previewProduct)
                    handleClosePreview()
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold shadow-md transition-all border-none cursor-pointer flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 5.5"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Select This Protection</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
