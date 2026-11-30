import { API_BASE } from "../config/api"

const cleanAuthError = (message, fallback) => {
  const text = String(message || "").trim()

  if (!text) return fallback
  if (/SMTP|sender address rejected|not owned by user|Failed to send OTP email|5\.7\.1|553/i.test(text)) {
    return "We couldn't send the verification code right now. Please try again later or use a personal email address."
  }

  return text
}

export async function sendOtp(email) {
  const response = await fetch(`${API_BASE}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  if (!response.ok) {
    let errorMsg = 'Failed to send OTP'
    try {
      const errorData = await response.json()
      errorMsg = errorData.detail || JSON.stringify(errorData)
    } catch (e) {
      // Ignore
    }
    throw new Error(cleanAuthError(errorMsg, "Failed to send OTP"))
  }
  return response.json()
}

export async function verifyOtp(email, otp) {
  const response = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp })
  })
  if (!response.ok) {
    let errorMsg = 'Invalid or expired OTP'
    try {
      const errorData = await response.json()
      errorMsg = errorData.detail || JSON.stringify(errorData)
    } catch (e) {
      // Ignore
    }
    throw new Error(errorMsg)
  }
  return response.json()
}

export async function registerUser(userData) {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  })
  if (!response.ok) {
    let errorMsg = 'Registration failed'
    try {
      const errorData = await response.json()
      errorMsg = errorData.detail || JSON.stringify(errorData)
    } catch (e) {
      // Ignore
    }
    throw new Error(errorMsg)
  }
  return response.json()
}

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!response.ok) {
    const errorText = await response.text()
    console.error('Login response:', response.status, errorText)
    throw new Error(`Login failed: ${response.status}`)
  }
  return response.json()
}

export function googleLogin() {
  window.location.href = `${API_BASE}/auth/google?frontend_url=${encodeURIComponent(window.location.origin)}`;
}

export function facebookLogin() {
  window.location.href = `${API_BASE}/auth/facebook?frontend_url=${encodeURIComponent(window.location.origin)}`;
}

export async function sendForgotPasswordOtp(email) {
  const response = await fetch(`${API_BASE}/auth/forgot-password/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  if (!response.ok) {
    const err = await response.json()
    throw new Error(cleanAuthError(err.detail, "Failed to send OTP"))
  }
  return response.json()
}

export async function resetPassword(email, otp, newPassword) {
  const response = await fetch(`${API_BASE}/auth/forgot-password/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, new_password: newPassword })
  })
  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || 'Failed to reset password')
  }
  return response.json()
}

export async function verifyForgotPasswordOtp(email, otp) {
  const response = await fetch(`${API_BASE}/auth/forgot-password/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp })
  })
  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.detail || 'Invalid or expired reset code')
  }
  return response.json()
}

