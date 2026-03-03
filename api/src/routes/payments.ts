import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../config/database'

const InitiatePaymentSchema = z.object({
  planId: z.string().uuid(),
  mpesaPhone: z.string().regex(/^(07|01|2547|2541)\d{8}$/, 'Invalid Safaricom number'),
})

export async function paymentsRoutes(fastify: FastifyInstance) {

  // POST /api/v1/payments/initiate
  fastify.post('/initiate', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const body = InitiatePaymentSchema.parse(request.body)

    // Normalise phone to 254 format
    let phone = body.mpesaPhone
    if (phone.startsWith('07') || phone.startsWith('01')) {
      phone = '254' + phone.slice(1)
    }

    const plan = await db.query('SELECT * FROM subscription_plans WHERE id = $1 AND is_active = true', [body.planId])
    if (!plan.rows.length) {
      return reply.status(404).send({ error: 'Plan not found' })
    }

    const p = plan.rows[0]

    // Create pending transaction
    const txn = await db.query(`
      INSERT INTO payment_transactions (parent_id, plan_id, amount_kes, mpesa_phone, status)
      VALUES ($1, $2, $3, $4, 'pending') RETURNING id
    `, [request.user.userId, body.planId, p.price_kes, phone])

    const txnId = txn.rows[0].id

    // Initiate Safaricom Daraja STK Push
    const darajaResponse = await initiateStkPush({
      phone,
      amount: Math.ceil(p.price_kes),
      accountRef: `MSTARI-${txnId.slice(0, 8).toUpperCase()}`,
      description: `Mstari ${p.name} subscription`,
      callbackUrl: `${process.env.API_BASE_URL}/api/v1/payments/callback`,
    })

    if (!darajaResponse.success) {
      await db.query("UPDATE payment_transactions SET status = 'failed' WHERE id = $1", [txnId])
      return reply.status(502).send({ error: 'Payment initiation failed. Please try again.' })
    }

    await db.query(
      'UPDATE payment_transactions SET checkout_request_id = $1 WHERE id = $2',
      [darajaResponse.checkoutRequestId, txnId]
    )

    return reply.send({
      success: true,
      transactionId: txnId,
      checkoutRequestId: darajaResponse.checkoutRequestId,
      message: `STK Push sent to ${maskPhone(phone)}. Enter your M-Pesa PIN to complete payment.`,
    })
  })

  // POST /api/v1/payments/callback  (Safaricom → server)
  fastify.post('/callback', async (request: any, reply) => {
    const payload = request.body as any
    const result = payload?.Body?.stkCallback

    if (!result) return reply.send({ ResultCode: 0, ResultDesc: 'Accepted' })

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = result

    const txn = await db.query(
      'SELECT * FROM payment_transactions WHERE checkout_request_id = $1',
      [CheckoutRequestID]
    )

    if (!txn.rows.length) return reply.send({ ResultCode: 0 })

    const transaction = txn.rows[0]

    if (ResultCode === 0) {
      // Payment successful
      const mpesaCode = CallbackMetadata?.Item?.find((i: any) => i.Name === 'MpesaReceiptNumber')?.Value

      await db.query(`
        UPDATE payment_transactions
        SET status = 'completed', mpesa_code = $1, completed_at = NOW()
        WHERE id = $2
      `, [mpesaCode, transaction.id])

      // Activate subscription
      const plan = await db.query('SELECT * FROM subscription_plans WHERE id = $1', [transaction.plan_id])
      const p = plan.rows[0]
      const expiresAt = new Date(Date.now() + p.duration_days * 24 * 60 * 60 * 1000)

      await db.query(`
        UPDATE parents SET
          subscription_tier = $1,
          subscription_status = 'active',
          subscription_expires_at = $2,
          mpesa_phone = $3
        WHERE id = $4
      `, [p.tier, expiresAt, transaction.mpesa_phone, transaction.parent_id])

      // Send confirmation SMS
      fastify.log.info(`Payment confirmed: ${mpesaCode} for parent ${transaction.parent_id}`)
    } else {
      await db.query("UPDATE payment_transactions SET status = 'failed' WHERE id = $1", [transaction.id])
    }

    return reply.send({ ResultCode: 0, ResultDesc: 'Accepted' })
  })

  // GET /api/v1/payments/status/:txnId
  fastify.get('/status/:txnId', {
    onRequest: [fastify.authenticate],
  }, async (request: any, reply) => {
    const { txnId } = request.params as { txnId: string }

    const txn = await db.query(`
      SELECT pt.*, sp.name as plan_name, sp.tier
      FROM payment_transactions pt
      JOIN subscription_plans sp ON sp.id = pt.plan_id
      WHERE pt.id = $1 AND pt.parent_id = $2
    `, [txnId, request.user.userId])

    if (!txn.rows.length) return reply.status(404).send({ error: 'Transaction not found' })

    return reply.send(txn.rows[0])
  })

  // GET /api/v1/payments/plans
  fastify.get('/plans', async (request, reply) => {
    const plans = await db.query(`
      SELECT * FROM subscription_plans WHERE is_active = true ORDER BY price_kes ASC
    `)
    return reply.send(plans.rows)
  })
}

// ─── Daraja API Client ─────────────────────────────────────────

async function getAccessToken(): Promise<string> {
  const consumerKey = process.env.DARAJA_CONSUMER_KEY!
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET!
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64')

  const res = await fetch(
    `${process.env.DARAJA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  )
  const data = await res.json() as any
  return data.access_token
}

async function initiateStkPush({ phone, amount, accountRef, description, callbackUrl }: {
  phone: string; amount: number; accountRef: string; description: string; callbackUrl: string
}) {
  try {
    const token = await getAccessToken()
    const shortcode = process.env.DARAJA_SHORTCODE!
    const passkey = process.env.DARAJA_PASSKEY!
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64')

    const res = await fetch(`${process.env.DARAJA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: accountRef,
        TransactionDesc: description,
      }),
    })

    const data = await res.json() as any

    if (data.ResponseCode === '0') {
      return { success: true, checkoutRequestId: data.CheckoutRequestID }
    }
    return { success: false, error: data.ResponseDescription }
  } catch (err) {
    return { success: false, error: 'Network error' }
  }
}

function maskPhone(phone: string): string {
  return phone.slice(0, 5) + '****' + phone.slice(-3)
}
