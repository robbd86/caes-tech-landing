const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ message: 'Method not allowed' });
    }

    let email = '';
    if (typeof req.body === 'string') {
        const params = new URLSearchParams(req.body);
        email = params.get('email') || '';
    } else if (req.body && typeof req.body === 'object') {
        email = req.body.email || '';
    }

    email = String(email).trim();
    if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const resendTo = process.env.RESEND_TO;
    const resendFrom = process.env.RESEND_FROM;

    if (!resendApiKey || !resendTo || !resendFrom) {
        console.log('Captured email (no provider configured):', email);
        return res.status(200).json({ ok: true, message: 'Email received. Configure RESEND_* to deliver.' });
    }

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: resendFrom,
                to: resendTo,
                subject: 'New Consultation Request',
                text: `New consultation request: ${email}`
            })
        });

        if (!response.ok) {
            const payload = await response.text();
            console.error('Resend error:', payload);
            return res.status(502).json({ message: 'Email delivery failed.' });
        }

        return res.status(200).json({ ok: true });
    } catch (error) {
        console.error('Email send error:', error);
        return res.status(500).json({ message: 'Server error while sending email.' });
    }
}
