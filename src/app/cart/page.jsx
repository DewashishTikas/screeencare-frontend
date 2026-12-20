'use client'

import { useState, useEffect, useCallback, useMemo, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'motion/react'
import { useAuth } from '../_context/AuthContext'
import { useCart } from '../_context/CartContext'
import { openRazorpayCheckout } from '../_lib/razorpay'
import { ALL_INDIA_STATES, INDIA_STATES_CITIES } from '../_lib/indiaLocations'

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKENDURL || 'http://localhost:4000'

const CART_STEPS = [
  { id: 1, label: 'Cart' },
  { id: 2, label: 'Address' },
  { id: 3, label: 'Time & Payment' },
  { id: 4, label: 'Overview' },
  { id: 5, label: 'Confirmed' },
]

function CartPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const { items, itemCount, subtotal, freeSticker, promotionalOffer, loading: cartLoading, setCartCustomerType, updateQuantity, removeItem, clearCart, refreshCart } = useCart()

  const [step, setStep] = useState(1) // 1: Cart, 2: Address, 3: Time & Payment, 4: Overview, 5: Confirmation
  const [customerType, setCustomerType] = useState('consumer') // 'consumer' | 'business'
  const [businessProfile, setBusinessProfile] = useState(null)
  const [isOfferOn, setIsOfferOn] = useState(false)
  const [showStickerWarningModal, setShowStickerWarningModal] = useState(false)

  useEffect(() => {
    let active = true
    const checkOffer = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/offers/active`, {
          credentials: 'include',
          cache: 'no-store',
        })
        if (!res.ok) return
        const json = await res.json().catch(() => ({}))
        if (active) setIsOfferOn(Boolean(json?.isOfferOn))
      } catch {
        // Ignore
      }
    }
    checkOffer()
    return () => {
      active = false
    }
  }, [user])

  const hasQualifyingCartItem = items.some((item) => {
    const text = `${item.category?.name || ''} ${item.name || ''} ${item.sku || ''}`.toLowerCase()
    return (
      text.includes('glass') ||
      text.includes('tempered') ||
      text.includes('flip') ||
      text.includes('cover') ||
      text.includes('tg-') ||
      text.includes('fc-')
    )
  })

  useEffect(() => {
    const typeParam = searchParams?.get('type')
    const timer = setTimeout(() => {
      try {
        const storedType = localStorage.getItem('screencare_order_type')
        const resolvedType =
          typeParam === 'business' || typeParam === 'consumer'
            ? typeParam
            : storedType === 'business'
            ? 'business'
            : 'consumer'
        setCustomerType(resolvedType)
        setCartCustomerType(resolvedType)
        localStorage.setItem('screencare_order_type', resolvedType)

        const rawBiz = localStorage.getItem('screencare_business_profile')
        if (rawBiz) {
          setBusinessProfile(JSON.parse(rawBiz))
        }
      } catch {}
    }, 0)
    return () => clearTimeout(timer)
  }, [searchParams])

  // Step 2: Address state
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [useNewAddress, setUseNewAddress] = useState(false)
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false)
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false)
  const [newAddress, setNewAddress] = useState({
    name: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    landmark: '',
  })

  // Step 3: Calendar month & time slots (initialized client-side to avoid Next.js prerender new Date() error)
  const [todayNow, setTodayNow] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)

  const formatDateObj = useCallback((d) => {
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const fullMonths = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ]
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return {
      id: `${yyyy}-${mm}-${dd}`,
      num: d.getDate(),
      full: `${daysOfWeek[d.getDay()]}, ${fullMonths[d.getMonth()]} ${d.getDate()}, ${yyyy}`,
    }
  }, [])

  const timeSlots = useMemo(
    () => [
      { id: 'slot-1', time: '09:00 AM - 11:00 AM', startHour: 9 },
      { id: 'slot-2', time: '11:00 AM - 01:00 PM', startHour: 11 },
      { id: 'slot-3', time: '02:00 PM - 04:00 PM', startHour: 14 },
      { id: 'slot-4', time: '04:00 PM - 06:00 PM', startHour: 16 },
      { id: 'slot-5', time: '06:00 PM - 08:00 PM', startHour: 18 },
    ],
    []
  )
  const [selectedSlot, setSelectedSlot] = useState(() => timeSlots[1])

  const isSlotPassedForDate = useCallback(
    (slot, dateObj, nowRef = todayNow) => {
      if (!slot || !dateObj || !nowRef) return false
      const todayId = formatDateObj(nowRef).id
      if (dateObj.id !== todayId) return false
      return nowRef.getHours() >= slot.startHour
    },
    [todayNow, formatDateObj]
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      const now = new Date()
      setTodayNow(now)
      setCalendarMonth((prev) => prev || new Date(now.getFullYear(), now.getMonth(), 1))
      const initial = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      if (now.getHours() >= 18) initial.setDate(initial.getDate() + 1)
      const initialObj = formatDateObj(initial)
      setSelectedDate((prev) => prev || initialObj)
      const todayId = formatDateObj(now).id
      if (initialObj.id === todayId) {
        const firstOpen = timeSlots.find((s) => now.getHours() < s.startHour)
        if (firstOpen) setSelectedSlot(firstOpen)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [formatDateObj, timeSlots])

  const calendarGrid = useMemo(() => {
    if (!calendarMonth || !todayNow) return []
    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstDayIndex = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const todayStart = new Date(todayNow.getFullYear(), todayNow.getMonth(), todayNow.getDate())
    const currentHour = todayNow.getHours()

    const cells = []
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(null)
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(year, month, day)
      const isToday = dateObj.getTime() === todayStart.getTime()
      const isPast = dateObj < todayStart || (isToday && currentHour >= 19)
      cells.push({
        ...formatDateObj(dateObj),
        isToday,
        disabled: isPast,
      })
    }
    return cells
  }, [calendarMonth, todayNow, formatDateObj])

  const calendarMonthLabel = useMemo(() => {
    if (!calendarMonth) return ''
    return calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  }, [calendarMonth])

  const [instructions, setInstructions] = useState('')
  const [paymentMode, setPaymentMode] = useState('razorpay') // 'razorpay' | 'cod'

  const [isPaying, setIsPaying] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmedOrder, setConfirmedOrder] = useState(null)
  const [copiedId, setCopiedId] = useState(false)

  useEffect(() => {
    const handleCartNavClick = () => {
      setStep(1)
      setConfirmedOrder(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('screencare:cart-nav-click', handleCartNavClick)
    return () => window.removeEventListener('screencare:cart-nav-click', handleCartNavClick)
  }, [])

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login?redirect=/cart')
    }
  }, [authLoading, user, router])

  const loadAddresses = useCallback(async () => {
    if (!user) return
    try {
      const res = await fetch(`${BACKEND_URL}/addresses`, {
        method: 'GET',
        credentials: 'include',
      })
      if (res.ok) {
        const json = await res.json()
        const list = json.data || []
        setSavedAddresses(list)
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0]
          setSelectedAddressId(def._id)
          setUseNewAddress(false)
        } else {
          setUseNewAddress(true)
        }
      }
    } catch (err) {
      console.warn('Could not load saved addresses:', err)
    }
  }, [user])

  useEffect(() => {
    const t = setTimeout(loadAddresses, 0)
    return () => clearTimeout(t)
  }, [loadAddresses])

  const tax = Math.round(subtotal * 0.18 * 100) / 100
  const deliveryFee = subtotal > 0 && subtotal < 500 ? 50 : 0
  const codFee = paymentMode === 'cod' && subtotal > 0 ? 50 : 0
  const grandTotal = Math.round((subtotal + tax + deliveryFee + codFee) * 100) / 100

  const resolvedAddress = useMemo(() => {
    if (!useNewAddress && selectedAddressId) {
      const found = savedAddresses.find((a) => a._id === selectedAddressId)
      if (found) return found
    }
    return {
      ...newAddress,
      name: newAddress.name.trim() || user?.name || '',
      phone: newAddress.phone.trim() || user?.phone || '',
    }
  }, [useNewAddress, selectedAddressId, savedAddresses, newAddress, user])

  const filteredStates = useMemo(() => {
    if (!newAddress.state.trim()) return ALL_INDIA_STATES.slice(0, 5)
    const q = newAddress.state.toLowerCase().trim()
    return ALL_INDIA_STATES.filter((st) => st.toLowerCase().includes(q)).slice(0, 5)
  }, [newAddress.state])

  const availableCitiesForState = useMemo(() => {
    const list = INDIA_STATES_CITIES[newAddress.state] || []
    if (!newAddress.city.trim()) return list.slice(0, 5)
    const q = newAddress.city.toLowerCase().trim()
    return list.filter((c) => c.toLowerCase().includes(q)).slice(0, 5)
  }, [newAddress.state, newAddress.city])

  const handleGoToStep2 = () => {
    setErrorMsg('')
    if (items.length === 0) return
    if (customerType !== 'business' && isOfferOn && hasQualifyingCartItem && !freeSticker?.stickerId) {
      setShowStickerWarningModal(true)
      return
    }
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleGoToStep4Overview = () => {
    setErrorMsg('')
    if (!selectedDate || !selectedSlot) {
      setErrorMsg('Please select an installation date and time slot.')
      return
    }
    setStep(4)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleGoToStep3 = async () => {
    setErrorMsg('')
    if (useNewAddress || savedAddresses.length === 0) {
      const addr = resolvedAddress
      if (
        !addr.name ||
        !addr.phone ||
        !addr.addressLine1?.trim() ||
        !addr.city?.trim() ||
        !addr.state?.trim() ||
        !addr.pincode?.trim()
      ) {
        setErrorMsg('Please fill in all required delivery address fields.')
        return
      }
      // Save new address to backend
      let savedAddressId = null
      try {
        const isBiz = customerType === 'business'
        const saveRes = await fetch(`${BACKEND_URL}/addresses`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...addr,
            addressType: isBiz ? 'business' : 'consumer',
            businessName: isBiz ? businessProfile?.shopName || addr.name : undefined,
            gstin: isBiz ? businessProfile?.gstNumber || '' : undefined,
          }),
        })
        if (saveRes.ok) {
          const savedJson = await saveRes.json()
          if (savedJson.data?._id) {
            savedAddressId = savedJson.data._id
            setSavedAddresses((prev) => [savedJson.data, ...prev])
            setSelectedAddressId(savedAddressId)
            setUseNewAddress(false)
          }
        }
      } catch {}
    } else if (!selectedAddressId) {
      setErrorMsg('Please select a delivery address.')
      return
    }
    setStep(3)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handlePlaceOrder = async () => {
    setErrorMsg('')
    if (items.length === 0) return

    const isBiz = customerType === 'business'
    const resolvedBizName = isBiz ? businessProfile?.shopName || resolvedAddress.name : undefined
    const resolvedGstin = isBiz ? businessProfile?.gstNumber || '' : undefined

    const shippingPayload =
      !useNewAddress && selectedAddressId
        ? { shippingAddressId: selectedAddressId }
        : {
            shippingAddress: {
              ...resolvedAddress,
              addressType: isBiz ? 'business' : 'consumer',
              businessName: resolvedBizName,
              gstin: resolvedGstin,
            },
          }

    let createdOrderData = null
    try {
      setIsPaying(true)

      if (paymentMode === 'razorpay') {
        const createRes = await fetch(`${BACKEND_URL}/payments/create-order`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...shippingPayload,
            customerType,
            businessName: resolvedBizName,
            gstin: resolvedGstin,
          }),
        })
        const createJson = await createRes.json().catch(() => ({}))
        if (!createRes.ok) {
          throw new Error(createJson.error || 'Failed to initiate Razorpay payment')
        }
        createdOrderData = createJson.data

        const orderItemsForDesc = createdOrderData.items || items
        const itemsSummary = orderItemsForDesc
          .map((it) => `${it.productNameSnapshot || it.name} × ${it.quantity}`)
          .join(', ')
        const stickerSuffix =
          !isBiz && freeSticker?.stickerId ? ` + Free Sticker: ${freeSticker.name}` : ''
        const dynamicDescription = `${itemsSummary}${stickerSuffix}`.slice(0, 210) || `Apexguard Order (${itemCount} items)`

        const rzpResponse = await openRazorpayCheckout({
          keyId: createdOrderData.keyId,
          amount: createdOrderData.amount,
          currency: createdOrderData.currency || 'INR',
          razorpayOrderId: createdOrderData.razorpayOrderId,
          orderNumber: createdOrderData.orderNumber,
          name: isBiz && resolvedBizName ? `Apexguard • ${resolvedBizName}` : 'Apexguard',
          description: dynamicDescription,
          customer: {
            name: createdOrderData.customer?.name || resolvedAddress?.name || user?.name || '',
            email: createdOrderData.customer?.email || user?.email || '',
            phone: createdOrderData.customer?.phone || resolvedAddress?.phone || user?.phone || '',
          },
          notes: {
            customerType,
            city: resolvedAddress?.city || '',
            schedule: `${selectedDate?.full || ''} ${selectedSlot?.time || ''}`.trim(),
          },
        })

        const verifyRes = await fetch(`${BACKEND_URL}/payments/verify`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: rzpResponse.razorpay_order_id,
            razorpay_payment_id: rzpResponse.razorpay_payment_id,
            razorpay_signature: rzpResponse.razorpay_signature,
            orderId: createdOrderData.orderId,
          }),
        })
        const verifyJson = await verifyRes.json().catch(() => ({}))
        if (!verifyRes.ok) {
          throw new Error(verifyJson.error || 'Payment verification failed')
        }

        const confirmedData = {
          orderNumber: createdOrderData.orderNumber,
          orderId: createdOrderData.orderId,
          paymentId: rzpResponse.razorpay_payment_id,
          paymentMode: 'razorpay',
          summary: createdOrderData.summary,
          items: createdOrderData.items || items,
          address: resolvedAddress,
          schedule: `${selectedDate?.full || ''} · ${selectedSlot?.time || ''}`,
          instructions,
        }
        try {
          localStorage.setItem(
            'screencare_booking',
            JSON.stringify({
              bookingId: confirmedData.orderNumber,
              phoneName: (confirmedData.items || [])
                .map((it) => `${it.productNameSnapshot || it.name} × ${it.quantity}`)
                .join(', '),
              protectorName: 'Paid Online (Razorpay)',
              date: selectedDate?.full || '',
              slot: selectedSlot?.time || '',
              addressString: `${resolvedAddress.addressLine1}${resolvedAddress.addressLine2 ? `, ${resolvedAddress.addressLine2}` : ''}, ${resolvedAddress.city}, ${resolvedAddress.state} - ${resolvedAddress.pincode}`,
              totalPrice: confirmedData.summary?.grandTotal || grandTotal,
              paymentMode: 'razorpay',
            })
          )
        } catch {}
        setConfirmedOrder(confirmedData)
        // Redirect to confirmed page first; confirmed page will clear the cart on mount
        router.push(
          `/confirmed?orderNumber=${encodeURIComponent(confirmedData.orderNumber)}&clearCartType=${encodeURIComponent(customerType)}`
        )
        return
      } else {
        const orderRes = await fetch(`${BACKEND_URL}/orders`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerType,
            businessName: resolvedBizName,
            gstin: resolvedGstin,
            shippingAddressId: !useNewAddress && selectedAddressId ? selectedAddressId : undefined,
            items: items.map((ci) => ({
              productId: ci.productId,
              name: ci.name,
              sku: ci.sku,
              quantity: ci.quantity,
              price: ci.price,
            })),
            shippingAddress: {
              name: resolvedAddress.name,
              phone: resolvedAddress.phone,
              house: resolvedAddress.addressLine1,
              street: resolvedAddress.addressLine2,
              city: resolvedAddress.city,
              state: resolvedAddress.state,
              pincode: resolvedAddress.pincode,
              landmark: resolvedAddress.landmark,
              addressType: isBiz ? 'business' : 'consumer',
              businessName: resolvedBizName,
              gstin: resolvedGstin,
            },
            deliverySchedule: {
              date: selectedDate,
              slot: selectedSlot,
              instructions: instructions.trim(),
            },
            subtotal,
            tax,
            deliveryFee: deliveryFee + codFee,
            grandTotal,
          }),
        })
        const orderJson = await orderRes.json().catch(() => ({}))
        if (!orderRes.ok) {
          throw new Error(orderJson.error || 'Failed to place booking order')
        }
        const confirmedData = {
          orderNumber: orderJson.data?.orderNumber || `SC-${Date.now().toString().slice(-6)}`,
          orderId: orderJson.data?._id,
          paymentMode: 'cod',
          summary: { subtotal, tax, deliveryFee, grandTotal },
          items,
          address: resolvedAddress,
          schedule: `${selectedDate?.full || ''} · ${selectedSlot?.time || ''}`,
          instructions,
        }
        try {
          localStorage.setItem(
            'screencare_booking',
            JSON.stringify({
              bookingId: confirmedData.orderNumber,
              phoneName: (confirmedData.items || [])
                .map((it) => `${it.productNameSnapshot || it.name} × ${it.quantity}`)
                .join(', '),
              protectorName: 'Cash on Delivery',
              date: selectedDate?.full || '',
              slot: selectedSlot?.time || '',
              addressString: `${resolvedAddress.addressLine1}${resolvedAddress.addressLine2 ? `, ${resolvedAddress.addressLine2}` : ''}, ${resolvedAddress.city}, ${resolvedAddress.state} - ${resolvedAddress.pincode}`,
              totalPrice: grandTotal,
              paymentMode: 'cod',
            })
          )
        } catch {}
        setConfirmedOrder(confirmedData)
        // Redirect to confirmed page first; confirmed page will clear the cart on mount
        router.push(
          `/confirmed?orderNumber=${encodeURIComponent(confirmedData.orderNumber)}&clearCartType=${encodeURIComponent(customerType)}`
        )
        return
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (err.message === 'PAYMENT_CANCELLED' && createdOrderData?.orderId) {
        const cancelRes = await fetch(`${BACKEND_URL}/payments/cancel`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: createdOrderData.orderId, reason: 'User dismissed Razorpay modal' }),
        }).catch(() => null)
        const cancelJson = cancelRes ? await cancelRes.json().catch(() => ({})) : {}
        if (cancelJson?.alreadyPaid) {
          router.push(
            `/confirmed?orderNumber=${encodeURIComponent(createdOrderData.orderNumber)}&clearCartType=${encodeURIComponent(customerType)}`
          )
          return
        }
        setErrorMsg('Payment was cancelled. Your cart items are still saved.')
      } else {
        setErrorMsg(err.message || 'Could not complete checkout. Please try again.')
      }
    } finally {
      setIsPaying(false)
    }
  }

  if (authLoading || (!user && step !== 5)) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
      </div>
    )
  }

  const progressPercent = (step / CART_STEPS.length) * 100

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-16 font-sans">
      {/* Step Progress Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1140px] mx-auto px-6 py-3 flex items-center justify-between text-sm">
          <div>
            {step > 1 && step < 5 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 text-gray-600 hover:text-gray-900 font-semibold bg-transparent border-none cursor-pointer p-0"
              >
                <span>← Back</span>
              </button>
            ) : step === 1 ? (
              <Link
                href="/book"
                className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 font-medium no-underline"
              >
                <span>← Browse Accessories</span>
              </Link>
            ) : (
              <span className="text-emerald-600 font-semibold">Order Completed</span>
            )}
          </div>
          <div className="font-bold text-gray-900 text-xs sm:text-sm">
            {step === 1 ? 'Your Cart' : 'Checkout & Installation'}
          </div>
          <div className="text-xs sm:text-sm text-gray-500 font-medium">
            {step > 1 ? (
              <>
                Step <strong className="text-[#4361EE]">{step}</strong> of 5
              </>
            ) : (
              <span>{itemCount} item{itemCount === 1 ? '' : 's'}</span>
            )}
          </div>
        </div>

        {step > 1 && (
          <div className="max-w-[1140px] mx-auto px-6 pt-1 pb-3">
          <div className="grid grid-cols-5 text-center">
            {CART_STEPS.map((s) => {
              const done = s.id < step
              const active = s.id === step
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={s.id > step || step === 5}
                  onClick={() => {
                    if (done && step < 5) setStep(s.id)
                  }}
                  className={`flex items-center justify-center gap-1.5 bg-transparent border-none py-1 ${
                    done && step < 5 ? 'cursor-pointer' : active ? 'cursor-default' : 'cursor-not-allowed opacity-45'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                      done || active ? 'bg-[#4361EE] text-white' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {done ? '✓' : s.id}
                  </span>
                  <span
                    className={`text-xs sm:text-sm hidden sm:inline ${
                      active ? 'font-bold text-[#4361EE]' : done ? 'font-semibold text-gray-700' : 'text-gray-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="relative mt-2 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              className="absolute top-0 left-0 h-full bg-[#4361EE] rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>
        )}
      </div>

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-8">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-xs font-bold text-red-600 bg-transparent border-none cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* ── STEP 1: CART ITEMS ── */}
          {step === 1 && (
            <motion.div
              key="cart-step-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              {/* Separate Cart Switcher: Individual vs Business */}
              <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-gray-200 mb-5 shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerType('consumer')
                    setCartCustomerType('consumer')
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all ${
                    customerType !== 'business'
                      ? 'bg-[#4361EE] text-white shadow-xs'
                      : 'bg-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  👤 Individual Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerType('business')
                    setCartCustomerType('business')
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border-none cursor-pointer transition-all ${
                    customerType === 'business'
                      ? 'bg-[#4361EE] text-white shadow-xs'
                      : 'bg-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  🏢 Business Cart
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                    Your Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Review your selected screen protectors and flip covers before entering your delivery address.
                  </p>
                </div>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearCart(customerType)}
                    className="text-xs font-bold text-red-600 hover:underline bg-transparent border-none cursor-pointer self-start sm:self-auto"
                  >
                    Clear Cart
                  </button>
                )}
              </div>

              {cartLoading && items.length === 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-4">
                    {[1, 2].map((n) => (
                      <div
                        key={n}
                        className="bg-white rounded-3xl border border-gray-200 p-5 flex gap-5 animate-pulse"
                      >
                        <div className="w-24 h-24 rounded-2xl bg-gray-200 shrink-0" />
                        <div className="flex-1 space-y-3">
                          <div className="h-5 w-2/3 rounded bg-gray-200" />
                          <div className="h-3.5 w-1/3 rounded bg-gray-100" />
                          <div className="h-8 w-36 rounded-xl bg-gray-200" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-white rounded-3xl border border-gray-200 p-6 h-56 animate-pulse space-y-4">
                    <div className="h-5 w-1/2 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-100" />
                    <div className="h-4 w-full rounded bg-gray-100" />
                    <div className="h-11 w-full rounded-2xl bg-gray-200" />
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-4">
                  <div className="text-4xl">🛒</div>
                  <h2 className="text-xl font-bold text-gray-900">Your cart is empty</h2>
                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    Choose a phone model and add Tempered Glass or Flip Covers to your cart to continue.
                  </p>
                  <Link
                    href="/book"
                    className="inline-flex items-center px-6 py-3 rounded-xl bg-[#4361EE] text-white font-bold text-sm hover:bg-[#3451de] no-underline"
                  >
                    Select Phone &amp; Products
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
                  <div className="lg:col-span-2 space-y-4">
                    {items.map((item) => {
                      const specs = Object.entries(item.specifications || {}).filter(
                        ([k]) => !/^(pricingBasis)$/i.test(k)
                      )
                      const imgSrc =
                        item.image ||
                        (Array.isArray(item.images) && item.images[0]) ||
                        'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/6af9e6d09e7685f5efad4a40'

                      return (
                        <div
                          key={item.productId}
                          className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row gap-5"
                        >
                          <div className="w-28 h-28 rounded-2xl bg-gray-50 border border-gray-200 p-2 shrink-0 flex items-center justify-center">
                            <Image
                              src={imgSrc}
                              alt={item.name}
                              width={110}
                              height={110}
                              className="w-full h-full object-contain"
                              unoptimized
                            />
                          </div>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4361EE]">
                                {item.category?.name || 'Protection'}
                              </span>
                              <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                SKU: {item.sku}
                              </span>
                              {item.phoneModel && (
                                <span className="text-[11px] font-semibold text-gray-700 bg-slate-100 px-2 py-0.5 rounded">
                                  📱 {item.phoneModel.brandId?.name ? `${item.phoneModel.brandId.name} ` : ''}
                                  {item.phoneModel.name}
                                </span>
                              )}
                            </div>

                            <h3 className="text-lg font-extrabold text-gray-900 leading-snug">{item.name}</h3>

                            {item.description && (
                              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{item.description}</p>
                            )}

                            {specs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {specs.map(([k, v]) => (
                                  <span key={k} className="text-[11px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200/70">
                                    <span className="text-gray-400 capitalize">{k}: </span>
                                    <span className="font-semibold">{String(v)}</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <div className="inline-flex items-center border border-gray-200 rounded-xl bg-gray-50 p-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      item.quantity > 1
                                        ? updateQuantity(item.productId, item.quantity - 1)
                                        : removeItem(item.productId)
                                    }
                                    className="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className="w-9 text-center text-sm font-bold text-gray-900">{item.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                    className="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.productId)}
                                  className="text-xs font-semibold text-red-500 hover:underline bg-transparent border-none cursor-pointer ml-2"
                                >
                                  Remove
                                </button>
                              </div>
                              <div className="text-right">
                                <span className="text-lg font-extrabold text-gray-900">
                                  ₹{item.lineTotal.toLocaleString('en-IN')}
                                </span>
                                <span className="block text-[11px] text-gray-400">₹{item.price} / unit</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}

                    {freeSticker && freeSticker.stickerId && (
                      <div className="bg-emerald-50/50 rounded-3xl border border-emerald-200 p-5 shadow-xs flex flex-col sm:flex-row gap-5">
                        <div className="w-24 h-24 rounded-2xl bg-white border border-emerald-200 p-2 shrink-0 flex items-center justify-center overflow-hidden">
                          {freeSticker.image ? (
                            <Image
                              src={freeSticker.image}
                              alt={freeSticker.name || 'Free Phone Sticker'}
                              width={80}
                              height={80}
                              className="w-full h-full object-cover rounded-xl"
                              unoptimized
                            />
                          ) : (
                            <span className="text-3xl">✨</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-extrabold text-gray-900 m-0">
                                {freeSticker.name}
                              </h3>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {[freeSticker.theme, freeSticker.colour, freeSticker.pattern]
                                  .filter(Boolean)
                                  .join(' • ') || 'Free Top-10 Offer Gift'}
                              </p>
                            </div>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                              Free Offer Gift
                            </span>
                          </div>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-1 rounded-lg">
                                Qty: 1 (Max 1 per order)
                              </span>
                              <Link
                                href="/offers"
                                className="text-xs font-bold text-[#4361EE] hover:underline bg-white border border-blue-200 px-3 py-1 rounded-lg no-underline"
                              >
                                Switch Sticker
                              </Link>
                            </div>
                            <div className="text-right">
                              <span className="text-lg font-extrabold text-emerald-600">FREE</span>
                              <span className="block text-[11px] text-emerald-700 font-semibold">
                                Free for Top-10 Offer
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {customerType !== 'business' && promotionalOffer?.exhausted && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs sm:text-sm font-semibold text-[#102A56]">
                        Thank you! All 10 free sticker kits have been claimed.
                      </div>
                    )}

                    {customerType !== 'business' && promotionalOffer?.eligible && (
                      <div className="rounded-3xl border border-[#2563EB]/30 bg-[#DBEAFE]/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-white bg-[#2563EB] px-2.5 py-0.5 rounded-full">
                              First 10 Customers Offer
                            </span>
                            <span className="text-xs font-semibold text-[#102A56]">
                              {promotionalOffer.remainingSlots} of {promotionalOffer.totalAllocation} slots remaining
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-extrabold text-[#102A56] m-0">
                            Decorate Me Sticker Kit (Complimentary)
                          </h3>
                          <p className="text-xs text-slate-600 m-0">
                            Automatically unlocked with your Tempered Glass + Flip Cover bundle. Quantity: 1 (Max 1 per order).
                          </p>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <span className="text-lg font-extrabold text-[#2563EB]">FREE</span>
                          <span className="block text-[11px] font-semibold text-[#102A56]">₹0 payable</span>
                        </div>
                      </div>
                    )}

                    {customerType !== 'business' &&
                      !promotionalOffer?.eligible &&
                      !promotionalOffer?.exhausted &&
                      !promotionalOffer?.alreadyClaimed &&
                      promotionalOffer?.isActive &&
                      promotionalOffer?.missingCategory && (
                        <div className="rounded-2xl border border-[#2563EB]/25 bg-[#DBEAFE]/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs sm:text-sm font-semibold text-[#102A56] m-0">
                            Add any <strong>{promotionalOffer.missingCategory}</strong> to unlock your FREE Decorate Me Sticker Kit! ({promotionalOffer.remainingSlots} of {promotionalOffer.totalAllocation} left)
                          </p>
                          <Link
                            href="/book"
                            className="shrink-0 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white no-underline hover:bg-[#1d4ed8]"
                          >
                            Add {promotionalOffer.missingCategory} →
                          </Link>
                        </div>
                      )}

                    {customerType !== 'business' && !freeSticker?.stickerId && isOfferOn && hasQualifyingCartItem && (
                      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-3xl border border-purple-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full mb-1.5">
                            Top-10 Offer Unlocked
                          </span>
                          <h3 className="text-sm sm:text-base font-extrabold text-gray-900 m-0">
                            🎁 Claim your Free Phone Sticker!
                          </h3>
                          <p className="text-xs text-gray-600 mt-0.5 mb-0">
                            Your Individual cart includes a qualifying Tempered Glass or Flip Cover. Pick 1 free sticker!
                          </p>
                        </div>
                        <Link
                          href="/offers"
                          className="px-5 py-2.5 rounded-xl bg-[#4361EE] hover:bg-[#3651d4] text-white text-xs sm:text-sm font-bold no-underline shrink-0 text-center shadow-xs"
                        >
                          Select Free Sticker →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm sticky top-24 space-y-4">
                      <h3 className="text-lg font-extrabold text-gray-900">Cart Summary</h3>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Subtotal ({itemCount} items)</span>
                          <span className="font-semibold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>GST (18%)</span>
                          <span className="font-semibold text-gray-900">₹{tax.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Delivery &amp; Installation</span>
                          <span className={`font-bold ${deliveryFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                            {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                          </span>
                        </div>
                        {customerType !== 'business' && promotionalOffer?.eligible && (
                          <div className="flex justify-between text-[#2563EB] font-bold">
                            <span>Decorate Me Sticker Kit</span>
                            <span>FREE (₹0)</span>
                          </div>
                        )}
                      </div>
                      <div className="border-t border-gray-200 pt-3 flex justify-between items-baseline">
                        <span className="font-extrabold text-gray-900">Estimated Total</span>
                        <span className="text-2xl font-black text-[#4361EE]">₹{grandTotal.toLocaleString('en-IN')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleGoToStep2}
                        className="w-full py-3.5 rounded-2xl bg-[#4361EE] hover:bg-[#3451de] text-white font-extrabold text-sm border-none cursor-pointer transition-all"
                      >
                        Continue to Address →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ── STEP 2: ENTER / SELECT ADDRESS ── */}
          {step === 2 && (
            <motion.div
              key="cart-step-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-[780px] mx-auto bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#4361EE]">Step 2 • Location</span>
                  <h2 className="text-2xl font-extrabold text-gray-900 mt-0.5">Delivery &amp; Installation Address</h2>
                </div>
                {savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setUseNewAddress((prev) => !prev)}
                    className="text-xs font-bold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                  >
                    {useNewAddress ? 'Use saved address' : '+ Add new address'}
                  </button>
                )}
              </div>

              {!useNewAddress && savedAddresses.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => (
                    <label
                      key={addr._id}
                      className={`p-4 rounded-2xl border-2 cursor-pointer text-xs space-y-1 transition-all ${
                        selectedAddressId === addr._id
                          ? 'border-[#4361EE] bg-blue-50/30'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="cartAddress"
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                        />
                        <span className="font-bold text-gray-900 text-sm">{addr.name}</span>
                      </div>
                      <p className="text-gray-600 pl-5">{addr.phone}</p>
                      <p className="text-gray-700 pl-5">
                        {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={newAddress.name || user?.name || ''}
                      onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={newAddress.phone || user?.phone || ''}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">House / Flat / Building *</label>
                    <input
                      type="text"
                      placeholder="Flat 402, Blossom Heights"
                      value={newAddress.addressLine1}
                      onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Street / Area</label>
                    <input
                      type="text"
                      placeholder="Sector 12, Main Road"
                      value={newAddress.addressLine2}
                      onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Landmark (optional)</label>
                    <input
                      type="text"
                      placeholder="Near Metro Station"
                      value={newAddress.landmark}
                      onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:col-span-2">
                    <div className="relative">
                      <label className="block text-xs font-bold text-gray-700 mb-1">State *</label>
                      <input
                        type="text"
                        placeholder="Search state..."
                        value={newAddress.state}
                        onFocus={() => setStateDropdownOpen(true)}
                        onBlur={() => setTimeout(() => setStateDropdownOpen(false), 150)}
                        onChange={(e) => {
                          setNewAddress({ ...newAddress, state: e.target.value, city: '' })
                          setStateDropdownOpen(true)
                        }}
                        className="w-full p-3 rounded-xl border border-gray-200 bg-white text-sm"
                      />
                      {stateDropdownOpen && filteredStates.length > 0 && (
                        <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-gray-100">
                          {filteredStates.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNewAddress({ ...newAddress, state: st, city: '' })
                                setStateDropdownOpen(false)
                                setCityDropdownOpen(true)
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50 bg-transparent border-none cursor-pointer"
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <label className="block text-xs font-bold text-gray-700 mb-1">City *</label>
                      <input
                        type="text"
                        disabled={!newAddress.state}
                        placeholder={newAddress.state ? 'Search city...' : 'Select state first'}
                        value={newAddress.city}
                        onFocus={() => setCityDropdownOpen(true)}
                        onBlur={() => setTimeout(() => setCityDropdownOpen(false), 150)}
                        onChange={(e) => {
                          setNewAddress({ ...newAddress, city: e.target.value })
                          setCityDropdownOpen(true)
                        }}
                        className="w-full p-3 rounded-xl border border-gray-200 disabled:bg-gray-100 disabled:text-gray-400"
                      />
                      {cityDropdownOpen && newAddress.state && availableCitiesForState.length > 0 && (
                        <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-gray-100">
                          {availableCitiesForState.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault()
                                setNewAddress({ ...newAddress, city: c })
                                setCityDropdownOpen(false)
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50 bg-transparent border-none cursor-pointer"
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">PIN Code *</label>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="PIN Code"
                        value={newAddress.pincode}
                        onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '') })}
                        className="w-full p-3 rounded-xl border border-gray-200"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 text-sm font-bold text-gray-700 bg-white cursor-pointer"
                >
                  ← Back to Cart
                </button>
                <button
                  type="button"
                  onClick={handleGoToStep3}
                  className="px-7 py-3 rounded-2xl bg-[#4361EE] hover:bg-[#3451de] text-white font-extrabold text-sm border-none cursor-pointer"
                >
                  Continue to Time &amp; Payment →
                </button>
              </div>
            </motion.div>
          )}

          {/* ── STEP 3: TIME SLOT & RAZORPAY PAYMENT ── */}
          {step === 3 && (
            <motion.div
              key="cart-step-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-7"
            >
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-extrabold text-gray-900">1. Choose Date</h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((prev) =>
                            prev ? new Date(prev.getFullYear(), prev.getMonth() - 1, 1) : prev
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 bg-white cursor-pointer"
                      >
                        ←
                      </button>
                      <span className="text-xs sm:text-sm font-bold text-gray-800 min-w-[130px] text-center">
                        {calendarMonthLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((prev) =>
                            prev ? new Date(prev.getFullYear(), prev.getMonth() + 1, 1) : prev
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 bg-white cursor-pointer"
                      >
                        →
                      </button>
                    </div>
                  </div>

                  {/* Calendar Weekday Header */}
                  <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-gray-400">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Days Grid */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarGrid.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty-${idx}`} className="h-10" />
                      }
                      const active = selectedDate?.id === cell.id
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          disabled={cell.disabled}
                          onClick={() => {
                            if (cell.disabled) return
                            setSelectedDate(cell)
                            if (isSlotPassedForDate(selectedSlot, cell)) {
                              const firstOpen = timeSlots.find((s) => !isSlotPassedForDate(s, cell))
                              setSelectedSlot(firstOpen || null)
                            }
                          }}
                          className={`h-10 rounded-xl text-xs font-bold transition-all border ${
                            cell.disabled
                              ? 'bg-gray-50 text-gray-300 border-transparent cursor-not-allowed'
                              : active
                              ? 'bg-[#4361EE] text-white border-[#4361EE] shadow-sm cursor-pointer'
                              : cell.isToday
                              ? 'bg-blue-50 text-[#4361EE] border-blue-200 hover:bg-blue-100 cursor-pointer'
                              : 'bg-white text-gray-800 border-gray-200 hover:border-[#4361EE] cursor-pointer'
                          }`}
                        >
                          {cell.num}
                        </button>
                      )
                    })}
                  </div>

                  {selectedDate && (
                    <p className="text-xs font-semibold text-[#4361EE] m-0">
                      Selected: {selectedDate.full}
                    </p>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                  <h3 className="text-lg font-extrabold text-gray-900">2. Choose Time Slot</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {timeSlots.map((slot) => {
                      const disabled = isSlotPassedForDate(slot, selectedDate)
                      const active = !disabled && selectedSlot?.id === slot.id
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => !disabled && setSelectedSlot(slot)}
                          className={`p-3.5 rounded-2xl border text-left text-xs font-bold transition-all flex items-center justify-between gap-2 ${
                            disabled
                              ? 'border-gray-200 bg-gray-50 text-gray-400 opacity-60 cursor-not-allowed'
                              : active
                              ? 'border-[#4361EE] bg-blue-50 text-[#4361EE] cursor-pointer'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 cursor-pointer'
                          }`}
                        >
                          <span className={disabled ? 'line-through' : ''}>{slot.time}</span>
                          {disabled && (
                            <span className="text-[10px] font-semibold uppercase text-gray-400">
                              Passed
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-3">
                  <h3 className="text-lg font-extrabold text-gray-900">3. Delivery Instructions (optional)</h3>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Gate passcode, floor number, or call before arrival..."
                    className="w-full p-3.5 rounded-2xl border border-gray-200 text-sm resize-none"
                  />
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm sticky top-24 space-y-4">
                  <h3 className="text-lg font-extrabold text-gray-900">Order &amp; Payment</h3>

                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70 text-xs space-y-1">
                    <span className="font-bold text-gray-500 uppercase text-[10px]">Delivering To</span>
                    <p className="font-bold text-gray-900 m-0">{resolvedAddress.name} ({resolvedAddress.phone})</p>
                    <p className="text-gray-600 m-0">
                      {resolvedAddress.addressLine1}, {resolvedAddress.city}, {resolvedAddress.state} - {resolvedAddress.pincode}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Subtotal ({itemCount} items)</span>
                      <span className="font-semibold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST (18%)</span>
                      <span className="font-semibold text-gray-900">₹{tax.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery &amp; Installation</span>
                      <span className={`font-bold ${deliveryFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                        {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                      </span>
                    </div>
                    {codFee > 0 && (
                      <div className="flex justify-between text-amber-700 font-semibold">
                        <span>Cash on Delivery Fee</span>
                        <span>+₹{codFee}</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-3 flex justify-between items-baseline">
                    <span className="font-extrabold text-gray-900">Total Payable</span>
                    <span className="text-2xl font-black text-[#4361EE]">₹{grandTotal.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="space-y-2 pt-1">
                    <span className="block text-xs font-bold uppercase tracking-wider text-gray-500">
                      Payment Method
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMode('razorpay')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          paymentMode === 'razorpay'
                            ? 'border-[#4361EE] bg-blue-50 text-[#4361EE]'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-xs font-extrabold">💳 Pay Online</div>
                        <div className="text-[11px] opacity-80 mt-0.5">UPI, Cards, NetBanking (Razorpay)</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMode('cod')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          paymentMode === 'cod'
                            ? 'border-[#4361EE] bg-blue-50 text-[#4361EE]'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-xs font-extrabold">💵 Cash on Delivery</div>
                        <div className="text-[11px] opacity-80 mt-0.5">Pay Cash or UPI after fitting (+₹50)</div>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoToStep4Overview}
                    className="w-full py-3.5 rounded-2xl bg-[#4361EE] hover:bg-[#3451de] text-white font-extrabold text-sm shadow-[0_4px_14px_rgba(67,97,238,0.28)] border-none cursor-pointer transition-all"
                  >
                    Review Overview →
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STEP 4: OVERVIEW SECTION (BEFORE PAYMENT) ── */}
          {step === 4 && (
            <motion.div
              key="cart-step-4-overview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-[880px] mx-auto bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6"
            >
              <div className="border-b border-gray-100 pb-4">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#4361EE]">
                  Step 4 • Order Overview
                </span>
                <h2 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                  Review Your Order Before Payment
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Verify your items, delivery address, installation slot, and payment method.
                </p>
              </div>

              {/* Items Overview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Products ({itemCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-[#4361EE] hover:underline bg-transparent border-none cursor-pointer"
                  >
                    Edit Cart
                  </button>
                </div>
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl">
                  {items.map((ci) => {
                    const imgSrc =
                      ci.image ||
                      (Array.isArray(ci.images) && ci.images[0]) ||
                      'https://res.cloudinary.com/cehmvz0u/image/upload/f_auto,q_auto/apexguard/product/6af9e6d09e7685f5efad4a40'
                    return (
                      <div key={ci.productId} className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-200 p-1 shrink-0 flex items-center justify-center">
                            <Image
                              src={imgSrc}
                              alt={ci.name}
                              width={44}
                              height={44}
                              className="w-full h-full object-contain"
                              unoptimized
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate m-0">{ci.name}</p>
                            <p className="text-xs text-gray-500 m-0">
                              SKU: {ci.sku} · Qty: {ci.quantity} × ₹{ci.price}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-extrabold text-gray-900 shrink-0">
                          ₹{ci.lineTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )
                  })}
                  {freeSticker && freeSticker.stickerId && (
                    <div className="p-4 flex items-center justify-between gap-4 bg-emerald-50/40">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                          {freeSticker.image ? (
                            <Image
                              src={freeSticker.image}
                              alt={freeSticker.name || 'Free Phone Sticker'}
                              width={44}
                              height={44}
                              className="w-full h-full object-cover rounded-lg"
                              unoptimized
                            />
                          ) : (
                            <span className="text-xl">✨</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate m-0">
                            {freeSticker.name}
                          </p>
                          <p className="text-xs text-emerald-700 font-semibold m-0">
                            Free Top-10 Offer Gift · Qty: 1
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-emerald-600 shrink-0">
                        FREE
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Address & Schedule Overview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-500 uppercase text-[10px]">Delivery Address</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[#4361EE] font-bold hover:underline bg-transparent border-none cursor-pointer text-[11px]"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-gray-900 text-sm m-0">{resolvedAddress.name}</p>
                  <p className="text-gray-600 m-0">{resolvedAddress.phone}</p>
                  <p className="text-gray-700 m-0">
                    {resolvedAddress.addressLine1}{resolvedAddress.addressLine2 ? `, ${resolvedAddress.addressLine2}` : ''},{' '}
                    {resolvedAddress.city}, {resolvedAddress.state} - {resolvedAddress.pincode}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-500 uppercase text-[10px]">Schedule &amp; Payment</span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-[#4361EE] font-bold hover:underline bg-transparent border-none cursor-pointer text-[11px]"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-gray-900 text-sm m-0">📅 {selectedDate?.full}</p>
                  <p className="text-gray-700 m-0">⏰ {selectedSlot?.time}</p>
                  <p className="text-[#4361EE] font-bold m-0 pt-1">
                    {paymentMode === 'razorpay' ? '💳 Pay Online (Razorpay)' : '💵 Cash on Delivery (Pay after fitting)'}
                  </p>
                  {instructions && <p className="text-gray-500 italic m-0">Note: {instructions}</p>}
                </div>
              </div>

              {/* Price Summary */}
              <div className="bg-blue-50/40 border border-blue-100 rounded-2xl p-5 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>GST (18%)</span>
                  <span className="font-semibold text-gray-900">₹{tax.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery &amp; Installation</span>
                  <span className={`font-bold ${deliveryFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                  </span>
                </div>
                {codFee > 0 && (
                  <div className="flex justify-between text-amber-700 font-semibold">
                    <span>Cash on Delivery Fee</span>
                    <span>+₹{codFee}</span>
                  </div>
                )}
                <div className="border-t border-blue-200/60 pt-2.5 flex justify-between items-baseline">
                  <span className="text-base font-extrabold text-gray-900">Total Payable</span>
                  <span className="text-2xl font-black text-[#4361EE]">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-5 py-3 rounded-xl border border-gray-300 text-sm font-bold text-gray-700 bg-white cursor-pointer"
                >
                  ← Back to Time &amp; Payment
                </button>
                <button
                  type="button"
                  disabled={isPaying || items.length === 0}
                  onClick={handlePlaceOrder}
                  className="px-8 py-3.5 rounded-2xl bg-[#4361EE] hover:bg-[#3451de] text-white font-extrabold text-sm shadow-[0_4px_14px_rgba(67,97,238,0.28)] border-none cursor-pointer disabled:opacity-50 transition-all"
                >
                  {isPaying
                    ? paymentMode === 'razorpay'
                      ? 'Opening Razorpay...'
                      : 'Placing Order...'
                    : paymentMode === 'razorpay'
                    ? `Pay ₹${grandTotal.toLocaleString('en-IN')} Online`
                    : 'Place Cash on Delivery Order'}
                </button>
              </div>
            </motion.div>
          )}

          {/* ── STEP 5: CONFIRMATION PAGE ── */}
          {step === 5 && confirmedOrder && (
            <motion.div
              key="cart-step-4"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="max-w-[650px] mx-auto bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm text-center space-y-5"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <div>
                <span className="inline-block text-[11px] font-bold tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full uppercase mb-2">
                  {confirmedOrder.paymentMode === 'razorpay'
                    ? 'PAY ONLINE • PAYMENT VERIFIED & BOOKING CONFIRMED'
                    : 'CASH ON DELIVERY • BOOKING CONFIRMED'}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                  Your Installation Is Booked!
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  A verified technician will visit your address during your scheduled slot.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left space-y-3 text-xs sm:text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[11px] text-gray-400 font-semibold uppercase block">Order Reference</span>
                    <span className="font-extrabold font-mono text-gray-900">{confirmedOrder.orderNumber}</span>
                    {confirmedOrder.paymentId && (
                      <span className="block text-[11px] font-mono text-gray-500">Payment: {confirmedOrder.paymentId}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(confirmedOrder.orderNumber)
                      setCopiedId(true)
                      setTimeout(() => setCopiedId(false), 2000)
                    }}
                    className="text-xs font-semibold text-[#4361EE] bg-white border border-gray-200 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    {copiedId ? '✓ Copied' : 'Copy ID'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] text-gray-400 font-semibold uppercase block">Items Ordered</span>
                  {(confirmedOrder.items || []).map((it, idx) => (
                    <div key={idx} className="flex justify-between font-medium text-gray-800">
                      <span>{it.productNameSnapshot || it.name} × {it.quantity}</span>
                      <span className="font-bold">₹{(it.totalPrice || it.lineTotal || it.unitPrice * it.quantity).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <span className="text-[11px] text-gray-400 font-semibold uppercase block">Appointment Schedule</span>
                  <span className="font-bold text-gray-900">📅 {confirmedOrder.schedule}</span>
                </div>

                <div>
                  <span className="text-[11px] text-gray-400 font-semibold uppercase block">Installation Address</span>
                  <span className="text-gray-700">
                    📍 {confirmedOrder.address?.name} ({confirmedOrder.address?.phone}) — {confirmedOrder.address?.addressLine1}, {confirmedOrder.address?.city} - {confirmedOrder.address?.pincode}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-2.5 flex justify-between font-extrabold text-base">
                  <span>
                    {confirmedOrder.paymentMode === 'razorpay' ? 'Total Paid Online' : 'Total Payable (Cash on Delivery)'}
                  </span>
                  <span className="text-[#4361EE]">
                    ₹{(confirmedOrder.summary?.grandTotal || grandTotal).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Link
                  href={`/track?bookingId=${encodeURIComponent(confirmedOrder.orderNumber)}&phone=${encodeURIComponent(
                    (confirmedOrder.items || [])
                      .map((it) => `${it.productNameSnapshot || it.name} × ${it.quantity}`)
                      .join(', ')
                  )}&protector=${encodeURIComponent(
                    confirmedOrder.paymentMode === 'razorpay' ? 'Paid Online (Razorpay)' : 'Cash on Delivery'
                  )}&price=${encodeURIComponent(String(confirmedOrder.summary?.grandTotal || grandTotal))}`}
                  className="px-6 py-3 rounded-xl bg-[#4361EE] text-white font-bold text-sm hover:bg-[#3451de] no-underline"
                >
                  Track Order
                </Link>
                <Link
                  href="/book"
                  className="px-6 py-3 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 no-underline"
                >
                  Book Another
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Individual Free Sticker Warning Modal before Continue to Address */}
      {showStickerWarningModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-4 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-3xl">
              ⚠️
            </div>
            <div className="space-y-1.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200 px-3 py-0.5 rounded-full">
                Individual Offer Reminder
              </span>
              <h3 className="text-lg font-extrabold text-gray-900 m-0">
                You haven&apos;t chosen your Free Sticker!
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 m-0">
                Your Individual order qualifies for 1 free phone sticker from our Top-10 Offer. Would you like to pick one before continuing to address?
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <Link
                href="/offers"
                onClick={() => setShowStickerWarningModal(false)}
                className="w-full py-3 px-5 rounded-xl bg-[#4361EE] hover:bg-[#3451de] text-white text-sm font-bold no-underline transition-colors shadow-xs"
              >
                Select Free Sticker →
              </Link>
              <button
                type="button"
                onClick={() => {
                  setShowStickerWarningModal(false)
                  setStep(2)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold cursor-pointer"
              >
                Continue Without Sticker
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[65vh] flex items-center justify-center">
          <div className="w-10 h-10 border-3 border-blue-200 border-t-[#4361EE] rounded-full animate-spin" />
        </div>
      }
    >
      <CartPageContent />
    </Suspense>
  )
}
