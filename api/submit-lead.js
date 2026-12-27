const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycby16l9KD0Y0bdaL4MhoCIA5IAqGT3UzAFo-ciFBUBMd5wjQ07psSwBTVDuwQ0lw-9Zl/exec';

/**
 * Serverless proxy for forwarding BullsHub lead forms to Google Apps Script.
 * Handles redirects, CORS, and validates the upstream JSON response.
 */
module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.'
    });
  }

  try {
    const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

    if (!payload || !payload.formType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required formType in request payload.'
      });
    }

    const upstreamResponse = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    const rawText = await upstreamResponse.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      return res.status(502).json({
        success: false,
        error: 'Invalid response received from Google Apps Script.',
        status: upstreamResponse.status
      });
    }

    if (!upstreamResponse.ok || !parsed || parsed.success !== true) {
      return res.status(upstreamResponse.ok ? 400 : upstreamResponse.status).json({
        success: false,
        error: (parsed && (parsed.error || parsed.message)) || 'Failed to save enquiry to Google Sheets.'
      });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message || 'Server error while forwarding enquiry.'
    });
  }
};
