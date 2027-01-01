type MarketingAction = 'subscribed' | 'unsubscribed'

type SyncResult = {
  synced: boolean
  reason?: 'missing_api_key' | 'klaviyo_request_failed'
}

export async function syncKlaviyoEmailConsent(
  email: string,
  action: MarketingAction
): Promise<SyncResult> {
  const apiKey = process.env.KLAVIYO_PRIVATE_API_KEY

  if (!apiKey) {
    return { synced: false, reason: 'missing_api_key' }
  }

  const subscribed = action === 'subscribed'
  const endpoint = subscribed
    ? 'profile-subscription-bulk-create-jobs'
    : 'profile-subscription-bulk-delete-jobs'
  const jobType = subscribed
    ? 'profile-subscription-bulk-create-job'
    : 'profile-subscription-bulk-delete-job'
  const consent = subscribed ? 'SUBSCRIBED' : 'UNSUBSCRIBED'

  try {
    const response = await fetch(`https://a.klaviyo.com/api/${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Klaviyo-API-Key ${apiKey}`,
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
        revision: '2026-10-15',
      },
      body: JSON.stringify({
        data: {
          type: jobType,
          attributes: {
            ...(subscribed ? { custom_source: 'RotasPro - preferências da conta' } : {}),
            profiles: {
              data: [
                {
                  type: 'profile',
                  attributes: {
                    email,
                    subscriptions: {
                      email: {
                        marketing: { consent },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      }),
      cache: 'no-store',
    })

    if (!response.ok) {
      console.error('[Marketing consent] Klaviyo sync failed:', response.status)
      return { synced: false, reason: 'klaviyo_request_failed' }
    }

    return { synced: true }
  } catch (error) {
    console.error('[Marketing consent] Klaviyo request error:', error)
    return { synced: false, reason: 'klaviyo_request_failed' }
  }
}
