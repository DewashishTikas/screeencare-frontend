'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from './AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const CartContext = createContext({
  customerType: 'consumer',
  items: [],
  itemCount: 0,
  subtotal: 0,
  allInStock: true,
  freeSticker: null,
  promotionalOffer: null,
  loading: false,
  setCartCustomerType: () => {},
  refreshCart: async () => {},
  addToCart: async () => {},
  claimFreeSticker: async () => {},
  updateQuantity: async () => {},
  removeItem: async () => {},
  clearCart: async () => {},
})

function getStoredCustomerType() {
  if (typeof window === 'undefined') return 'consumer'
  return localStorage.getItem('screencare_order_type') === 'business' ? 'business' : 'consumer'
}

export function CartProvider({ children }) {
  const router = useRouter()
  const { user } = useAuth()
  const [authPromptOpen, setAuthPromptOpen] = useState(false)
  const [customerType, setCustomerTypeState] = useState(getStoredCustomerType)
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: 0,
    allInStock: true,
    freeSticker: null,
    promotionalOffer: null,
  })
  const [loading, setLoading] = useState(false)

  const setCartCustomerType = useCallback((nextType) => {
    const resolved = nextType === 'business' ? 'business' : 'consumer'
    if (typeof window !== 'undefined') {
      localStorage.setItem('screencare_order_type', resolved)
    }
    setCustomerTypeState(resolved)
  }, [])

  const refreshCart = useCallback(async (overrideType) => {
    const activeType = overrideType || getStoredCustomerType() || customerType
    if (!user) {
      setCart({ items: [], itemCount: 0, subtotal: 0, allInStock: true, freeSticker: null, promotionalOffer: null })
      return
    }
    try {
      setLoading(true)
      const res = await fetch(`${BACKEND_URL}/cart?customerType=${encodeURIComponent(activeType)}`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
      })
      if (res.ok) {
        const json = await res.json()
        if (json.data) {
          setCart({
            ...json.data,
            items: Array.isArray(json.data.items) ? [...json.data.items].reverse() : [],
          })
        }
      }
    } catch (err) {
      console.warn('Could not load cart:', err)
    } finally {
      setLoading(false)
    }
  }, [user, customerType])

  useEffect(() => {
    const t = setTimeout(() => refreshCart(customerType), 0)
    return () => clearTimeout(t)
  }, [refreshCart, customerType])

  const addToCart = useCallback(
    async (productId, quantity = 1, overrideType) => {
      if (!user) {
        setAuthPromptOpen(true)
        const err = new Error('Please sign up to add items to your cart.')
        err.requiresAuth = true
        throw err
      }
      const activeType = overrideType || getStoredCustomerType() || customerType
      const res = await fetch(`${BACKEND_URL}/cart/add`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity, customerType: activeType }),
      })
      const json = await res.json().catch(() => ({}))
      if (res.status === 401) {
        setAuthPromptOpen(true)
        const err = new Error('Please sign up to add items to your cart.')
        err.requiresAuth = true
        throw err
      }
      if (!res.ok) {
        throw new Error(json.error || 'Failed to add to cart')
      }
      await refreshCart(activeType)
      return json
    },
    [user, refreshCart, customerType]
  )

  const claimFreeSticker = useCallback(
    async (stickerId, overrideType = 'consumer') => {
      if (!user) {
        setAuthPromptOpen(true)
        const err = new Error('Please sign up to add items to your cart.')
        err.requiresAuth = true
        throw err
      }
      const activeType = overrideType === 'business' ? 'business' : 'consumer'
      const res = await fetch(`${BACKEND_URL}/offers/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stickerId, customerType: activeType }),
      })
      const json = await res.json().catch(() => ({}))
      if (res.status === 401) {
        setAuthPromptOpen(true)
        const err = new Error('Please sign up to add items to your cart.')
        err.requiresAuth = true
        throw err
      }
      if (!res.ok) {
        const err = new Error(json.error || 'Failed to claim free sticker')
        err.offerCancelled = Boolean(json.offerCancelled || res.status === 409)
        throw err
      }
      await refreshCart(activeType)
      return json
    },
    [user, refreshCart]
  )

  const updateQuantity = useCallback(
    async (productId, quantity, overrideType) => {
      const activeType = overrideType || getStoredCustomerType() || customerType
      const res = await fetch(`${BACKEND_URL}/cart/items/${productId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity, customerType: activeType }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update quantity')
      }
      await refreshCart(activeType)
      return json
    },
    [refreshCart, customerType]
  )

  const removeItem = useCallback(
    async (productId, overrideType) => {
      const activeType = overrideType || getStoredCustomerType() || customerType
      const res = await fetch(
        `${BACKEND_URL}/cart/items/${productId}?customerType=${encodeURIComponent(activeType)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to remove item')
      }
      await refreshCart(activeType)
      return json
    },
    [refreshCart, customerType]
  )

  const clearCart = useCallback(
    async (overrideType) => {
      const activeType = overrideType || getStoredCustomerType() || customerType
      const res = await fetch(
        `${BACKEND_URL}/cart?customerType=${encodeURIComponent(activeType)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        }
      )
      if (res.ok) {
        setCart({ items: [], itemCount: 0, subtotal: 0, allInStock: true, freeSticker: null })
      }
    },
    [customerType]
  )

  return (
    <CartContext.Provider
      value={{
        ...cart,
        customerType,
        loading,
        setCartCustomerType,
        refreshCart,
        addToCart,
        claimFreeSticker,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
      {authPromptOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 font-sans"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-signup-modal-title"
          onClick={() => setAuthPromptOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-gray-200 shadow-2xl p-6 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 text-[#4361EE] flex items-center justify-center text-xl">
              🛒
            </div>
            <div className="space-y-1.5">
              <h3 id="cart-signup-modal-title" className="text-lg font-extrabold text-gray-900 m-0">
                Sign Up Required
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                Please sign up to add items to your cart and continue with your order.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setAuthPromptOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthPromptOpen(false)
                  router.push('/signup')
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-xs sm:text-sm font-bold border-none cursor-pointer"
              >
                Sign Up →
              </button>
            </div>
          </div>
        </div>
      )}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
