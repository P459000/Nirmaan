# Webhook Properties Configuration

Webhook settings are now centralized in this properties file:

- backend/src/config/properties.js

Configured keys:

- properties.webhook.secret
- properties.webhook.programmePortalBaseUrl
- properties.webhook.trackerWebhookUrl
- properties.webhook.sourceSystem

Update those values in one place and all webhook services/controllers reuse them.
