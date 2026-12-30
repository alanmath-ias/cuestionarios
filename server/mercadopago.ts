import crypto from 'crypto';
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { User } from '../shared/schema.js';

function getMercadoPagoClient(): MercadoPagoConfig {
    const accessToken = process.env.MP_ACCESS_TOKEN?.trim();
    if (!accessToken) {
        throw new Error('MP_ACCESS_TOKEN no está configurado en las variables de entorno.');
    }
    return new MercadoPagoConfig({ accessToken });
}

export const createSubscriptionPreference = async (user: User, planName: string, price: number) => {
    const client = getMercadoPagoClient();
    const preference = new Preference(client);

    try {
        const isAnnual = planName.toLowerCase().includes('anual');
        const baseUrl = process.env.APP_URL || 'https://app.alanmath.com';
        const backUrls = {
            success: `${baseUrl}/payment-success`,
            failure: `${baseUrl}/payment-failure`,
            pending: `${baseUrl}/payment-failure?status=pending`,
        };

        const result = await preference.create({
            body: {
                items: [
                    {
                        id: isAnnual ? 'subscription-annual' : 'subscription-monthly',
                        title: isAnnual ? `Plan Anual - ${planName}` : `Plan Mensual - ${planName}`,
                        quantity: 1,
                        unit_price: price,
                        currency_id: 'COP', // Adjust currency as needed (e.g., COP, USD, MXN)
                    },
                ],
                payer: {
                    email: user.email || 'test_user@test.com',
                    name: user.name,
                    surname: user.username,
                },
                back_urls: backUrls,
                auto_return: 'approved',
                notification_url: `${process.env.APP_URL || 'https://app.alanmath.com'}/api/webhook/mercadopago`,
                external_reference: user.id.toString(),
                statement_descriptor: 'ALANMATH',
                metadata: {
                    user_id: user.id,
                    plan: planName,
                },
            },
        });

        return result;
    } catch (error) {
        console.error('Error creating Mercado Pago preference:', error);
        throw error;
    }
};

export const getPayment = async (paymentId: string) => {
    const client = getMercadoPagoClient();
    const payment = new Payment(client);
    try {
        return await payment.get({ id: paymentId });
    } catch (error) {
        console.error('Error getting payment:', error);
        throw error;
    }
};

export interface WebhookSignatureResult {
    ok: boolean;
    reason?: 'missing_secret' | 'missing_headers' | 'invalid_format' | 'mismatch';
}

/**
 * Verifies Mercado Pago's `x-signature` HMAC-SHA256 webhook header using the
 * official manifest format: `id:<dataId>;request-id:<xRequestId>;ts:<ts>;`.
 * Only enforced when `MP_WEBHOOK_SECRET` is configured in the environment.
 */
export const verifyMercadoPagoWebhookSignature = (params: {
    xSignature?: string;
    xRequestId?: string;
    dataId?: string;
}): WebhookSignatureResult => {
    const secret = process.env.MP_WEBHOOK_SECRET?.trim();
    if (!secret) {
        return { ok: true, reason: 'missing_secret' };
    }

    const { xSignature, xRequestId, dataId } = params;
    if (!xSignature) {
        return { ok: false, reason: 'missing_headers' };
    }

    let ts = '';
    let v1 = '';
    for (const part of xSignature.split(',')) {
        const [rawKey, rawVal] = part.split('=');
        const key = rawKey?.trim();
        const val = rawVal?.trim();
        if (key === 'ts' && val) ts = val;
        else if (key === 'v1' && val) v1 = val;
    }

    if (!ts || !v1) {
        return { ok: false, reason: 'invalid_format' };
    }

    const manifestParts: string[] = [];
    if (dataId) manifestParts.push(`id:${String(dataId).toLowerCase()};`);
    if (xRequestId) manifestParts.push(`request-id:${xRequestId};`);
    manifestParts.push(`ts:${ts};`);
    const manifest = manifestParts.join('');

    const expectedHex = crypto
        .createHmac('sha256', secret)
        .update(manifest)
        .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const receivedBuf = Buffer.from(v1, 'hex');
    if (expectedBuf.length !== receivedBuf.length) {
        return { ok: false, reason: 'mismatch' };
    }

    const matches = crypto.timingSafeEqual(expectedBuf, receivedBuf);
    return matches ? { ok: true } : { ok: false, reason: 'mismatch' };
};
