/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: process.env.GITHUB_PAGES === 'true' ? '/project-jarvis' : '',
  outputFileTracingRoot: __dirname,
};
module.exports = nextConfig;
