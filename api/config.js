export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/javascript');

  res.status(200).send(`
    window.__ENV__ = {
      SUPABASE_URL: ${JSON.stringify(process.env.SUPABASE_URL || '')},
      SUPABASE_ANON_KEY: ${JSON.stringify(process.env.SUPABASE_ANON_KEY || '')},
      ADMIN_USER_IDS: ${JSON.stringify(process.env.ADMIN_USER_IDS || '')}
    };
  `);
}
