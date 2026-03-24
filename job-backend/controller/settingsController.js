const Settings    = require('../model/settingsModel');
const User        = require('../model/userModel');
const Job         = require('../model/jobModel');
const Application = require('../model/applicationModel');
const Company     = require('../model/companyModel');

// ── Allowed keys per section so callers can't overwrite arbitrary fields ──────
const ALLOWED = new Set([
  // general
  'siteName','siteTagline','siteUrl','supportEmail','timezone','language','maintenanceMode',
  // notifications
  'notifNewUser','notifNewApp','notifNewJob','notifNewCompany','notifWeeklyReport','notifSecurity','notifEmail','notifBrowser',
  // security
  'twoFactor','sessionTimeout','loginAlerts',
  // appearance
  'accentColor','compactMode','animationsOn','sidebarStyle',
  // email
  'smtpHost','smtpPort','smtpUser','smtpPass','fromName','fromEmail',
  // integrations
  'googleEnabled','linkedinEnabled','githubEnabled','analyticsId','stripeKey',
]);

// GET /api/admin/settings
exports.getSettings = async (req, res) => {
  try {
    // Upsert: find the one global doc, or create it with defaults
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.status(200).json({ message: 'Settings fetched', settings });
  } catch (err) {
    console.error('getSettings error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/admin/settings
exports.updateSettings = async (req, res) => {
  try {
    const updates = {};
    Object.keys(req.body).forEach((k) => {
      if (ALLOWED.has(k)) updates[k] = req.body[k];
    });

    const settings = await Settings.findOneAndUpdate(
      {},
      { $set: updates },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json({ message: 'Settings saved', settings });
  } catch (err) {
    console.error('updateSettings error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/admin/export  — returns all platform data as JSON
exports.exportData = async (req, res) => {
  try {
    const [users, jobs, applications, companies, settings] = await Promise.all([
      User.find().select('-password').lean(),
      Job.find().lean(),
      Application.find().lean(),
      Company.find().lean(),
      Settings.findOne().lean(),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      counts: {
        users:        users.length,
        jobs:         jobs.length,
        applications: applications.length,
        companies:    companies.length,
      },
      users,
      jobs,
      applications,
      companies,
      settings,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="talentbridge-export-${Date.now()}.json"`);
    res.status(200).json(payload);
  } catch (err) {
    console.error('exportData error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// DELETE /api/admin/account  — admin deletes their own account
exports.deleteAdminAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    await User.findByIdAndDelete(req.user.userId);
    res.status(200).json({ message: 'Admin account deleted successfully' });
  } catch (err) {
    console.error('deleteAdminAccount error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
