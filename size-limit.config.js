module.exports = [
  {
    name: 'Main JS bundle',
    path: 'dist/assets/index-*.js',
    limit: '150 kB',
    gzip: true,
    brotli: false
  },
  {
    name: 'Main CSS bundle',
    path: 'dist/assets/index-*.css',
    limit: '30 kB',
    gzip: true
  }
];
