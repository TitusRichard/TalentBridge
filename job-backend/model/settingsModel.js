const mongoose = require('mongoose');

// Single global settings document (upserted so there is always exactly one)
const settingsSchema = new mongoose.Schema(
  {
    // ── General ─────────────────────────────────────────────────────
    siteName:        { type: String,  default: 'TalentBridge'                  },
    siteTagline:     { type: String,  default: 'Find your next opportunity'    },
    siteUrl:         { type: String,  default: 'https://talentbridge.io'        },
    supportEmail:    { type: String,  default: 'support@talentbridge.io'       },
    timezone:        { type: String,  default: 'UTC-05:00 Eastern'             },
    language:        { type: String,  default: 'English (US)'                  },
    maintenanceMode: { type: Boolean, default: false                           },

    // ── Notifications ────────────────────────────────────────────────
    notifNewUser:      { type: Boolean, default: true  },
    notifNewApp:       { type: Boolean, default: true  },
    notifNewJob:       { type: Boolean, default: false },
    notifNewCompany:   { type: Boolean, default: true  },
    notifWeeklyReport: { type: Boolean, default: true  },
    notifSecurity:     { type: Boolean, default: true  },
    notifEmail:        { type: Boolean, default: true  },
    notifBrowser:      { type: Boolean, default: false },

    // ── Security (non-password) ──────────────────────────────────────
    twoFactor:      { type: Boolean, default: false          },
    sessionTimeout: { type: String,  default: '30 minutes'  },
    loginAlerts:    { type: Boolean, default: true           },

    // ── Appearance ───────────────────────────────────────────────────
    accentColor:  { type: String,  default: '#2E86DE'  },
    compactMode:  { type: Boolean, default: false       },
    animationsOn: { type: Boolean, default: true        },
    sidebarStyle: { type: String,  default: 'Gradient' },

    // ── Email / SMTP ─────────────────────────────────────────────────
    smtpHost:  { type: String, default: 'smtp.sendgrid.net'        },
    smtpPort:  { type: String, default: '587'                       },
    smtpUser:  { type: String, default: 'apikey'                    },
    smtpPass:  { type: String, default: ''                          }, // stored as-is (no hashing needed for now)
    fromName:  { type: String, default: 'TalentBridge'             },
    fromEmail: { type: String, default: 'noreply@talentbridge.io'  },

    // ── Integrations ─────────────────────────────────────────────────
    googleEnabled:   { type: Boolean, default: true  },
    linkedinEnabled: { type: Boolean, default: true  },
    githubEnabled:   { type: Boolean, default: false },
    analyticsId:     { type: String,  default: ''    },
    stripeKey:       { type: String,  default: ''    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
