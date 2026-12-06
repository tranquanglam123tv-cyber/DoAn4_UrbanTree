module.exports = {
  apps: [
    {
      name: 'urbantree-backend',
      script: './src/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 5001,
      },
    },
  ],
};
