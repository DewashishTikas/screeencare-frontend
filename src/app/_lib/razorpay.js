/**
 * Dynamically loads Razorpay Checkout script (checkout.razorpay.com/v1/checkout.js).
 */
export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false)
    if (window.Razorpay) return resolve(true)

    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')
    if (existing) {
      if (window.Razorpay) return resolve(true)
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      const timer = setInterval(() => {
        if (window.Razorpay) {
          clearInterval(timer)
          resolve(true)
        }
      }, 100)
      setTimeout(() => {
        clearInterval(timer)
        resolve(Boolean(window.Razorpay))
      }, 8000)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

/**
 * Opens Razorpay Checkout modal and returns a promise resolving with Razorpay payment response
 * or rejecting on dismissal/failure.
 */
export async function openRazorpayCheckout({
  keyId,
  amount,
  currency = 'INR',
  razorpayOrderId,
  orderNumber,
  description = 'Apexguard ScreenCare Order',
  customer = {},
}) {
  const loaded = await loadRazorpayScript()
  if (!loaded || typeof window.Razorpay !== 'function') {
    throw new Error('Failed to load Razorpay Checkout SDK. Please check your internet connection.')
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount,
      currency,
      name: 'Apexguard',
      description: `${description} (${orderNumber})`,
      order_id: razorpayOrderId,
      prefill: {
        name: customer.name || '',
        email: customer.email || '',
        contact: customer.phone || '',
      },
      theme: {
        color: '#4361EE',
      },
      handler: (response) => {
        resolve(response)
      },
      modal: {
        ondismiss: () => {
          reject(new Error('PAYMENT_CANCELLED'))
        },
      },
    })

    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'Razorpay payment failed'))
    })

    rzp.open()
  })
}
