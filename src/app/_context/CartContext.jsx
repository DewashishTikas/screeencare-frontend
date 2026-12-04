'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const CartContext = createContext({
  customerType: 'consumer',
  items: [],
  itemCount: 0,
  subtotal: 0,
  allInStock: true,
  freeSticker: null,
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
  const { user } = useAuth()
  const [customerType, setCustomerTypeState] = useState(getStoredCustomerType)
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal: 0,
    allInStock: true,
    freeSticker: null,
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
      setCart({ items: [], itemCount: 0, subtotal: 0, allInStock: true, freeSticker: null })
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
      const activeType = overrideType || getStoredCustomerType() || customerType
      const res = await fetch(`${BACKEND_URL}/cart/add`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity, customerType: activeType }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json.error || 'Failed to add to cart')
      }
      await refreshCart(activeType)
      return json
    },
    [refreshCart, customerType]
  )

  const claimFreeSticker = useCallback(
    async (stickerId, overrideType = 'consumer') => {
      const activeType = overrideType === 'business' ? 'business' : 'consumer'
      const res = await fetch(`${BACKEND_URL}/offers/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stickerId, customerType: activeType }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        const err = new Error(json.error || 'Failed to claim free sticker')
        err.offerCancelled = Boolean(json.offerCancelled || res.status === 409)
        throw err
      }
      await refreshCart(activeType)
      return json
    },
    [refreshCart]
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
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
