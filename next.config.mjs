export default {
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async rewrites() { return [{ source: "/@:username", destination: "/u/:username" }, { source: "/@:username/:slug", destination: "/u/:username/:slug" }]; },
};
