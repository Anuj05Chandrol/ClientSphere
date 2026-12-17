export default {
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          "http://" +
          (process.env.API_HOST || "127.0.0.1") +
          ":4100/api/:path*",
      },
    ];
  },
};
