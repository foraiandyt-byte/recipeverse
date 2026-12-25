export default {
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async rewrites() { return [{ source: "/@:username", destination: "/u/:username" }]; },
};
