// africas-talking.ts
const AT_BASE = 'https://api.africastalking.com/version1'

export async function sendSmsOtp(phone: string, otp: string, studentName: string): Promise<boolean> {
  const message = `Mstari: Your verification code for ${studentName}'s account is ${otp}. Valid for 10 minutes. DO NOT share this code. - Pathways Edu-Tech`

  return sendSmsNotification(phone, message)
}

export async function sendSmsNotification(phone: string, message: string): Promise<boolean> {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[SMS → ${phone}]: ${message}`)
    return true
  }

  try {
    const res = await fetch(`${AT_BASE}/messaging`, {
      method: 'POST',
      headers: {
        apiKey: process.env.AT_API_KEY!,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        username: process.env.AT_USERNAME!,
        to: phone,
        message,
        from: 'MSTARI',
      }),
    })

    const data = await res.json() as any
    return data?.SMSMessageData?.Recipients?.[0]?.statusCode === 101
  } catch (err) {
    console.error('SMS send failed:', err)
    return false
  }
}
